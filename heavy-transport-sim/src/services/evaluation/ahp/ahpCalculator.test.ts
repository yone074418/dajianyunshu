import { describe, it, expect } from 'vitest'
import {
  validateMatrix,
  calculateWeights,
  calculateLambdaMax,
  calculateCI,
  calculateCR,
  getRI,
  performAHP,
  performMultiLevelAHP,
} from './ahpCalculator'
import type { JudgmentMatrix } from '../../../types/ahp'
import {
  criteriaJudgmentMatrix,
  allIndicatorMatrices,
  testConsistentMatrix,
  testInconsistentMatrix,
} from '../../../config/ahp-matrix'

describe('ahpCalculator', () => {
  describe('calculateWeights', () => {
    it('calculates weights for 3x3 matrix', () => {
      const matrix = [
        [1, 3, 5],
        [1 / 3, 1, 2],
        [1 / 5, 0.5, 1],
      ]
      const weights = calculateWeights(matrix)
      expect(weights).toHaveLength(3)
      const sum = weights.reduce((s, w) => s + w, 0)
      expect(sum).toBeCloseTo(1.0, 3)
    })

    it('equal matrix gives equal weights', () => {
      const matrix = [
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
      ]
      const weights = calculateWeights(matrix)
      for (const w of weights) {
        expect(w).toBeCloseTo(1 / 3, 3)
      }
    })

    it('returns empty for empty matrix', () => {
      expect(calculateWeights([])).toEqual([])
    })
  })

  describe('calculateLambdaMax', () => {
    it('calculates lambda max for consistent matrix', () => {
      const matrix = [
        [1, 3, 5],
        [1 / 3, 1, 2],
        [1 / 5, 0.5, 1],
      ]
      const weights = calculateWeights(matrix)
      const lambdaMax = calculateLambdaMax(matrix, weights)
      expect(lambdaMax).toBeGreaterThan(0)
      expect(lambdaMax).toBeCloseTo(3, 0)
    })

    it('perfectly consistent matrix has lambdaMax = n', () => {
      const matrix = [
        [1, 2, 4],
        [0.5, 1, 2],
        [0.25, 0.5, 1],
      ]
      const weights = calculateWeights(matrix)
      const lambdaMax = calculateLambdaMax(matrix, weights)
      expect(lambdaMax).toBeCloseTo(3, 1)
    })
  })

  describe('CI and CR', () => {
    it('CI is 0 for perfectly consistent matrix', () => {
      expect(calculateCI(3, 3)).toBeCloseTo(0, 5)
    })

    it('CI is positive for inconsistent matrix', () => {
      const ci = calculateCI(3.1, 3)
      expect(ci).toBeGreaterThan(0)
    })

    it('CR is 0 when CI is 0', () => {
      expect(calculateCR(0, 3)).toBeCloseTo(0, 5)
    })

    it('CR is positive when CI is positive', () => {
      const cr = calculateCR(0.05, 3)
      expect(cr).toBeGreaterThan(0)
    })
  })

  describe('RI table', () => {
    it('returns correct RI for common sizes', () => {
      expect(getRI(1)).toBe(0)
      expect(getRI(2)).toBe(0)
      expect(getRI(3)).toBe(0.58)
      expect(getRI(4)).toBe(0.9)
      expect(getRI(5)).toBe(1.12)
    })

    it('returns 0 for unknown sizes', () => {
      expect(getRI(0)).toBe(0)
      expect(getRI(11)).toBe(0)
    })
  })

  describe('validateMatrix', () => {
    it('validates correct matrix', () => {
      const result = validateMatrix(testConsistentMatrix)
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('rejects empty criteria', () => {
      const m: JudgmentMatrix = { name: 'test', criteria: [], matrix: [] }
      const result = validateMatrix(m)
      expect(result.valid).toBe(false)
    })

    it('rejects non-square matrix', () => {
      const m: JudgmentMatrix = {
        name: 'test',
        criteria: ['A', 'B'],
        matrix: [
          [1, 2, 3],
          [0.5, 1, 1],
        ],
      }
      const result = validateMatrix(m)
      expect(result.valid).toBe(false)
    })

    it('rejects non-reciprocal matrix', () => {
      const m: JudgmentMatrix = {
        name: 'test',
        criteria: ['A', 'B'],
        matrix: [
          [1, 3],
          [0.5, 1],
        ],
      }
      const result = validateMatrix(m)
      expect(result.valid).toBe(false)
    })

    it('rejects wrong diagonal', () => {
      const m: JudgmentMatrix = {
        name: 'test',
        criteria: ['A', 'B'],
        matrix: [
          [2, 3],
          [1 / 3, 1],
        ],
      }
      const result = validateMatrix(m)
      expect(result.valid).toBe(false)
    })
  })

  describe('performAHP', () => {
    it('calculates AHP for consistent matrix', () => {
      const result = performAHP(testConsistentMatrix)
      expect(result.weights).toHaveLength(3)
      const sum = result.weights.reduce((s, w) => s + w, 0)
      expect(sum).toBeCloseTo(1.0, 3)
      expect(result.lambdaMax).toBeGreaterThan(0)
      expect(result.ci).toBeGreaterThanOrEqual(0)
      expect(result.cr).toBeGreaterThanOrEqual(0)
      expect(result.n).toBe(3)
      expect(result.version).toBeTruthy()
    })

    it('consistent matrix passes consistency check', () => {
      const result = performAHP(testConsistentMatrix)
      expect(result.isConsistent).toBe(true)
      expect(result.cr).toBeLessThan(0.1)
    })

    it('inconsistent matrix fails consistency check', () => {
      const result = performAHP(testInconsistentMatrix)
      expect(result.isConsistent).toBe(false)
      expect(result.cr).toBeGreaterThanOrEqual(0.1)
    })

    it('throws on invalid matrix', () => {
      const m: JudgmentMatrix = {
        name: 'bad',
        criteria: ['A'],
        matrix: [[2]],
      }
      expect(() => performAHP(m)).toThrow('INVALID_MATRIX')
    })
  })

  describe('multi-level AHP', () => {
    it('calculates combined weights', () => {
      const result = performMultiLevelAHP(
        criteriaJudgmentMatrix,
        allIndicatorMatrices,
      )

      expect(result.criteriaResult.weights).toHaveLength(4)
      expect(result.indicatorResults).toHaveLength(4)

      const combinedSum = Object.values(result.combinedWeights).reduce(
        (s, w) => s + w,
        0,
      )
      expect(combinedSum).toBeCloseTo(1.0, 2)
    })

    it('combined weights map to correct indicators', () => {
      const result = performMultiLevelAHP(
        criteriaJudgmentMatrix,
        allIndicatorMatrices,
      )

      expect(result.combinedWeights['操作规范性']).toBeGreaterThan(0)
      expect(result.combinedWeights['路线选择']).toBeGreaterThan(0)
      expect(result.combinedWeights['运输结果']).toBeGreaterThan(0)
      expect(result.combinedWeights['完成时间']).toBeGreaterThan(0)
    })
  })
})
