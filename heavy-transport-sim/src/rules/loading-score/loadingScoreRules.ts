import { loadingStepScoreInputSchema } from '../../schemas/loading-score'
import type {
  LoadingScoreOperationLog,
  LoadingScoreTraceItem,
  LoadingStepLogEvent,
  LoadingStepLogEventType,
  LoadingStepScoreInput,
  LoadingStepScoreResult,
  LoadingStepScoreStatus,
  LoadingStepScoringConfig,
} from '../../types/loading-score'

const now = () => new Date().toISOString()

export const DEFAULT_SCORING_CONFIG: LoadingStepScoringConfig = {
  baseScore: 100,
  maxScore: 100,
  minScore: 0,
  timeLimitSeconds: 600,
  overtimePenalty: 5,
  resetPenalty: 5,
  undoPenalty: 2,
  outOfBoundsPenalty: 5,
  collisionPenalty: 8,
  toleranceFailPenalty: 10,
  recoveryPenalty: 3,
  finalPositionRequired: true,
  tolerancePassRequired: true,
}

export function validateLoadingScoreInput(
  input: unknown,
):
  | { success: true; data: LoadingStepScoreInput }
  | { success: false; errors: string[] } {
  const parsed = loadingStepScoreInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data }
}

export function countEventsByType(
  logs: LoadingStepLogEvent[],
  eventType: LoadingStepLogEventType,
): number {
  return logs.filter((log) => log.eventType === eventType).length
}

export function getEventIdsByType(
  logs: LoadingStepLogEvent[],
  eventType: LoadingStepLogEventType,
): string[] {
  return logs.filter((log) => log.eventType === eventType).map((log) => log.id)
}

export function calculateDuration(logs: LoadingStepLogEvent[]): {
  durationSeconds: number | null
  startEventId: string | null
  endEventId: string | null
  isInProgress: boolean
} {
  const startEvents = logs.filter((l) => l.eventType === 'loading_step_started')
  const endEvents = logs.filter((l) => l.eventType === 'loading_step_completed')

  if (startEvents.length === 0) {
    return {
      durationSeconds: null,
      startEventId: null,
      endEventId: null,
      isInProgress: false,
    }
  }

  const startEvent = startEvents[0]
  const startTime = new Date(startEvent.eventTime).getTime()

  if (endEvents.length > 0) {
    const endEvent = endEvents[endEvents.length - 1]
    const endTime = new Date(endEvent.eventTime).getTime()
    if (endTime < startTime) {
      return {
        durationSeconds: null,
        startEventId: startEvent.id,
        endEventId: endEvent.id,
        isInProgress: false,
      }
    }
    return {
      durationSeconds: Math.round((endTime - startTime) / 1000),
      startEventId: startEvent.id,
      endEventId: endEvent.id,
      isInProgress: false,
    }
  }

  const lastEvent = logs.reduce((latest, log) =>
    new Date(log.eventTime) > new Date(latest.eventTime) ? log : latest,
  )
  const lastTime = new Date(lastEvent.eventTime).getTime()

  return {
    durationSeconds: Math.round((lastTime - startTime) / 1000),
    startEventId: startEvent.id,
    endEventId: lastEvent.id,
    isInProgress: true,
  }
}

export function extractFinalCargoPosition(
  logs: LoadingStepLogEvent[],
  inputFinalPosition?: { x: number; y: number; z: number },
): { x: number; y: number; z: number } | undefined {
  if (inputFinalPosition) return inputFinalPosition

  const confirmed = logs.filter(
    (l) => l.eventType === 'final_position_confirmed' && l.cargoPosition,
  )
  if (confirmed.length > 0) {
    return confirmed[confirmed.length - 1].cargoPosition
  }

  const moves = logs.filter(
    (l) => l.eventType === 'cargo_move_success' && l.cargoPosition,
  )
  if (moves.length > 0) {
    return moves[moves.length - 1].cargoPosition
  }

  return undefined
}

export function calculateLoadingStepScore(
  input: LoadingStepScoreInput,
): LoadingStepScoreResult {
  const validation = loadingStepScoreInputSchema.safeParse(input)
  if (!validation.success) {
    return blockedResult(
      input.attemptId,
      input.routeId,
      'blocked',
      validation.error.issues.map((i) => i.message).join('; '),
      input.scoringConfig,
    )
  }

  const validInput = validation.data
  const { logs, finalState, scoringConfig } = validInput

  const startEvents = logs.filter((l) => l.eventType === 'loading_step_started')
  if (startEvents.length === 0) {
    return blockedResult(
      validInput.attemptId,
      validInput.routeId,
      'incomplete',
      '缺少装车开始日志',
      scoringConfig,
    )
  }

  const finalPos = extractFinalCargoPosition(
    logs,
    finalState.finalCargoPosition,
  )
  if (scoringConfig.finalPositionRequired && !finalPos) {
    return blockedResult(
      validInput.attemptId,
      validInput.routeId,
      'incomplete',
      '缺少最终货物位置',
      scoringConfig,
    )
  }

  const durationInfo = calculateDuration(logs)
  if (durationInfo.durationSeconds === null) {
    return blockedResult(
      validInput.attemptId,
      validInput.routeId,
      'invalid',
      '无法计算耗时：结束时间早于开始时间',
      scoringConfig,
    )
  }

  const resetCount = countEventsByType(logs, 'reset_loading_step')
  const undoCount = countEventsByType(logs, 'undo_last_action')
  const oobCount = countEventsByType(logs, 'cargo_move_blocked_out_of_bounds')
  const collisionCount = countEventsByType(logs, 'cargo_move_blocked_collision')
  const toleranceFailCount = countEventsByType(
    logs,
    'placement_tolerance_failed',
  )
  const recoveryCount = countEventsByType(logs, 'recover_from_error')

  const traceItems: LoadingScoreTraceItem[] = []
  let score = scoringConfig.baseScore

  // Time penalty
  if (durationInfo.durationSeconds > scoringConfig.timeLimitSeconds) {
    const penalty = scoringConfig.overtimePenalty
    score -= penalty
    traceItems.push({
      id: `trace-time-${Date.now()}`,
      category: 'time',
      label: `超时: ${formatDuration(durationInfo.durationSeconds)} (限制 ${formatDuration(scoringConfig.timeLimitSeconds)})`,
      scoreDelta: -penalty,
      evidenceLogIds: [
        durationInfo.startEventId!,
        durationInfo.endEventId!,
      ].filter(Boolean),
      evidenceText: `耗时 ${durationInfo.durationSeconds}s，超出限制 ${durationInfo.durationSeconds - scoringConfig.timeLimitSeconds}s`,
    })
  }

  // Reset penalty
  if (resetCount > 0) {
    const penalty = resetCount * scoringConfig.resetPenalty
    score -= penalty
    traceItems.push({
      id: `trace-reset-${Date.now()}`,
      category: 'reset',
      label: `重置 ${resetCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(logs, 'reset_loading_step'),
      evidenceText: `执行了 ${resetCount} 次重置操作`,
    })
  }

  // Undo penalty
  if (undoCount > 0) {
    const penalty = undoCount * scoringConfig.undoPenalty
    score -= penalty
    traceItems.push({
      id: `trace-undo-${Date.now()}`,
      category: 'undo',
      label: `撤销 ${undoCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(logs, 'undo_last_action'),
      evidenceText: `执行了 ${undoCount} 次撤销操作`,
    })
  }

  // Out of bounds penalty
  if (oobCount > 0) {
    const penalty = oobCount * scoringConfig.outOfBoundsPenalty
    score -= penalty
    traceItems.push({
      id: `trace-oob-${Date.now()}`,
      category: 'error',
      label: `越界错误 ${oobCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(
        logs,
        'cargo_move_blocked_out_of_bounds',
      ),
      evidenceText: `发生 ${oobCount} 次越界移动错误`,
    })
  }

  // Collision penalty
  if (collisionCount > 0) {
    const penalty = collisionCount * scoringConfig.collisionPenalty
    score -= penalty
    traceItems.push({
      id: `trace-collision-${Date.now()}`,
      category: 'error',
      label: `碰撞错误 ${collisionCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(logs, 'cargo_move_blocked_collision'),
      evidenceText: `发生 ${collisionCount} 次碰撞移动错误`,
    })
  }

  // Tolerance fail penalty
  if (toleranceFailCount > 0) {
    const penalty = toleranceFailCount * scoringConfig.toleranceFailPenalty
    score -= penalty
    traceItems.push({
      id: `trace-tolerance-${Date.now()}`,
      category: 'tolerance',
      label: `容差失败 ${toleranceFailCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(logs, 'placement_tolerance_failed'),
      evidenceText: `发生 ${toleranceFailCount} 次容差判定失败`,
    })
  }

  // Recovery penalty
  if (recoveryCount > 0) {
    const penalty = recoveryCount * scoringConfig.recoveryPenalty
    score -= penalty
    traceItems.push({
      id: `trace-recovery-${Date.now()}`,
      category: 'recovery',
      label: `错误恢复 ${recoveryCount} 次`,
      scoreDelta: -penalty,
      evidenceLogIds: getEventIdsByType(logs, 'recover_from_error'),
      evidenceText: `执行了 ${recoveryCount} 次错误恢复`,
    })
  }

  // Tolerance pass bonus (completion)
  const tolerancePass =
    finalState.toleranceStatus === 'pass' ||
    finalState.toleranceStatus === 'pass_with_warning'
  if (scoringConfig.tolerancePassRequired && !tolerancePass) {
    const penalty = scoringConfig.toleranceFailPenalty
    score -= penalty
    traceItems.push({
      id: `trace-tolerance-final-${Date.now()}`,
      category: 'tolerance',
      label: '最终容差未通过',
      scoreDelta: -penalty,
      evidenceLogIds: [],
      evidenceText: `最终容差状态: ${finalState.toleranceStatus ?? '未知'}`,
    })
  }

  // Clamp score
  score = Math.max(
    scoringConfig.minScore,
    Math.min(scoringConfig.maxScore, score),
  )

  // Add completion trace
  traceItems.push({
    id: `trace-completion-${Date.now()}`,
    category: 'completion',
    label: '基础分',
    scoreDelta: scoringConfig.baseScore,
    evidenceLogIds: [],
    evidenceText: `装车步骤基础分 ${scoringConfig.baseScore}`,
  })

  const summary = `得分 ${score}/${scoringConfig.maxScore}，耗时 ${formatDuration(durationInfo.durationSeconds)}，重置 ${resetCount} 次，撤销 ${undoCount} 次，错误 ${oobCount + collisionCount} 次，恢复 ${recoveryCount} 次`

  return {
    id: `score-${Date.now()}`,
    attemptId: validInput.attemptId,
    routeId: validInput.routeId,
    status: 'scored',
    totalScore: score,
    maxScore: scoringConfig.maxScore,
    minScore: scoringConfig.minScore,
    durationSeconds: durationInfo.durationSeconds,
    resetCount,
    undoCount,
    outOfBoundsErrorCount: oobCount,
    collisionErrorCount: collisionCount,
    toleranceFailCount,
    recoveryCount,
    finalCargoPosition: finalPos,
    finalToleranceStatus: finalState.toleranceStatus,
    traceItems,
    summary,
    teachingNote:
      '本评分为教学简化评分，基于装车步骤日志统计。不替代真实工程评分或教师评分。',
    calculatedAt: now(),
  }
}

export function createLoadingScoreOperationLog(
  action: LoadingScoreOperationLog['action'],
  attemptId: string | undefined,
  resultStatus: LoadingStepScoreStatus,
  message: string,
  scoreResultId?: string,
  routeId?: string,
): LoadingScoreOperationLog {
  return {
    id: `score-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    attemptId,
    routeId,
    action,
    scoreResultId,
    resultStatus,
    message,
    createdAt: now(),
  }
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function blockedResult(
  attemptId: string | undefined,
  routeId: string | undefined,
  status: LoadingStepScoreStatus,
  reason: string,
  config: LoadingStepScoringConfig,
): LoadingStepScoreResult {
  return {
    id: `score-blocked-${Date.now()}`,
    attemptId,
    routeId,
    status,
    totalScore: 0,
    maxScore: config.maxScore,
    minScore: config.minScore,
    resetCount: 0,
    undoCount: 0,
    outOfBoundsErrorCount: 0,
    collisionErrorCount: 0,
    toleranceFailCount: 0,
    recoveryCount: 0,
    traceItems: [],
    summary: reason,
    teachingNote: reason,
    calculatedAt: now(),
  }
}
