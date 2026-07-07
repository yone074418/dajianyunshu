/**
 * 评价指标权重配置 v1.0
 *
 * 基于论文《大件运输虚拟仿真实验教学系统》评价体系设计
 * 权重来源：论文第四章评价指标体系
 *
 * 一级指标权重总和 = 1.0
 * 各一级指标内二级指标权重总和 = 1.0
 */

import type {
  EvaluationWeightConfig,
  EvaluationIndex,
  CategoryWeight,
  SubCategoryWeight,
} from '../types/evaluation'

// ─── v1.0 权重配置 ─────────────────────────────────────────────────────────

const V1_0_CATEGORIES: CategoryWeight[] = [
  { category: 'process_quality', weight: 0.3, name: '实验过程质量' },
  { category: 'scheme_design', weight: 0.3, name: '方案设计能力' },
  { category: 'transport_safety', weight: 0.25, name: '运输安全性' },
  { category: 'learning_performance', weight: 0.15, name: '学习过程表现' },
]

const V1_0_SUB_CATEGORIES: SubCategoryWeight[] = [
  // 实验过程质量 (0.30)
  {
    subCategory: 'operation_normativity',
    category: 'process_quality',
    weight: 0.4,
  },
  { subCategory: 'error_count', category: 'process_quality', weight: 0.35 },
  { subCategory: 'hint_usage', category: 'process_quality', weight: 0.25 },

  // 方案设计能力 (0.30)
  { subCategory: 'vehicle_selection', category: 'scheme_design', weight: 0.25 },
  { subCategory: 'route_selection', category: 'scheme_design', weight: 0.3 },
  { subCategory: 'cargo_loading', category: 'scheme_design', weight: 0.25 },
  { subCategory: 'lashing_quality', category: 'scheme_design', weight: 0.2 },

  // 运输安全性 (0.25)
  {
    subCategory: 'obstacle_handling',
    category: 'transport_safety',
    weight: 0.35,
  },
  { subCategory: 'risk_management', category: 'transport_safety', weight: 0.3 },
  {
    subCategory: 'transport_result',
    category: 'transport_safety',
    weight: 0.35,
  },

  // 学习过程表现 (0.15)
  {
    subCategory: 'completion_time',
    category: 'learning_performance',
    weight: 0.4,
  },
  { subCategory: 'retry_count', category: 'learning_performance', weight: 0.3 },
  {
    subCategory: 'modification_count',
    category: 'learning_performance',
    weight: 0.3,
  },
]

const V1_0_INDEXES: EvaluationIndex[] = [
  // ── 实验过程质量 ──
  {
    id: 'proc_op_count',
    name: '操作步骤完成数',
    category: 'process_quality',
    subCategory: 'operation_normativity',
    description: '六阶段操作步骤的完成数量，反映操作规范性',
    weight: 0.5,
    dataSource: 'attempt_steps',
    aggregation: 'count',
    isInverse: false,
    maxValue: 6,
    version: 'v1.0',
  },
  {
    id: 'proc_step_duration',
    name: '各步骤平均耗时',
    category: 'process_quality',
    subCategory: 'operation_normativity',
    description: '各阶段步骤的平均耗时，反映操作熟练度',
    weight: 0.5,
    dataSource: 'attempt_steps',
    dataSourceFilter: { status: 'passed' },
    aggregation: 'duration',
    isInverse: true,
    maxValue: 3600,
    version: 'v1.0',
  },
  {
    id: 'proc_error_total',
    name: '总错误次数',
    category: 'process_quality',
    subCategory: 'error_count',
    description: '实验过程中产生的错误操作总数',
    weight: 0.6,
    dataSource: 'operation_logs',
    dataSourceFilter: { action: 'FAIL' },
    aggregation: 'count',
    isInverse: true,
    maxValue: 20,
    version: 'v1.0',
  },
  {
    id: 'proc_rule_fail',
    name: '规则检查失败次数',
    category: 'process_quality',
    subCategory: 'error_count',
    description: '规则校验不通过的次数',
    weight: 0.4,
    dataSource: 'rule_check_results',
    dataSourceFilter: { is_success: false },
    aggregation: 'count',
    isInverse: true,
    maxValue: 10,
    version: 'v1.0',
  },
  {
    id: 'proc_hint_count',
    name: '提示使用次数',
    category: 'process_quality',
    subCategory: 'hint_usage',
    description: '学生使用教学提示的次数',
    weight: 1.0,
    dataSource: 'operation_logs',
    dataSourceFilter: { action: 'VIEW', step: 'HINT' },
    aggregation: 'count',
    isInverse: true,
    maxValue: 15,
    version: 'v1.0',
  },

  // ── 方案设计能力 ──
  {
    id: 'scheme_vehicle_pass',
    name: '车辆配置通过率',
    category: 'scheme_design',
    subCategory: 'vehicle_selection',
    description: '车辆选择与配置规则的通过情况',
    weight: 1.0,
    dataSource: 'rule_check_results',
    dataSourceFilter: { step_number: 2, is_success: true },
    aggregation: 'pass_rate',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },
  {
    id: 'scheme_route_pass',
    name: '路线选择正确性',
    category: 'scheme_design',
    subCategory: 'route_selection',
    description: '路线勘测与选择的结果，是否选择正确路线',
    weight: 0.6,
    dataSource: 'transport_results',
    dataSourceFilter: { status: 'success' },
    aggregation: 'binary',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },
  {
    id: 'scheme_route_rules',
    name: '路线规则检查通过率',
    category: 'scheme_design',
    subCategory: 'route_selection',
    description: '路线勘测阶段各规则检查的通过率',
    weight: 0.4,
    dataSource: 'rule_check_results',
    dataSourceFilter: { step_number: 3, is_success: true },
    aggregation: 'pass_rate',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },
  {
    id: 'scheme_loading_score',
    name: '装车操作评分',
    category: 'scheme_design',
    subCategory: 'cargo_loading',
    description: '货物装车的综合评分，包含位置精度、重心偏移等',
    weight: 1.0,
    dataSource: 'loading_score',
    aggregation: 'score',
    isInverse: false,
    maxValue: 100,
    version: 'v1.0',
  },
  {
    id: 'scheme_lashing_pass',
    name: '绑扎加固通过率',
    category: 'scheme_design',
    subCategory: 'lashing_quality',
    description: '绑扎加固阶段各检查项的通过率',
    weight: 1.0,
    dataSource: 'rule_check_results',
    dataSourceFilter: { step_number: 5, is_success: true },
    aggregation: 'pass_rate',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },

  // ── 运输安全性 ──
  {
    id: 'safe_obstacle_pass',
    name: '障碍通过情况',
    category: 'transport_safety',
    subCategory: 'obstacle_handling',
    description: '运输过程中障碍物的通过情况',
    weight: 0.5,
    dataSource: 'transport_results',
    dataSourceFilter: { reachedDestination: true },
    aggregation: 'binary',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },
  {
    id: 'safe_precheck_pass',
    name: '运输前复验通过率',
    category: 'transport_safety',
    subCategory: 'obstacle_handling',
    description: '运输前复验各检查项的通过率',
    weight: 0.5,
    dataSource: 'transport_precheck',
    dataSourceFilter: { status: 'passed' },
    aggregation: 'pass_rate',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },
  {
    id: 'safe_failure_count',
    name: '运输失败次数',
    category: 'transport_safety',
    subCategory: 'risk_management',
    description: '运输尝试中失败的次数',
    weight: 1.0,
    dataSource: 'transport_results',
    dataSourceFilter: { status: 'failed' },
    aggregation: 'count',
    isInverse: true,
    maxValue: 5,
    version: 'v1.0',
  },
  {
    id: 'safe_transport_result',
    name: '最终运输结果',
    category: 'transport_safety',
    subCategory: 'transport_result',
    description: '最终运输是否成功到达目的地',
    weight: 1.0,
    dataSource: 'transport_results',
    dataSourceFilter: { reachedDestination: true },
    aggregation: 'binary',
    isInverse: false,
    maxValue: 1,
    version: 'v1.0',
  },

  // ── 学习过程表现 ──
  {
    id: 'learn_total_time',
    name: '总完成时间',
    category: 'learning_performance',
    subCategory: 'completion_time',
    description: '从开始到完成实验的总耗时',
    weight: 1.0,
    dataSource: 'attempt_steps',
    aggregation: 'duration',
    isInverse: true,
    maxValue: 7200,
    version: 'v1.0',
  },
  {
    id: 'learn_retry_count',
    name: '重试次数',
    category: 'learning_performance',
    subCategory: 'retry_count',
    description: '实验过程中重做的次数',
    weight: 1.0,
    dataSource: 'operation_logs',
    dataSourceFilter: { action: 'RESET' },
    aggregation: 'count',
    isInverse: true,
    maxValue: 10,
    version: 'v1.0',
  },
  {
    id: 'learn_modification_count',
    name: '修改次数',
    category: 'learning_performance',
    subCategory: 'modification_count',
    description: '实验过程中回退修改的次数',
    weight: 1.0,
    dataSource: 'operation_logs',
    dataSourceFilter: { action: 'UNDO' },
    aggregation: 'count',
    isInverse: true,
    maxValue: 15,
    version: 'v1.0',
  },
]

// ─── 配置实例 ──────────────────────────────────────────────────────────────

export const evaluationWeightV1_0: EvaluationWeightConfig = {
  version: 'v1.0',
  createdAt: '2026-07-07',
  description: '大件运输虚拟仿真实验评价指标权重配置 v1.0',
  categories: V1_0_CATEGORIES,
  subCategories: V1_0_SUB_CATEGORIES,
  indexes: V1_0_INDEXES,
}

// ─── 版本注册 ──────────────────────────────────────────────────────────────

const weightVersions: Map<string, EvaluationWeightConfig> = new Map([
  ['v1.0', evaluationWeightV1_0],
])

export function getWeightConfig(
  version: string,
): EvaluationWeightConfig | null {
  return weightVersions.get(version) ?? null
}

export function getLatestWeightConfig(): EvaluationWeightConfig {
  return evaluationWeightV1_0
}

export function listWeightVersions(): string[] {
  return Array.from(weightVersions.keys())
}

export function registerWeightConfig(config: EvaluationWeightConfig): void {
  weightVersions.set(config.version, config)
}

// ─── 校验函数 ──────────────────────────────────────────────────────────────

export function validateWeightConfig(config: EvaluationWeightConfig): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  // 校验一级权重总和
  const categorySum = config.categories.reduce((s, c) => s + c.weight, 0)
  if (Math.abs(categorySum - 1.0) > 0.001) {
    errors.push(`一级指标权重总和 ${categorySum.toFixed(4)} ≠ 1.0`)
  }

  // 校验各一级指标内二级权重总和
  const categoriesInConfig = new Set(config.categories.map((c) => c.category))
  for (const cat of categoriesInConfig) {
    const subWeights = config.subCategories
      .filter((s) => s.category === cat)
      .map((s) => s.weight)
    const subSum = subWeights.reduce((s, w) => s + w, 0)
    if (Math.abs(subSum - 1.0) > 0.001) {
      errors.push(`二级指标 [${cat}] 权重总和 ${subSum.toFixed(4)} ≠ 1.0`)
    }
  }

  // 校验各二级指标内评分项权重总和
  const subCatKeys = new Set(
    config.indexes.map((i) => `${i.category}|${i.subCategory}`),
  )
  for (const key of subCatKeys) {
    const [cat, subCat] = key.split('|')
    const idxWeights = config.indexes
      .filter((i) => i.category === cat && i.subCategory === subCat)
      .map((i) => i.weight)
    const idxSum = idxWeights.reduce((s, w) => s + w, 0)
    if (Math.abs(idxSum - 1.0) > 0.001) {
      errors.push(
        `评分项 [${cat}/${subCat}] 权重总和 ${idxSum.toFixed(4)} ≠ 1.0`,
      )
    }
  }

  // 校验版本
  if (!config.version) {
    errors.push('缺少版本号')
  }

  return { valid: errors.length === 0, errors }
}
