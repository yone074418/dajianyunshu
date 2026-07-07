/**
 * AHP (Analytic Hierarchy Process) 类型定义
 *
 * Day102: 实现层次分析法权重计算
 */

// ─── 判断矩阵 ──────────────────────────────────────────────────────────────

export interface JudgmentMatrix {
  /** 矩阵名称（如 "一级指标"、"过程质量子指标"） */
  name: string
  /** 准则/指标名称列表 */
  criteria: string[]
  /** 判断矩阵 n×n，必须为正互反矩阵 */
  matrix: number[][]
}

// ─── AHP 计算结果 ──────────────────────────────────────────────────────────

export interface AHPResult {
  /** 计算得到的权重向量 */
  weights: number[]
  /** 最大特征值 λmax */
  lambdaMax: number
  /** 一致性指标 CI */
  ci: number
  /** 一致性比率 CR */
  cr: number
  /** 一致性是否通过 (CR < 0.1) */
  isConsistent: boolean
  /** 矩阵阶数 */
  n: number
  /** 版本标识 */
  version: string
  /** 计算时间 */
  calculatedAt: string
}

// ─── AHP 层级结构 ──────────────────────────────────────────────────────────

export interface AHPLevel {
  /** 层级名称 */
  name: string
  /** 层级类型 */
  type: 'goal' | 'criteria' | 'indicator'
  /** 子项名称 */
  items: string[]
  /** 判断矩阵 */
  matrix: JudgmentMatrix
}

export interface AHPHierarchy {
  /** 目标层 */
  goal: string
  /** 准则层 */
  criteria: AHPLevel
  /** 指标层（每个准则下的指标） */
  indicators: AHPLevel[]
  /** 版本 */
  version: string
}

// ─── 验证结果 ──────────────────────────────────────────────────────────────

export interface MatrixValidation {
  valid: boolean
  errors: string[]
}
