import type {
  LashingPreparationStepId,
  LashingPreparationStep,
  LashingPreparationSequenceState,
  LashingPreparationSequenceStatus,
  LashingPreparationActionResult,
  LashingSequenceOperationLog,
} from '../../types/lashing-sequence'
import { defaultLashingPreparationSteps } from '../../data/lashing-sequence/defaultLashingPreparationSteps'

const now = () => new Date().toISOString()

const stepActionMap: Record<
  LashingPreparationStepId,
  LashingSequenceOperationLog['action']
> = {
  place_rubber_pad: 'complete_rubber_pad_step',
  setup_ladder: 'complete_ladder_step',
  wear_safety_belt: 'complete_safety_belt_step',
}

export function getLashingPreparationStepById(
  stepId: LashingPreparationStepId,
): LashingPreparationStep | undefined {
  return defaultLashingPreparationSteps.find((s) => s.id === stepId)
}

export function getStepOrder(stepId: LashingPreparationStepId): number {
  const step = getLashingPreparationStepById(stepId)
  return step?.order ?? 0
}

export function createLashingPreparationSequence(): LashingPreparationSequenceState {
  const timestamp = now()
  return {
    id: `lashing-prep-${Date.now()}`,
    currentStepId: 'place_rubber_pad',
    completedStepIds: [],
    status: 'not_started',
    updatedAt: timestamp,
    createdAt: timestamp,
  }
}

export function resolveStepStatus(
  stepId: LashingPreparationStepId,
  completedStepIds: LashingPreparationStepId[],
): LashingPreparationStep['status'] {
  if (completedStepIds.includes(stepId)) {
    return 'completed'
  }
  const step = getLashingPreparationStepById(stepId)
  if (!step) return 'locked'
  const prerequisitesMet = step.prerequisiteStepIds.every((prereqId) =>
    completedStepIds.includes(prereqId),
  )
  return prerequisitesMet ? 'available' : 'locked'
}

export function getResolvedSteps(
  completedStepIds: LashingPreparationStepId[],
): LashingPreparationStep[] {
  return defaultLashingPreparationSteps.map((step) => ({
    ...step,
    status: resolveStepStatus(step.id, completedStepIds),
  }))
}

export function getCurrentStepId(
  completedStepIds: LashingPreparationStepId[],
): LashingPreparationStepId {
  for (const step of defaultLashingPreparationSteps) {
    if (!completedStepIds.includes(step.id)) {
      return step.id
    }
  }
  return 'wear_safety_belt'
}

export function evaluateLashingPreparationAction(
  state: LashingPreparationSequenceState,
  stepId: LashingPreparationStepId,
): {
  result: LashingPreparationActionResult
  log: LashingSequenceOperationLog
} {
  const step = getLashingPreparationStepById(stepId)
  if (!step) {
    const timestamp = now()
    return {
      result: {
        accepted: false,
        status: state.status,
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        currentStepId: state.currentStepId,
        reason: `未知步骤: ${stepId}`,
        nextAction: '请使用有效的步骤ID。',
        feedbackType: 'error',
        updatedAt: timestamp,
      },
      log: createLashingSequenceOperationLog('jump_blocked', {
        stepId,
        result: 'failed',
        message: `未知步骤: ${stepId}`,
      }),
    }
  }

  if (state.completedStepIds.includes(stepId)) {
    const timestamp = now()
    return {
      result: {
        accepted: false,
        status: state.status,
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        currentStepId: state.currentStepId,
        reason: `步骤"${step.title}"已完成，请勿重复操作。`,
        nextAction: getNextActionHint(state.completedStepIds),
        feedbackType: 'warning',
        updatedAt: timestamp,
      },
      log: createLashingSequenceOperationLog('jump_blocked', {
        stepId,
        result: 'info',
        message: `步骤"${step.title}"已完成，重复操作被忽略。`,
      }),
    }
  }

  const prerequisiteMet = step.prerequisiteStepIds.every((prereqId) =>
    state.completedStepIds.includes(prereqId),
  )

  if (!prerequisiteMet) {
    const missingPrereqs = step.prerequisiteStepIds.filter(
      (prereqId) => !state.completedStepIds.includes(prereqId),
    )
    const missingNames = missingPrereqs
      .map((id) => getLashingPreparationStepById(id)?.title ?? id)
      .join('、')
    const timestamp = now()
    const reason = `请先完成"${missingNames}"，再进行"${step.title}"操作。`
    return {
      result: {
        accepted: false,
        status: 'blocked',
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        currentStepId: state.currentStepId,
        reason,
        nextAction: `请先完成：${missingNames}`,
        feedbackType: 'blocked',
        updatedAt: timestamp,
      },
      log: createLashingSequenceOperationLog('jump_blocked', {
        stepId,
        result: 'blocked',
        message: `跳步被阻止：${reason}`,
      }),
    }
  }

  const newCompleted = [...state.completedStepIds, stepId]
  const allCompleted = defaultLashingPreparationSteps.every((s) =>
    newCompleted.includes(s.id),
  )
  const newStatus: LashingPreparationSequenceStatus = allCompleted
    ? 'completed'
    : 'in_progress'
  const newCurrentStepId = getCurrentStepId(newCompleted)
  const timestamp = now()

  const result: LashingPreparationActionResult = {
    accepted: true,
    status: newStatus,
    attemptedStepId: stepId,
    completedStepIds: newCompleted,
    currentStepId: newCurrentStepId,
    reason: step.completionMessage,
    nextAction: allCompleted
      ? '绑扎准备工作全部完成，可以进入绑扎点选择阶段（Day87）。'
      : getNextActionHint(newCompleted),
    feedbackType: 'success',
    updatedAt: timestamp,
  }

  const logAction = stepActionMap[stepId]
  const log = createLashingSequenceOperationLog(
    allCompleted ? 'sequence_completed' : logAction,
    {
      stepId,
      result: 'success',
      message: allCompleted
        ? '绑扎准备顺序全部完成。'
        : `完成步骤：${step.title}`,
      beforeValue: JSON.stringify(state.completedStepIds),
      afterValue: JSON.stringify(newCompleted),
    },
  )

  return { result, log }
}

export function completeLashingPreparationStep(
  state: LashingPreparationSequenceState,
  stepId: LashingPreparationStepId,
): {
  state: LashingPreparationSequenceState
  result: LashingPreparationActionResult
  log: LashingSequenceOperationLog
} {
  const { result, log } = evaluateLashingPreparationAction(state, stepId)

  if (!result.accepted) {
    return {
      state: {
        ...state,
        status: result.status,
        blockedStepId:
          result.feedbackType === 'blocked' ? stepId : state.blockedStepId,
        lastBlockedReason:
          result.feedbackType === 'blocked'
            ? result.reason
            : state.lastBlockedReason,
        updatedAt: result.updatedAt,
      },
      result,
      log,
    }
  }

  return {
    state: {
      ...state,
      currentStepId: result.currentStepId,
      completedStepIds: result.completedStepIds,
      status: result.status,
      blockedStepId: undefined,
      lastBlockedReason: undefined,
      updatedAt: result.updatedAt,
    },
    result,
    log,
  }
}

export function resetLashingPreparationSequence(
  state: LashingPreparationSequenceState,
): {
  state: LashingPreparationSequenceState
  log: LashingSequenceOperationLog
} {
  const timestamp = now()
  const newState: LashingPreparationSequenceState = {
    ...state,
    currentStepId: 'place_rubber_pad',
    completedStepIds: [],
    blockedStepId: undefined,
    lastBlockedReason: undefined,
    status: 'not_started',
    updatedAt: timestamp,
  }
  return {
    state: newState,
    log: createLashingSequenceOperationLog('sequence_reset', {
      result: 'info',
      message: '操作顺序已重置。',
      beforeValue: JSON.stringify(state.completedStepIds),
      afterValue: JSON.stringify([]),
    }),
  }
}

export function createLashingSequenceOperationLog(
  action: LashingSequenceOperationLog['action'],
  opts: {
    stepId?: LashingPreparationStepId
    result: LashingSequenceOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): LashingSequenceOperationLog {
  return {
    id: `lashing-seq-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    stepId: opts.stepId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}

function getNextActionHint(
  completedStepIds: LashingPreparationStepId[],
): string {
  for (const step of defaultLashingPreparationSteps) {
    if (!completedStepIds.includes(step.id)) {
      const prereqsMet = step.prerequisiteStepIds.every((prereqId) =>
        completedStepIds.includes(prereqId),
      )
      if (prereqsMet) {
        return `请进行下一步：${step.title}`
      }
    }
  }
  return '所有步骤已完成。'
}

export function validateLashingPreparationSequenceState(state: unknown): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!state || typeof state !== 'object') {
    return { valid: false, errors: ['State must be an object'] }
  }

  const s = state as Record<string, unknown>

  if (typeof s.id !== 'string' || s.id.length === 0) {
    errors.push('id must be a non-empty string')
  }

  const validStepIds = defaultLashingPreparationSteps.map((step) => step.id)

  if (!validStepIds.includes(s.currentStepId as LashingPreparationStepId)) {
    errors.push(
      `currentStepId is not a valid step ID: ${String(s.currentStepId)}`,
    )
  }

  if (!Array.isArray(s.completedStepIds)) {
    errors.push('completedStepIds must be an array')
  } else {
    const seen = new Set<string>()
    for (const id of s.completedStepIds as string[]) {
      if (!validStepIds.includes(id as LashingPreparationStepId)) {
        errors.push(`Invalid step ID in completedStepIds: ${id}`)
      }
      if (seen.has(id)) {
        errors.push(`Duplicate step ID in completedStepIds: ${id}`)
      }
      seen.add(id)
    }
  }

  const validStatuses = ['not_started', 'in_progress', 'blocked', 'completed']
  if (!validStatuses.includes(s.status as string)) {
    errors.push(`Invalid status: ${String(s.status)}`)
  }

  if (
    s.blockedStepId !== undefined &&
    !validStepIds.includes(s.blockedStepId as LashingPreparationStepId)
  ) {
    errors.push(
      `blockedStepId is not a valid step ID: ${String(s.blockedStepId)}`,
    )
  }

  if (
    s.status === 'blocked' &&
    s.blockedStepId &&
    (typeof s.lastBlockedReason !== 'string' ||
      s.lastBlockedReason.length === 0)
  ) {
    errors.push('lastBlockedReason must be non-empty when status is blocked')
  }

  return { valid: errors.length === 0, errors }
}
