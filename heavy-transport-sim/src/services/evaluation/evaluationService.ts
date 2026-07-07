/**
 * 评价指标服务
 *
 * 提供指标查询、权重读取、校验等功能
 * 不实现 AHP 计算和最终评分（Day102）
 */

import type {
  EvaluationIndex,
  EvaluationCategory,
  EvaluationSubCategory,
  EvaluationWeightConfig,
  CategoryWeight,
} from '../../types/evaluation'
import {
  getWeightConfig,
  getLatestWeightConfig,
  listWeightVersions,
  validateWeightConfig,
} from '../../config/evaluation-weight'

// ─── 指标查询 ──────────────────────────────────────────────────────────────

export function getAllIndexes(version?: string): EvaluationIndex[] {
  const config = version ? getWeightConfig(version) : getLatestWeightConfig()
  return config?.indexes ?? []
}

export function getIndexesByCategory(
  category: EvaluationCategory,
  version?: string,
): EvaluationIndex[] {
  return getAllIndexes(version).filter((idx) => idx.category === category)
}

export function getIndexesBySubCategory(
  subCategory: EvaluationSubCategory,
  version?: string,
): EvaluationIndex[] {
  return getAllIndexes(version).filter((idx) => idx.subCategory === subCategory)
}

export function getIndexById(
  id: string,
  version?: string,
): EvaluationIndex | null {
  return getAllIndexes(version).find((idx) => idx.id === id) ?? null
}

// ─── 权重查询 ──────────────────────────────────────────────────────────────

export function getCategoryWeights(version?: string): CategoryWeight[] {
  const config = version ? getWeightConfig(version) : getLatestWeightConfig()
  return config?.categories ?? []
}

export function getCategoryWeight(
  category: EvaluationCategory,
  version?: string,
): number {
  const weights = getCategoryWeights(version)
  return weights.find((w) => w.category === category)?.weight ?? 0
}

export function getSubCategoryWeight(
  subCategory: EvaluationSubCategory,
  version?: string,
): number {
  const config = version ? getWeightConfig(version) : getLatestWeightConfig()
  return (
    config?.subCategories.find((s) => s.subCategory === subCategory)?.weight ??
    0
  )
}

// ─── 校验 ──────────────────────────────────────────────────────────────────

export function validateWeights(version?: string): {
  valid: boolean
  errors: string[]
} {
  const config = version ? getWeightConfig(version) : getLatestWeightConfig()
  if (!config) {
    return { valid: false, errors: [`版本 ${version} 不存在`] }
  }
  return validateWeightConfig(config)
}

// ─── 版本管理 ──────────────────────────────────────────────────────────────

export function getAvailableVersions(): string[] {
  return listWeightVersions()
}

export function getConfigVersion(
  version: string,
): EvaluationWeightConfig | null {
  return getWeightConfig(version)
}

// ─── 数据来源映射 ──────────────────────────────────────────────────────────

export function getDataSourceSummary(
  version?: string,
): {
  indexId: string
  indexName: string
  dataSource: string
  filter: string
}[] {
  const indexes = getAllIndexes(version)
  return indexes.map((idx) => ({
    indexId: idx.id,
    indexName: idx.name,
    dataSource: idx.dataSource,
    filter: idx.dataSourceFilter
      ? JSON.stringify(idx.dataSourceFilter)
      : 'none',
  }))
}
