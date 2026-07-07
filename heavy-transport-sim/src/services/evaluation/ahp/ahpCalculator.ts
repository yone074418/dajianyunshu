/**
 * AHP 权重计算器
 *
 * 实现标准 AHP 流程：判断矩阵 → 权重计算 → 一致性检验
 * 使用几何平均法计算权重
 */

import type {
  JudgmentMatrix,
  AHPResult,
  MatrixValidation,
} from '../../../types/ahp'

// ─── 随机一致性指标 RI 表 ──────────────────────────────────────────────────

const RI_TABLE: Record<number, number> = {
  1: 0,
  2: 0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
}

const CURRENT_VERSION = 'ahp-v1.0'

// ─── 矩阵验证 ──────────────────────────────────────────────────────────────

export function validateMatrix(matrix: JudgmentMatrix): MatrixValidation {
  const errors: string[] = []

  if (!matrix.criteria || matrix.criteria.length === 0) {
    errors.push('准则列表为空')
  }

  if (!matrix.matrix || matrix.matrix.length === 0) {
    errors.push('矩阵为空')
  }

  const n = matrix.criteria.length
  if (matrix.matrix.length !== n) {
    errors.push(`矩阵行数 ${matrix.matrix.length} ≠ 准则数 ${n}`)
  }

  for (let i = 0; i < matrix.matrix.length; i++) {
    if (matrix.matrix[i].length !== n) {
      errors.push(`第 ${i + 1} 行列数 ${matrix.matrix[i].length} ≠ ${n}`)
    }
  }

  // 检查对角线为 1
  for (let i = 0; i < n; i++) {
    if (matrix.matrix[i] && Math.abs(matrix.matrix[i][i] - 1) > 0.001) {
      errors.push(`对角线 [${i}][${i}] = ${matrix.matrix[i][i]} ≠ 1`)
    }
  }

  // 检查互反性 aij * aji = 1
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (matrix.matrix[i] && matrix.matrix[j]) {
        const aij = matrix.matrix[i][j]
        const aji = matrix.matrix[j][i]
        if (Math.abs(aij * aji - 1) > 0.01) {
          errors.push(
            `互反性错误 [${i}][${j}]×[${j}][${i}] = ${aij}×${aji} = ${(aij * aji).toFixed(4)} ≠ 1`,
          )
        }
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

// ─── 权重计算（几何平均法） ─────────────────────────────────────────────────

export function calculateWeights(matrix: number[][]): number[] {
  const n = matrix.length
  if (n === 0) return []

  // 几何平均法：每行元素的几何平均
  const geometricMeans: number[] = []
  for (let i = 0; i < n; i++) {
    let product = 1
    for (let j = 0; j < n; j++) {
      product *= matrix[i][j]
    }
    geometricMeans.push(Math.pow(product, 1 / n))
  }

  // 归一化
  const sum = geometricMeans.reduce((s, v) => s + v, 0)
  if (sum === 0) return geometricMeans.map(() => 0)

  return geometricMeans.map((v) => v / sum)
}

// ─── 最大特征值计算 ────────────────────────────────────────────────────────

export function calculateLambdaMax(
  matrix: number[][],
  weights: number[],
): number {
  const n = matrix.length
  if (n === 0 || weights.length === 0) return 0

  // Aw = λw，用 Aw/w 的平均值近似 λmax
  let lambdaSum = 0
  for (let i = 0; i < n; i++) {
    let aw = 0
    for (let j = 0; j < n; j++) {
      aw += matrix[i][j] * weights[j]
    }
    if (weights[i] > 0) {
      lambdaSum += aw / weights[i]
    }
  }

  return lambdaSum / n
}

// ─── 一致性指标 CI ─────────────────────────────────────────────────────────

export function calculateCI(lambdaMax: number, n: number): number {
  if (n <= 1) return 0
  return (lambdaMax - n) / (n - 1)
}

// ─── 一致性比率 CR ─────────────────────────────────────────────────────────

export function getRI(n: number): number {
  return RI_TABLE[n] ?? 0
}

export function calculateCR(ci: number, n: number): number {
  const ri = getRI(n)
  if (ri === 0) return 0
  return ci / ri
}

// ─── 完整 AHP 计算 ─────────────────────────────────────────────────────────

export function performAHP(
  matrix: JudgmentMatrix,
  version: string = CURRENT_VERSION,
): AHPResult {
  const validation = validateMatrix(matrix)
  if (!validation.valid) {
    throw new Error(`INVALID_MATRIX: ${validation.errors.join('; ')}`)
  }

  const n = matrix.criteria.length
  const weights = calculateWeights(matrix.matrix)
  const lambdaMax = calculateLambdaMax(matrix.matrix, weights)
  const ci = calculateCI(lambdaMax, n)
  const cr = calculateCR(ci, n)

  return {
    weights,
    lambdaMax,
    ci,
    cr,
    isConsistent: cr < 0.1,
    n,
    version,
    calculatedAt: new Date().toISOString(),
  }
}

// ─── 多层级 AHP 计算 ───────────────────────────────────────────────────────

export function performMultiLevelAHP(
  criteriaMatrix: JudgmentMatrix,
  indicatorMatrices: JudgmentMatrix[],
  version: string = CURRENT_VERSION,
): {
  criteriaResult: AHPResult
  indicatorResults: AHPResult[]
  combinedWeights: Record<string, number>
} {
  const criteriaResult = performAHP(criteriaMatrix, version)
  const indicatorResults = indicatorMatrices.map((m) => performAHP(m, version))

  // 组合权重：准则权重 × 指标权重
  const combinedWeights: Record<string, number> = {}
  for (let i = 0; i < criteriaMatrix.criteria.length; i++) {
    const criteriaWeight = criteriaResult.weights[i]

    if (indicatorMatrices[i]) {
      for (let j = 0; j < indicatorMatrices[i].criteria.length; j++) {
        const indicatorName = indicatorMatrices[i].criteria[j]
        combinedWeights[indicatorName] =
          criteriaWeight * indicatorResults[i].weights[j]
      }
    }
  }

  return { criteriaResult, indicatorResults, combinedWeights }
}
