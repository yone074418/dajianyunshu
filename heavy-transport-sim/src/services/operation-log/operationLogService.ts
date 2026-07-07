import type {
  OperationLogEvent,
  CreateOperationLogInput,
  OperationStep,
  OperationResult,
} from '../../types/operation-log'
import { useOperationLogStore } from '../../stores/operation-log/operationLogStore'

/**
 * 统一操作日志服务
 *
 * 页面不应直接拼接日志对象，而是通过此服务记录。
 * 服务内部处理 ID 生成、时间戳、校验。
 */

// ─── 核心记录方法 ────────────────────────────────────────────────────────────

/**
 * 记录一条操作日志
 *
 * @example
 * operationLogService.record({
 *   userId: 'user-1',
 *   attemptId: 'attempt-1',
 *   step: 'TASK_INTRODUCTION',
 *   action: 'ENTER_STEP',
 *   result: 'SUCCESS',
 * })
 */
export function record(input: CreateOperationLogInput): OperationLogEvent {
  return useOperationLogStore.getState().addEvent(input)
}

/**
 * 记录进入步骤
 */
export function recordEnterStep(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'ENTER_STEP',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录查看操作
 */
export function recordView(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'VIEW',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录选择操作
 */
export function recordSelect(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'SELECT',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录确认操作
 */
export function recordConfirm(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'CONFIRM',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录检查/校验操作
 */
export function recordCheck(
  userId: string,
  attemptId: string,
  step: OperationStep,
  result: OperationResult,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({ userId, attemptId, step, action: 'CHECK', result, metadata })
}

/**
 * 记录重置操作
 */
export function recordReset(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'RESET',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录撤销操作
 */
export function recordUndo(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'UNDO',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录开始运输
 */
export function recordStart(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'START',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录暂停
 */
export function recordPause(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'PAUSE',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录恢复
 */
export function recordResume(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'RESUME',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录完成
 */
export function recordComplete(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'COMPLETE',
    result: 'SUCCESS',
    metadata,
  })
}

/**
 * 记录阻断
 */
export function recordBlocked(
  userId: string,
  attemptId: string,
  step: OperationStep,
  metadata?: Record<string, unknown>,
): OperationLogEvent {
  return record({
    userId,
    attemptId,
    step,
    action: 'BLOCKED',
    result: 'BLOCKED',
    metadata,
  })
}

// ─── 查询方法 ────────────────────────────────────────────────────────────────

export function getEvents(): OperationLogEvent[] {
  return useOperationLogStore.getState().getEvents()
}

export function getEventsByAttempt(attemptId: string): OperationLogEvent[] {
  return useOperationLogStore.getState().getEventsByAttempt(attemptId)
}

export function getEventsByStep(step: OperationStep): OperationLogEvent[] {
  return useOperationLogStore.getState().getEventsByStep(step)
}

export function getEventCount(): number {
  return useOperationLogStore.getState().getEventCount()
}

export function clearEvents(): void {
  useOperationLogStore.getState().clearEvents()
}
