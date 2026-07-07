/**
 * 评分计算器
 *
 * 整合评分规则 + 权重配置 → 计算总分和明细
 */

import type {
  ExperimentData,
  ScoreResult,
  ScoreItem,
  CategoryScoreDetail,
  ScoreErrorResult,
  ScoreVersionInfo,
} from '../../types/scoring'
import { getAllScoreRules, calculateIndexScore } from './score-rule'
import {
  getLatestWeightConfig,
  getWeightConfig,
  validateWeightConfig,
} from '../../config/evaluation-weight'

const CURRENT_SCORE_VERSION = 'score-v1.0'

// ─── 数据完整性检查 ────────────────────────────────────────────────────────

function validateExperimentData(data: ExperimentData): {
  valid: boolean
  error?: ScoreErrorResult
} {
  if (!data.attemptId) {
    return {
      valid: false,
      error: { error: 'NO_DATA', message: '缺少实验尝试ID' },
    }
  }

  if (!data.steps || data.steps.length === 0) {
    return {
      valid: false,
      error: { error: 'INCOMPLETE_DATA', message: '缺少步骤记录' },
    }
  }

  if (!data.operationLogs) {
    return {
      valid: false,
      error: { error: 'INCOMPLETE_DATA', message: '缺少操作日志数据' },
    }
  }

  if (!data.transportResult) {
    return {
      valid: false,
      error: { error: 'INCOMPLETE_DATA', message: '缺少运输结果数据' },
    }
  }

  if (!data.ruleChecks) {
    return {
      valid: false,
      error: { error: 'INCOMPLETE_DATA', message: '缺少规则检查数据' },
    }
  }

  return { valid: true }
}

// ─── 核心计算 ──────────────────────────────────────────────────────────────

/**
 * 计算学生实验总分
 *
 * @param data 实验原始数据
 * @param weightVersion 权重版本（默认使用最新版本）
 * @returns 评分结果或错误
 */
export function calculateStudentScore(
  data: ExperimentData,
  weightVersion?: string,
): ScoreResult | ScoreErrorResult {
  // 1. 校验数据完整性
  const dataValidation = validateExperimentData(data)
  if (!dataValidation.valid) {
    return dataValidation.error!
  }

  // 2. 获取权重配置
  const weightConfig = weightVersion
    ? getWeightConfig(weightVersion)
    : getLatestWeightConfig()

  if (!weightConfig) {
    return {
      error: 'WEIGHT_NOT_FOUND',
      message: `权重版本 ${weightVersion} 不存在`,
    }
  }

  // 3. 校验权重配置
  const weightValidation = validateWeightConfig(weightConfig)
  if (!weightValidation.valid) {
    return {
      error: 'INVALID_WEIGHT_CONFIG',
      message: `权重配置无效: ${weightValidation.errors.join('; ')}`,
    }
  }

  // 4. 计算各指标得分
  const rules = getAllScoreRules()
  const allItems: ScoreItem[] = []

  for (const rule of rules) {
    const indexConfig = weightConfig.indexes.find(
      (idx) => idx.id === rule.indexId,
    )
    if (!indexConfig) continue

    const rawScore = calculateIndexScore(rule.indexId, data) ?? 0
    const normalizedScore = clamp(rawScore, 0, 100)

    // 找到对应的二级权重和一级权重
    const subCatWeight =
      weightConfig.subCategories.find(
        (s) =>
          s.subCategory === indexConfig.subCategory &&
          s.category === indexConfig.category,
      )?.weight ?? 0

    const catWeight =
      weightConfig.categories.find((c) => c.category === indexConfig.category)
        ?.weight ?? 0

    // 该指标对总分的贡献 = 归一化得分 × 指标权重 × 二级权重 × 一级权重
    const contribution =
      normalizedScore * indexConfig.weight * subCatWeight * catWeight

    allItems.push({
      indexId: rule.indexId,
      indexName: rule.indexName,
      category: indexConfig.category,
      subCategory: indexConfig.subCategory,
      rawScore: rawScore,
      normalizedScore,
      indexWeight: indexConfig.weight,
      subCategoryWeight: subCatWeight,
      categoryWeight: catWeight,
      contribution: round(contribution, 2),
      reason: rule.description,
    })
  }

  // 5. 按一级分类汇总
  const categoryScores: CategoryScoreDetail[] = []
  for (const catWeight of weightConfig.categories) {
    const catItems = allItems.filter(
      (item) => item.category === catWeight.category,
    )
    const catScore = catItems.reduce((sum, item) => sum + item.contribution, 0)

    categoryScores.push({
      category: catWeight.category,
      categoryName: catWeight.name,
      weight: catWeight.weight,
      score: round(catScore, 2),
      items: catItems,
    })
  }

  // 6. 计算总分
  const totalScore = round(
    categoryScores.reduce((sum, cat) => sum + cat.score, 0),
    2,
  )

  return {
    totalScore: clamp(totalScore, 0, 100),
    categoryScores,
    items: allItems,
    ruleVersion: CURRENT_SCORE_VERSION,
    weightVersion: weightConfig.version,
    calculatedAt: new Date().toISOString(),
  }
}

// ─── 版本信息 ──────────────────────────────────────────────────────────────

export function getScoreVersionInfo(weightVersion?: string): ScoreVersionInfo {
  const config = weightVersion
    ? getWeightConfig(weightVersion)
    : getLatestWeightConfig()

  return {
    ruleVersion: CURRENT_SCORE_VERSION,
    weightVersion: config?.version ?? 'unknown',
    createdAt: new Date().toISOString(),
  }
}

export function getScoreRuleVersion(): string {
  return CURRENT_SCORE_VERSION
}

// ─── 辅助函数 ──────────────────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals)
  return Math.round(value * factor) / factor
}
