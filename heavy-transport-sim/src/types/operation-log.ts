/**
 * 统一实验操作日志事件模型
 *
 * Day99: 建立跨模块统一日志结构，替代各模块独立的 *OperationLog 类型。
 * 后续评分、教师端分析、日志统计均基于此模型。
 */

// ─── Step 枚举 ──────────────────────────────────────────────────────────────

/** 实验步骤，对应六阶段及其子操作 */
export const OPERATION_STEPS = [
  'TASK_INTRODUCTION',
  'VEHICLE_SELECTION',
  'ROUTE_SURVEY',
  'VEHICLE_GROUP',
  'CARGO_LOADING',
  'LASHING',
  'TRANSPORT_PRECHECK',
  'TRANSPORT',
  'RESULT',
  'COMPLETION',
] as const

export type OperationStep = (typeof OPERATION_STEPS)[number]

export const STEP_STAGE_MAP: Record<OperationStep, string> = {
  TASK_INTRODUCTION: 'stage_1_task_intro',
  VEHICLE_SELECTION: 'stage_2_simple_vehicle_selection',
  ROUTE_SURVEY: 'stage_3_route_survey',
  VEHICLE_GROUP: 'stage_4_vehicle_group_confirmation',
  CARGO_LOADING: 'stage_5_loading_and_lashing',
  LASHING: 'stage_5_loading_and_lashing',
  TRANSPORT_PRECHECK: 'stage_6_transport',
  TRANSPORT: 'stage_6_transport',
  RESULT: 'stage_6_transport',
  COMPLETION: 'stage_6_transport',
}

// ─── Action 枚举 ────────────────────────────────────────────────────────────

/** 用户操作动作 */
export const OPERATION_ACTIONS = [
  'ENTER_STEP',
  'VIEW',
  'SELECT',
  'CONFIRM',
  'SUBMIT',
  'RESET',
  'UNDO',
  'CHECK',
  'PASS',
  'FAIL',
  'START',
  'PAUSE',
  'RESUME',
  'COMPLETE',
  'BLOCKED',
  'NAVIGATE',
] as const

export type OperationAction = (typeof OPERATION_ACTIONS)[number]

// ─── Result 枚举 ────────────────────────────────────────────────────────────

/** 操作结果 */
export const OPERATION_RESULTS = [
  'SUCCESS',
  'FAILED',
  'BLOCKED',
  'WARNING',
  'CANCELLED',
  'PENDING',
  'INFO',
] as const

export type OperationResult = (typeof OPERATION_RESULTS)[number]

// ─── 核心事件接口 ────────────────────────────────────────────────────────────

export interface OperationLogEvent {
  /** 唯一标识 */
  id: string
  /** 用户 ID */
  userId: string
  /** 实验尝试 ID */
  attemptId: string
  /** 实验步骤 */
  step: OperationStep
  /** 用户动作 */
  action: OperationAction
  /** 操作结果 */
  result: OperationResult
  /** ISO 时间戳 */
  timestamp: string
  /** 扩展元数据 */
  metadata?: Record<string, unknown>
}

// ─── 创建事件输入 ────────────────────────────────────────────────────────────

export interface CreateOperationLogInput {
  userId: string
  attemptId: string
  step: OperationStep
  action: OperationAction
  result: OperationResult
  metadata?: Record<string, unknown>
}

// ─── 日志提交状态 ────────────────────────────────────────────────────────────

export const LOG_SUBMIT_STATUSES = [
  'pending',
  'submitting',
  'submitted',
  'failed',
  'retrying',
] as const

export type LogSubmitStatus = (typeof LOG_SUBMIT_STATUSES)[number]

// ─── 队列日志条目 ────────────────────────────────────────────────────────────

export interface QueuedOperationLog {
  id: string
  eventId: string
  userId: string
  attemptId: string
  step: OperationStep
  action: OperationAction
  result: OperationResult
  submitStatus: LogSubmitStatus
  retryCount: number
  createdAt: string
  submittedAt?: string
  metadata?: Record<string, unknown>
  lastError?: string
}

// ─── 批量提交结果 ────────────────────────────────────────────────────────────

export interface BatchSubmitResult {
  successIds: string[]
  failedIds: string[]
  alreadySubmittedIds: string[]
}

// ─── 远程存储接口 ────────────────────────────────────────────────────────────

export interface LogRemoteStorage {
  batchSubmit(logs: QueuedOperationLog[]): Promise<BatchSubmitResult>
}
