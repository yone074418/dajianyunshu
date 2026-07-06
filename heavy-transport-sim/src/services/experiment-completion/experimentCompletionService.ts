import type {
  ExperimentAttempt,
  ExperimentAttemptStatus,
  ExperimentOutcome,
  ExperimentSubmissionInput,
  ExperimentSubmissionResult,
  CreateNewAttemptInput,
  CreateNewAttemptResult,
  TransportResult,
} from '../../types/experiment-completion'
import type {
  ExperimentReplayEvent,
  ExperimentReplaySnapshot,
  ExperimentReplayEventType,
  ExperimentCompletionOperationLog,
} from '../../types/experiment-replay'
import {
  validateExperimentSubmissionInput,
  validateCreateNewAttemptInput,
} from '../../schemas/experiment-completion'

export type { ExperimentSubmissionResult }

function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

function now(): string {
  return new Date().toISOString()
}

// In-memory storage (mock repository)
const attempts: Map<string, ExperimentAttempt> = new Map()
const transportResults: Map<string, TransportResult> = new Map()
const submissions: Map<string, ExperimentSubmissionResult> = new Map()
const replayEvents: Map<string, ExperimentReplayEvent[]> = new Map()
const operationLogs: ExperimentCompletionOperationLog[] = []
const clientSubmissionIds: Set<string> = new Set()

const STORAGE_KEY = 'heavy-transport-sim:experiment-completion:v1'
let hydrated = false

function canUseLocalStorage(): boolean {
  return typeof localStorage !== 'undefined'
}

function hydrate(): void {
  if (hydrated || !canUseLocalStorage()) return
  hydrated = true

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as {
      attempts?: ExperimentAttempt[]
      transportResults?: TransportResult[]
      submissions?: ExperimentSubmissionResult[]
      replayEvents?: [string, ExperimentReplayEvent[]][]
      operationLogs?: ExperimentCompletionOperationLog[]
      clientSubmissionIds?: string[]
    }

    attempts.clear()
    transportResults.clear()
    submissions.clear()
    replayEvents.clear()
    operationLogs.length = 0
    clientSubmissionIds.clear()

    for (const attempt of parsed.attempts ?? []) {
      attempts.set(attempt.id, attempt)
    }
    for (const tr of parsed.transportResults ?? []) {
      transportResults.set(tr.id, tr)
    }
    for (const sub of parsed.submissions ?? []) {
      submissions.set(sub.attemptId, sub)
    }
    for (const [attemptId, events] of parsed.replayEvents ?? []) {
      replayEvents.set(attemptId, events)
    }
    operationLogs.push(...(parsed.operationLogs ?? []))
    for (const id of parsed.clientSubmissionIds ?? []) {
      clientSubmissionIds.add(id)
    }
  } catch {
    attempts.clear()
    transportResults.clear()
    submissions.clear()
    replayEvents.clear()
    operationLogs.length = 0
    clientSubmissionIds.clear()
  }
}

function persist(): void {
  if (!canUseLocalStorage()) return

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      attempts: Array.from(attempts.values()),
      transportResults: Array.from(transportResults.values()),
      submissions: Array.from(submissions.values()),
      replayEvents: Array.from(replayEvents.entries()),
      operationLogs,
      clientSubmissionIds: Array.from(clientSubmissionIds),
    }),
  )
}

function addOperationLog(
  attemptId: string,
  userId: string | undefined,
  action: ExperimentCompletionOperationLog['action'],
  result: ExperimentCompletionOperationLog['result'],
  message: string,
): void {
  operationLogs.push({
    id: generateId(),
    attemptId,
    userId,
    action,
    result,
    message,
    createdAt: now(),
  })
  persist()
}

function addReplayEvent(
  attemptId: string,
  eventType: ExperimentReplayEventType,
  stageId: string,
  title: string,
  summary: string,
  result: ExperimentReplayEvent['result'],
  metadata?: Record<string, unknown>,
): void {
  const events = replayEvents.get(attemptId) ?? []
  events.push({
    id: generateId(),
    attemptId,
    eventType,
    stageId,
    title,
    summary,
    result,
    occurredAt: now(),
    metadata,
  })
  replayEvents.set(attemptId, events)
  persist()
}

// Valid state transitions
const VALID_TRANSITIONS: Record<
  ExperimentAttemptStatus,
  ExperimentAttemptStatus[]
> = {
  draft: ['in_progress'],
  in_progress: ['transport_completed', 'transport_failed', 'ready_to_submit'],
  transport_completed: ['ready_to_submit'],
  transport_failed: ['ready_to_submit'],
  ready_to_submit: ['submitting'],
  submitting: ['submitted', 'error', 'ready_to_submit'],
  submitted: ['locked'],
  locked: [],
  archived: [],
  error: ['ready_to_submit', 'draft'],
}

function canTransition(
  from: ExperimentAttemptStatus,
  to: ExperimentAttemptStatus,
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

function transitionStatus(
  attempt: ExperimentAttempt,
  newStatus: ExperimentAttemptStatus,
): void {
  if (!canTransition(attempt.status, newStatus)) {
    throw new Error(
      `INVALID_STATUS_TRANSITION: Cannot transition from ${attempt.status} to ${newStatus}`,
    )
  }
  attempt.status = newStatus
  attempt.updatedAt = now()
}

function isAttemptEditable(status: ExperimentAttemptStatus): boolean {
  return !['submitted', 'locked', 'archived', 'submitting'].includes(status)
}

// Public API

export function clearAll(): void {
  hydrated = true
  attempts.clear()
  transportResults.clear()
  submissions.clear()
  replayEvents.clear()
  operationLogs.length = 0
  clientSubmissionIds.clear()
  if (canUseLocalStorage()) {
    localStorage.removeItem(STORAGE_KEY)
  }
}

export function getOperationLogs(): ExperimentCompletionOperationLog[] {
  hydrate()
  return [...operationLogs]
}

export function getAttempt(attemptId: string): ExperimentAttempt | null {
  hydrate()
  return attempts.get(attemptId) ?? null
}

export function getAttemptsByUser(userId: string): ExperimentAttempt[] {
  hydrate()
  return Array.from(attempts.values()).filter((a) => a.userId === userId)
}

export function getTransportResult(resultId: string): TransportResult | null {
  hydrate()
  return transportResults.get(resultId) ?? null
}

export function getSubmission(
  attemptId: string,
): ExperimentSubmissionResult | null {
  hydrate()
  return submissions.get(attemptId) ?? null
}

export function getReplayEvents(attemptId: string): ExperimentReplayEvent[] {
  hydrate()
  return replayEvents.get(attemptId) ?? []
}

export function registerAttempt(attempt: ExperimentAttempt): void {
  hydrate()
  attempts.set(attempt.id, { ...attempt })
  persist()
}

export function registerTransportResult(result: TransportResult): void {
  hydrate()
  transportResults.set(result.id, { ...result })
  persist()
}

export function markTransportCompleted(
  attemptId: string,
  transportResultId: string,
  outcome: ExperimentOutcome,
): ExperimentAttempt {
  hydrate()
  const attempt = attempts.get(attemptId)
  if (!attempt) {
    throw new Error('ATTEMPT_NOT_FOUND')
  }

  if (!isAttemptEditable(attempt.status)) {
    throw new Error('ATTEMPT_NOT_EDITABLE')
  }

  const newStatus: ExperimentAttemptStatus =
    outcome === 'success' ? 'transport_completed' : 'transport_failed'

  transitionStatus(attempt, newStatus)
  attempt.outcome = outcome
  attempt.transportResultId = transportResultId
  attempt.transportResultType =
    outcome === 'success' ? 'correct_route_success' : 'wrong_route_failure'

  attempts.set(attemptId, attempt)
  addReplayEvent(
    attemptId,
    outcome === 'success' ? 'transport_success' : 'transport_failed',
    'stage_6_transport',
    outcome === 'success' ? '运输成功' : '运输失败',
    outcome === 'success'
      ? '货物已成功运达目的地'
      : '货物运输失败，未能到达目的地',
    outcome === 'success' ? 'success' : 'failed',
  )
  persist()

  return { ...attempt }
}

export function markReadyToSubmit(attemptId: string): ExperimentAttempt {
  hydrate()
  const attempt = attempts.get(attemptId)
  if (!attempt) {
    throw new Error('ATTEMPT_NOT_FOUND')
  }

  if (!isAttemptEditable(attempt.status)) {
    throw new Error('ATTEMPT_NOT_EDITABLE')
  }

  if (!attempt.transportResultId) {
    throw new Error('TRANSPORT_RESULT_REQUIRED')
  }

  transitionStatus(attempt, 'ready_to_submit')
  attempts.set(attemptId, attempt)
  persist()

  return { ...attempt }
}

export async function submitExperimentAttempt(
  input: ExperimentSubmissionInput,
): Promise<ExperimentSubmissionResult> {
  hydrate()

  // Validate input
  const validatedInput = validateExperimentSubmissionInput(input)

  // Check for duplicate submission by clientSubmissionId
  if (clientSubmissionIds.has(validatedInput.clientSubmissionId)) {
    const existingSubmission = submissions.get(validatedInput.attemptId)
    if (existingSubmission) {
      addOperationLog(
        validatedInput.attemptId,
        validatedInput.userId,
        'duplicate_submission_blocked',
        'blocked',
        `Duplicate submission blocked for clientSubmissionId: ${validatedInput.clientSubmissionId}`,
      )
      return {
        ...existingSubmission,
        status: 'already_submitted',
        message: '该实验已提交，不能重复提交',
      }
    }
  }

  // Get attempt
  const attempt = attempts.get(validatedInput.attemptId)
  if (!attempt) {
    return {
      submissionId: '',
      attemptId: validatedInput.attemptId,
      status: 'failed',
      isReadonly: false,
      message: '实验尝试不存在',
    }
  }

  // Check ownership
  if (attempt.userId !== validatedInput.userId) {
    return {
      submissionId: '',
      attemptId: validatedInput.attemptId,
      status: 'blocked',
      isReadonly: attempt.isReadonly,
      message: '无权提交此实验',
    }
  }

  // Check if already submitted
  if (
    attempt.isSubmitted ||
    attempt.status === 'submitted' ||
    attempt.status === 'locked'
  ) {
    addOperationLog(
      validatedInput.attemptId,
      validatedInput.userId,
      'duplicate_submission_blocked',
      'blocked',
      'Attempt already submitted',
    )
    const existingSubmission = submissions.get(validatedInput.attemptId)
    return {
      submissionId: existingSubmission?.submissionId ?? '',
      attemptId: validatedInput.attemptId,
      status: 'already_submitted',
      outcome: attempt.outcome,
      submittedAt: attempt.submittedAt,
      lockedAt: attempt.lockedAt,
      isReadonly: true,
      message: '该实验已提交，不能重复提交',
    }
  }

  // Check version
  if (validatedInput.expectedVersion !== attempt.version) {
    return {
      submissionId: '',
      attemptId: validatedInput.attemptId,
      status: 'conflict',
      isReadonly: attempt.isReadonly,
      message: `版本冲突：期望版本 ${validatedInput.expectedVersion}，当前版本 ${attempt.version}`,
    }
  }

  // Validate transport result
  const { transportResult } = validatedInput
  if (
    transportResult.status === 'success' &&
    !transportResult.reachedDestination
  ) {
    return {
      submissionId: '',
      attemptId: validatedInput.attemptId,
      status: 'blocked',
      isReadonly: false,
      message: '成功结果必须到达目的地',
    }
  }
  if (
    transportResult.status === 'failed' &&
    transportResult.reachedDestination
  ) {
    return {
      submissionId: '',
      attemptId: validatedInput.attemptId,
      status: 'blocked',
      isReadonly: false,
      message: '失败结果不能到达目的地',
    }
  }

  // All checks passed - perform submission
  const submissionId = generateId()
  const timestamp = now()
  const outcome: ExperimentOutcome =
    transportResult.status === 'success' ? 'success' : 'failed'

  // Update attempt status
  attempt.status = 'submitted'
  attempt.isSubmitted = true
  attempt.isReadonly = true
  attempt.submittedAt = timestamp
  attempt.lockedAt = timestamp
  attempt.outcome = outcome
  attempt.version += 1
  attempt.updatedAt = timestamp
  attempts.set(attempt.id, attempt)

  // Create submission record
  const result: ExperimentSubmissionResult = {
    submissionId,
    attemptId: validatedInput.attemptId,
    status: 'submitted',
    outcome,
    submittedAt: timestamp,
    lockedAt: timestamp,
    isReadonly: true,
    newVersion: attempt.version,
    message: '实验提交成功，记录已锁定',
  }
  submissions.set(attempt.id, result)

  // Track clientSubmissionId
  clientSubmissionIds.add(validatedInput.clientSubmissionId)

  // Add replay events
  addReplayEvent(
    attempt.id,
    'attempt_submitted',
    'stage_6_transport',
    '实验提交',
    `实验已提交，结果：${outcome === 'success' ? '成功' : '失败'}`,
    'success',
  )
  addReplayEvent(
    attempt.id,
    'attempt_locked',
    'stage_6_transport',
    '实验锁定',
    '实验记录已锁定，不可修改',
    'info',
  )

  // Add operation log
  addOperationLog(
    attempt.id,
    validatedInput.userId,
    'submit_experiment_attempt',
    'success',
    `实验提交成功，结果：${outcome}`,
  )

  persist()

  return result
}

export function rejectSubmittedAttemptMutation(
  attemptId: string,
  userId: string | undefined,
  mutationType: string,
): { rejected: true; message: string } {
  addOperationLog(
    attemptId,
    userId,
    'submitted_attempt_mutation_blocked',
    'blocked',
    `已拒绝修改已提交实验的请求：${mutationType}`,
  )

  return {
    rejected: true,
    message: '该实验已提交，所有内容只能查看，不能修改',
  }
}

export function checkAttemptImmutability(attemptId: string): {
  isReadonly: boolean
  isEditable: boolean
  status: ExperimentAttemptStatus
} {
  hydrate()
  const attempt = attempts.get(attemptId)
  if (!attempt) {
    throw new Error('ATTEMPT_NOT_FOUND')
  }

  return {
    isReadonly: attempt.isReadonly,
    isEditable: isAttemptEditable(attempt.status),
    status: attempt.status,
  }
}

export async function createNewExperimentAttempt(
  input: CreateNewAttemptInput,
): Promise<CreateNewAttemptResult> {
  hydrate()

  const validatedInput = validateCreateNewAttemptInput(input)

  // Find parent attempt
  const parentAttempt = attempts.get(validatedInput.parentAttemptId)
  if (!parentAttempt) {
    addOperationLog(
      validatedInput.parentAttemptId,
      validatedInput.userId,
      'new_attempt_creation_failed',
      'failed',
      '父尝试不存在',
    )
    return {
      status: 'failed',
      message: '父尝试不存在',
    }
  }

  // Check parent is submitted/locked
  if (!parentAttempt.isSubmitted) {
    addOperationLog(
      validatedInput.parentAttemptId,
      validatedInput.userId,
      'new_attempt_creation_failed',
      'failed',
      '只能从已提交的实验创建新尝试',
    )
    return {
      status: 'blocked',
      message: '只能从已提交的实验创建新尝试',
    }
  }

  // Check parent belongs to user
  if (parentAttempt.userId !== validatedInput.userId) {
    addOperationLog(
      validatedInput.parentAttemptId,
      validatedInput.userId,
      'new_attempt_creation_failed',
      'failed',
      '无权创建此实验的新尝试',
    )
    return {
      status: 'blocked',
      message: '无权创建此实验的新尝试',
    }
  }

  // Check if there's already an active attempt
  const activeAttempt = Array.from(attempts.values()).find(
    (a) =>
      a.userId === validatedInput.userId &&
      a.caseId === validatedInput.caseId &&
      isAttemptEditable(a.status),
  )
  if (activeAttempt) {
    addOperationLog(
      validatedInput.parentAttemptId,
      validatedInput.userId,
      'new_attempt_creation_failed',
      'failed',
      '已有进行中的实验，请先完成或放弃',
    )
    return {
      status: 'blocked',
      message: '已有进行中的实验，请先完成或放弃',
    }
  }

  // Create new attempt
  const newAttemptId = generateId()
  const timestamp = now()
  const newAttempt: ExperimentAttempt = {
    id: newAttemptId,
    userId: validatedInput.userId,
    caseId: validatedInput.caseId,
    status: 'draft',
    startedAt: timestamp,
    updatedAt: timestamp,
    parentAttemptId: validatedInput.parentAttemptId,
    retrySequence: validatedInput.parentRetrySequence + 1,
    isReadonly: false,
    isSubmitted: false,
    version: 0,
  }

  attempts.set(newAttemptId, newAttempt)

  addOperationLog(
    validatedInput.parentAttemptId,
    validatedInput.userId,
    'create_new_experiment_attempt',
    'success',
    `新尝试已创建：${newAttemptId}，重做序号：${newAttempt.retrySequence}`,
  )

  persist()

  return {
    status: 'created',
    attempt: { ...newAttempt },
    message: '新尝试已创建',
  }
}

export function createExperimentReplaySnapshot(
  attemptId: string,
  userId: string,
): ExperimentReplaySnapshot {
  hydrate()

  const attempt = attempts.get(attemptId)
  if (!attempt) {
    throw new Error('ATTEMPT_NOT_FOUND')
  }

  if (attempt.userId !== userId) {
    throw new Error('ACCESS_DENIED')
  }

  if (!attempt.isReadonly) {
    throw new Error('ATTEMPT_NOT_READONLY')
  }

  const events = replayEvents.get(attemptId) ?? []

  addOperationLog(
    attemptId,
    userId,
    'view_readonly_replay',
    'success',
    '查看只读回放',
  )

  return {
    id: generateId(),
    attemptId,
    userId,
    caseId: attempt.caseId,
    outcome: attempt.outcome ?? 'success',
    isReadonly: true,
    events: [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    ),
    submittedAt: attempt.submittedAt ?? '',
    lockedAt: attempt.lockedAt ?? '',
    createdAt: now(),
  }
}

export function buildExperimentReplayTimeline(
  attemptId: string,
): ExperimentReplayEvent[] {
  hydrate()
  const events = replayEvents.get(attemptId) ?? []
  return [...events].sort(
    (a, b) =>
      new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
  )
}

export function evaluateExperimentReplayAccess(
  attemptId: string,
  userId: string,
): { allowed: boolean; reason?: string } {
  hydrate()

  const attempt = attempts.get(attemptId)
  if (!attempt) {
    return { allowed: false, reason: '实验尝试不存在' }
  }

  if (attempt.userId !== userId) {
    return { allowed: false, reason: '无权查看此实验回放' }
  }

  if (!attempt.isReadonly) {
    return { allowed: false, reason: '实验尚未提交，无法查看回放' }
  }

  return { allowed: true }
}

export function logReplayNavigation(
  attemptId: string,
  userId: string,
  eventIndex: number,
): void {
  addOperationLog(
    attemptId,
    userId,
    'navigate_replay_event',
    'info',
    `切换到回放事件 #${eventIndex}`,
  )
}
