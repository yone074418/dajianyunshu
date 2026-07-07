/**
 * 实验评价指标体系
 *
 * 三级指标结构：一级指标 → 二级指标 → 具体评分项
 * 数据来源：operation_logs、attempt_steps、rule_check_results、transport_results
 */

// ─── 一级指标 ──────────────────────────────────────────────────────────────

export const EVALUATION_CATEGORIES = [
  'process_quality',
  'scheme_design',
  'transport_safety',
  'learning_performance',
] as const

export type EvaluationCategory = (typeof EVALUATION_CATEGORIES)[number]

export const CATEGORY_NAMES: Record<EvaluationCategory, string> = {
  process_quality: '实验过程质量',
  scheme_design: '方案设计能力',
  transport_safety: '运输安全性',
  learning_performance: '学习过程表现',
}

// ─── 二级指标 ──────────────────────────────────────────────────────────────

export const EVALUATION_SUB_CATEGORIES = [
  'operation_normativity',
  'error_count',
  'hint_usage',
  'vehicle_selection',
  'route_selection',
  'cargo_loading',
  'lashing_quality',
  'obstacle_handling',
  'risk_management',
  'transport_result',
  'completion_time',
  'retry_count',
  'modification_count',
] as const

export type EvaluationSubCategory = (typeof EVALUATION_SUB_CATEGORIES)[number]

// ─── 评价指标 ──────────────────────────────────────────────────────────────

export type DataSourceType =
  | 'operation_logs'
  | 'attempt_steps'
  | 'rule_check_results'
  | 'transport_results'
  | 'loading_score'
  | 'transport_precheck'

export type AggregationMethod =
  | 'count' // 计数（如错误次数）
  | 'duration' // 时长（如完成时间）
  | 'pass_rate' // 通过率（如规则检查）
  | 'binary' // 是/否（如是否通过）
  | 'score' // 分数（如装车评分）
  | 'inverse_count' // 反向计数（越少越好）

export interface EvaluationIndex {
  /** 唯一标识 */
  id: string
  /** 指标名称 */
  name: string
  /** 一级分类 */
  category: EvaluationCategory
  /** 二级分类 */
  subCategory: EvaluationSubCategory
  /** 指标说明 */
  description: string
  /** 指标权重（在二级分类内） */
  weight: number
  /** 数据来源 */
  dataSource: DataSourceType
  /** 数据来源字段/筛选条件 */
  dataSourceFilter?: Record<string, unknown>
  /** 聚合方法 */
  aggregation: AggregationMethod
  /** 是否为反向指标（越低越好） */
  isInverse: boolean
  /** 满分值 */
  maxValue: number
  /** 版本 */
  version: string
}

// ─── 权重配置 ──────────────────────────────────────────────────────────────

export interface CategoryWeight {
  category: EvaluationCategory
  weight: number
  name: string
}

export interface SubCategoryWeight {
  subCategory: EvaluationSubCategory
  category: EvaluationCategory
  weight: number
}

export interface EvaluationWeightConfig {
  /** 配置版本 */
  version: string
  /** 创建时间 */
  createdAt: string
  /** 说明 */
  description: string
  /** 一级指标权重 */
  categories: CategoryWeight[]
  /** 二级指标权重（在各自一级内的相对权重） */
  subCategories: SubCategoryWeight[]
  /** 全部评价指标 */
  indexes: EvaluationIndex[]
}

// ─── 评分结果 ──────────────────────────────────────────────────────────────

export interface IndexScore {
  indexId: string
  indexName: string
  rawValue: number
  normalizedScore: number
  weight: number
  weightedScore: number
  evidence: string[]
}

export interface CategoryScore {
  category: EvaluationCategory
  categoryName: string
  weight: number
  score: number
  subScores: IndexScore[]
}

export interface EvaluationResult {
  attemptId: string
  configVersion: string
  totalScore: number
  categoryScores: CategoryScore[]
  calculatedAt: string
}
