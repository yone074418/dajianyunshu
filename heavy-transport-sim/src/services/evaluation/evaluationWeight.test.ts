import { describe, it, expect } from 'vitest'
import {
  evaluationWeightV1_0,
  getWeightConfig,
  getLatestWeightConfig,
  listWeightVersions,
  validateWeightConfig,
  registerWeightConfig,
} from '../../config/evaluation-weight'
import type { EvaluationWeightConfig } from '../../types/evaluation'

describe('evaluation-weight', () => {
  describe('v1.0 config', () => {
    it('has version v1.0', () => {
      expect(evaluationWeightV1_0.version).toBe('v1.0')
    })

    it('has 4 top-level categories', () => {
      expect(evaluationWeightV1_0.categories).toHaveLength(4)
    })

    it('top-level weights sum to 1.0', () => {
      const sum = evaluationWeightV1_0.categories.reduce(
        (s, c) => s + c.weight,
        0,
      )
      expect(sum).toBeCloseTo(1.0, 3)
    })

    it('each category has sub-categories', () => {
      for (const cat of evaluationWeightV1_0.categories) {
        const subs = evaluationWeightV1_0.subCategories.filter(
          (s) => s.category === cat.category,
        )
        expect(subs.length).toBeGreaterThan(0)
      }
    })

    it('sub-category weights within each category sum to 1.0', () => {
      const categories = new Set(
        evaluationWeightV1_0.categories.map((c) => c.category),
      )
      for (const cat of categories) {
        const subs = evaluationWeightV1_0.subCategories.filter(
          (s) => s.category === cat,
        )
        const sum = subs.reduce((s, sub) => s + sub.weight, 0)
        expect(sum).toBeCloseTo(1.0, 3)
      }
    })

    it('index weights within each sub-category sum to 1.0', () => {
      const subKeys = new Set(
        evaluationWeightV1_0.indexes.map(
          (i) => `${i.category}|${i.subCategory}`,
        ),
      )
      for (const key of subKeys) {
        const [cat, subCat] = key.split('|')
        const indexes = evaluationWeightV1_0.indexes.filter(
          (i) => i.category === cat && i.subCategory === subCat,
        )
        const sum = indexes.reduce((s, idx) => s + idx.weight, 0)
        expect(sum).toBeCloseTo(1.0, 3)
      }
    })

    it('all indexes have non-zero weight', () => {
      for (const idx of evaluationWeightV1_0.indexes) {
        expect(idx.weight).toBeGreaterThan(0)
        expect(idx.weight).toBeLessThanOrEqual(1)
      }
    })

    it('all indexes have version v1.0', () => {
      for (const idx of evaluationWeightV1_0.indexes) {
        expect(idx.version).toBe('v1.0')
      }
    })
  })

  describe('validateWeightConfig', () => {
    it('validates v1.0 as valid', () => {
      const result = validateWeightConfig(evaluationWeightV1_0)
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('rejects invalid top-level sum', () => {
      const invalid: EvaluationWeightConfig = {
        ...evaluationWeightV1_0,
        categories: [
          { category: 'process_quality', weight: 0.5, name: 'A' },
          { category: 'scheme_design', weight: 0.8, name: 'B' },
        ],
      }
      const result = validateWeightConfig(invalid)
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('一级'))).toBe(true)
    })

    it('rejects invalid sub-category sum', () => {
      const invalid: EvaluationWeightConfig = {
        ...evaluationWeightV1_0,
        subCategories: [
          {
            subCategory: 'error_count',
            category: 'process_quality',
            weight: 0.5,
          },
          {
            subCategory: 'hint_usage',
            category: 'process_quality',
            weight: 0.8,
          },
        ],
      }
      const result = validateWeightConfig(invalid)
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('二级'))).toBe(true)
    })

    it('rejects missing version', () => {
      const invalid: EvaluationWeightConfig = {
        ...evaluationWeightV1_0,
        version: '',
      }
      const result = validateWeightConfig(invalid)
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('版本'))).toBe(true)
    })
  })

  describe('getWeightConfig', () => {
    it('returns v1.0 config', () => {
      const config = getWeightConfig('v1.0')
      expect(config).not.toBeNull()
      expect(config?.version).toBe('v1.0')
    })

    it('returns null for non-existing version', () => {
      expect(getWeightConfig('v99.0')).toBeNull()
    })
  })

  describe('getLatestWeightConfig', () => {
    it('returns the latest config', () => {
      const config = getLatestWeightConfig()
      expect(config.version).toBe('v1.0')
    })
  })

  describe('listWeightVersions', () => {
    it('lists v1.0', () => {
      expect(listWeightVersions()).toContain('v1.0')
    })
  })

  describe('registerWeightConfig', () => {
    it('registers a new version', () => {
      const v1_1: EvaluationWeightConfig = {
        ...evaluationWeightV1_0,
        version: 'v1.1',
        createdAt: '2026-08-01',
        description: '测试版本 v1.1',
      }
      registerWeightConfig(v1_1)
      expect(listWeightVersions()).toContain('v1.1')
      expect(getWeightConfig('v1.1')?.version).toBe('v1.1')

      // v1.0 should still exist
      expect(getWeightConfig('v1.0')?.version).toBe('v1.0')
    })
  })
})
