/**
 * 学生实验评分类型定义
 *
 * Day103: 基于实验过程数据计算学生得分
 */

// ─── 实验原始数据输入 ──────────────────────────────────────────────────────

/** 单个步骤记录 */
export interface StepRecord {
  stageId: string
  status: 'passed' | 'failed' | 'skipped'
  durationSeconds: number
}

/** 操作日志聚合数据 */
export interface OperationLogAggregate {
  /** 总错误次数（action=FAIL） */
  errorCount: number
  /** 规则检查失败次数 */
  ruleFailCount: number
  /** 提示使用次数 */
  hintCount: number
  /** 重试次数（action=RESET） */
  retryCount: number
  /** 修改/撤销次数（action=UNDO） */
  undoCount: number
}

/** 运输结果数据 */
export interface TransportResultData {
  /** 是否到达目的地 */
  reachedDestination: boolean
  /** 运输是否成功 */
  success: boolean
  /** 运输失败次数 */
  failureCount: number
}

/** 规则检查聚合 */
export interface RuleCheckAggregate {
  /** 车辆配置检查：通过率 */
  vehiclePassRate: number
  /** 路线规则检查：通过率 */
  routePassRate: number
  /** 绑扎加固检查：通过率 */
  lashingPassRate: number
  /** 运输前复验：通过率 */
  precheckPassRate: number
}

/** 学生实验完整原始数据 */
export interface ExperimentData {
  /** 实验尝试 ID */
  attemptId: string
  /** 各步骤记录 */
  steps: StepRecord[]
  /** 操作日志聚合 */
  operationLogs: OperationLogAggregate
  /** 运输结果 */
  transportResult: TransportResultData
  /** 规则检查聚合 */
  ruleChecks: RuleCheckAggregate
  /** 装车评分（0-100） */
  loadingScore: number
  /** 总完成时间（秒） */
  totalDurationSeconds: number
}

// ─── 评分规则 ──────────────────────────────────────────────────────────────

/** 评分函数类型：原始数据 → 0~100 分 */
export type ScoreFunction = (data: ExperimentData) => number

/** 单指标评分规则 */
export interface ScoreRule {
  /** 指标 ID（对应 EvaluationIndex.id） */
  indexId: string
  /** 指标名称 */
  indexName: string
  /** 评分函数 */
  scoreFn: ScoreFunction
  /** 说明 */
  description: string
}

// ─── 评分结果 ──────────────────────────────────────────────────────────────

/** 单指标得分明细 */
export interface ScoreItem {
  /** 指标 ID */
  indexId: string
  /** 指标名称 */
  indexName: string
  /** 一级分类 */
  category: string
  /** 二级分类 */
  subCategory: string
  /** 原始值（归一化前） */
  rawScore: number
  /** 归一化后得分（0-100） */
  normalizedScore: number
  /** 该指标在二级内的权重 */
  indexWeight: number
  /** 二级指标在一级内的权重 */
  subCategoryWeight: number
  /** 一级指标权重 */
  categoryWeight: number
  /** 对总分的贡献 */
  contribution: number
  /** 得分原因说明 */
  reason: string
}

/** 一级分类得分 */
export interface CategoryScoreDetail {
  /** 分类 ID */
  category: string
  /** 分类名称 */
  categoryName: string
  /** 分类权重 */
  weight: number
  /** 分类得分（加权后） */
  score: number
  /** 子项得分 */
  items: ScoreItem[]
}

/** 评分结果 */
export interface ScoreResult {
  /** 总分（0-100） */
  totalScore: number
  /** 各一级分类得分明细 */
  categoryScores: CategoryScoreDetail[]
  /** 全部指标得分明细 */
  items: ScoreItem[]
  /** 评分规则版本 */
  ruleVersion: string
  /** 权重版本 */
  weightVersion: string
  /** 计算时间 */
  calculatedAt: string
}

// ─── 评分错误 ──────────────────────────────────────────────────────────────

export type ScoreError =
  | 'NO_DATA'
  | 'INCOMPLETE_DATA'
  | 'WEIGHT_NOT_FOUND'
  | 'INVALID_WEIGHT_CONFIG'

export interface ScoreErrorResult {
  error: ScoreError
  message: string
}

// ─── 版本信息 ──────────────────────────────────────────────────────────────

export interface ScoreVersionInfo {
  /** 评分规则版本 */
  ruleVersion: string
  /** 权重配置版本 */
  weightVersion: string
  /** AHP 版本（如使用） */
  ahpVersion?: string
  /** 创建时间 */
  createdAt: string
}
