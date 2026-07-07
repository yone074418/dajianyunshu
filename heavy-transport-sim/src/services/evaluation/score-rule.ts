/**
 * 评分规则
 *
 * 定义每个评价指标的评分函数：原始实验数据 → 0~100 分
 * 规则基于 Day101 指标体系的数据来源和聚合方式
 */

import type { ScoreRule, ExperimentData } from '../../types/scoring'

// ─── 辅助函数 ──────────────────────────────────────────────────────────────

/** 将值限制在 [min, max] 范围内 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 反向指标归一化：值越低得分越高 */
function inverseNormalize(
  value: number,
  maxValue: number,
  perfectThreshold: number = 0,
): number {
  if (maxValue <= 0) return 100
  const capped = clamp(value, 0, maxValue)
  return clamp(
    ((maxValue - capped) / (maxValue - perfectThreshold)) * 100,
    0,
    100,
  )
}

/** 正向指标归一化：值越高得分越高 */
function normalize(value: number, maxValue: number): number {
  if (maxValue <= 0) return 100
  return clamp((value / maxValue) * 100, 0, 100)
}

/** 百分比转分数（0-1 → 0-100） */
function rateToScore(rate: number): number {
  return clamp(rate * 100, 0, 100)
}

/** 二值指标转分数 */
function binaryToScore(passed: boolean): number {
  return passed ? 100 : 0
}

// ─── 评分规则定义 ──────────────────────────────────────────────────────────

/** 操作步骤完成数（6阶段完成数 → 0-100） */
const procOpCountRule: ScoreRule = {
  indexId: 'proc_op_count',
  indexName: '操作步骤完成数',
  description: '六阶段操作步骤的完成数量，满分=6步全部通过',
  scoreFn: (data) => {
    const passed = data.steps.filter((s) => s.status === 'passed').length
    return normalize(passed, 6)
  },
}

/** 各步骤平均耗时（反向指标：耗时越短越好） */
const procStepDurationRule: ScoreRule = {
  indexId: 'proc_step_duration',
  indexName: '各步骤平均耗时',
  description: '各步骤平均耗时，满分基准=300秒/步以内',
  scoreFn: (data) => {
    const passedSteps = data.steps.filter((s) => s.status === 'passed')
    if (passedSteps.length === 0) return 0
    const avgDuration =
      passedSteps.reduce((s, step) => s + step.durationSeconds, 0) /
      passedSteps.length
    // 基准：300秒内满分，超过3600秒为0分
    return inverseNormalize(avgDuration, 3600, 300)
  },
}

/** 总错误次数（反向指标：错误越少越好） */
const procErrorTotalRule: ScoreRule = {
  indexId: 'proc_error_total',
  indexName: '总错误次数',
  description: '错误次数0为满分，20次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.operationLogs.errorCount, 20)
  },
}

/** 规则检查失败次数（反向指标） */
const procRuleFailRule: ScoreRule = {
  indexId: 'proc_rule_fail',
  indexName: '规则检查失败次数',
  description: '规则检查失败次数0为满分，10次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.operationLogs.ruleFailCount, 10)
  },
}

/** 提示使用次数（反向指标：提示越少越好） */
const procHintCountRule: ScoreRule = {
  indexId: 'proc_hint_count',
  indexName: '提示使用次数',
  description: '提示使用0次为满分，15次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.operationLogs.hintCount, 15)
  },
}

/** 车辆配置通过率 */
const schemeVehiclePassRule: ScoreRule = {
  indexId: 'scheme_vehicle_pass',
  indexName: '车辆配置通过率',
  description: '车辆选择规则检查通过率',
  scoreFn: (data) => {
    return rateToScore(data.ruleChecks.vehiclePassRate)
  },
}

/** 路线选择正确性（二值：正确路线=100，错误=0） */
const schemeRoutePassRule: ScoreRule = {
  indexId: 'scheme_route_pass',
  indexName: '路线选择正确性',
  description: '是否选择正确路线',
  scoreFn: (data) => {
    return binaryToScore(data.transportResult.success)
  },
}

/** 路线规则检查通过率 */
const schemeRouteRulesRule: ScoreRule = {
  indexId: 'scheme_route_rules',
  indexName: '路线规则检查通过率',
  description: '路线勘测阶段规则检查通过率',
  scoreFn: (data) => {
    return rateToScore(data.ruleChecks.routePassRate)
  },
}

/** 装车操作评分（直接使用 0-100 分数） */
const schemeLoadingScoreRule: ScoreRule = {
  indexId: 'scheme_loading_score',
  indexName: '装车操作评分',
  description: '装车操作综合评分，直接使用装车模块输出分数',
  scoreFn: (data) => {
    return clamp(data.loadingScore, 0, 100)
  },
}

/** 绑扎加固通过率 */
const schemeLashingPassRule: ScoreRule = {
  indexId: 'scheme_lashing_pass',
  indexName: '绑扎加固通过率',
  description: '绑扎加固阶段规则检查通过率',
  scoreFn: (data) => {
    return rateToScore(data.ruleChecks.lashingPassRate)
  },
}

/** 障碍通过情况（二值：到达目的地=100，未到达=0） */
const safeObstaclePassRule: ScoreRule = {
  indexId: 'safe_obstacle_pass',
  indexName: '障碍通过情况',
  description: '运输过程中是否成功通过所有障碍',
  scoreFn: (data) => {
    return binaryToScore(data.transportResult.reachedDestination)
  },
}

/** 运输前复验通过率 */
const safePrecheckPassRule: ScoreRule = {
  indexId: 'safe_precheck_pass',
  indexName: '运输前复验通过率',
  description: '运输前复验检查项通过率',
  scoreFn: (data) => {
    return rateToScore(data.ruleChecks.precheckPassRate)
  },
}

/** 运输失败次数（反向指标） */
const safeFailureCountRule: ScoreRule = {
  indexId: 'safe_failure_count',
  indexName: '运输失败次数',
  description: '运输失败0次为满分，5次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.transportResult.failureCount, 5)
  },
}

/** 最终运输结果（二值：成功=100，失败=0） */
const safeTransportResultRule: ScoreRule = {
  indexId: 'safe_transport_result',
  indexName: '最终运输结果',
  description: '最终运输是否成功到达目的地',
  scoreFn: (data) => {
    return binaryToScore(data.transportResult.reachedDestination)
  },
}

/** 总完成时间（反向指标） */
const learnTotalTimeRule: ScoreRule = {
  indexId: 'learn_total_time',
  indexName: '总完成时间',
  description: '总完成时间，1800秒内满分，7200秒以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.totalDurationSeconds, 7200, 1800)
  },
}

/** 重试次数（反向指标） */
const learnRetryCountRule: ScoreRule = {
  indexId: 'learn_retry_count',
  indexName: '重试次数',
  description: '重试0次为满分，10次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.operationLogs.retryCount, 10)
  },
}

/** 修改次数（反向指标） */
const learnModificationCountRule: ScoreRule = {
  indexId: 'learn_modification_count',
  indexName: '修改次数',
  description: '修改/撤销0次为满分，15次以上为0分',
  scoreFn: (data) => {
    return inverseNormalize(data.operationLogs.undoCount, 15)
  },
}

// ─── 规则注册表 ────────────────────────────────────────────────────────────

export const SCORE_RULES_VERSION = 'score-v1.0'

const allRules: ScoreRule[] = [
  procOpCountRule,
  procStepDurationRule,
  procErrorTotalRule,
  procRuleFailRule,
  procHintCountRule,
  schemeVehiclePassRule,
  schemeRoutePassRule,
  schemeRouteRulesRule,
  schemeLoadingScoreRule,
  schemeLashingPassRule,
  safeObstaclePassRule,
  safePrecheckPassRule,
  safeFailureCountRule,
  safeTransportResultRule,
  learnTotalTimeRule,
  learnRetryCountRule,
  learnModificationCountRule,
]

const ruleMap = new Map<string, ScoreRule>(allRules.map((r) => [r.indexId, r]))

// ─── 导出函数 ──────────────────────────────────────────────────────────────

/** 获取全部评分规则 */
export function getAllScoreRules(): ScoreRule[] {
  return [...allRules]
}

/** 按指标ID获取评分规则 */
export function getScoreRule(indexId: string): ScoreRule | null {
  return ruleMap.get(indexId) ?? null
}

/** 计算单指标得分 */
export function calculateIndexScore(
  indexId: string,
  data: ExperimentData,
): number | null {
  const rule = ruleMap.get(indexId)
  if (!rule) return null
  return clamp(rule.scoreFn(data), 0, 100)
}
