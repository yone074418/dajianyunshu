import { describe, it, expect } from 'vitest'
import {
  getAllIndexes,
  getIndexesByCategory,
  getIndexesBySubCategory,
  getIndexById,
  getCategoryWeights,
  getCategoryWeight,
  getSubCategoryWeight,
  validateWeights,
  getAvailableVersions,
  getConfigVersion,
  getDataSourceSummary,
} from './evaluationService'
import { EVALUATION_CATEGORIES, CATEGORY_NAMES } from '../../types/evaluation'

describe('evaluationService', () => {
  describe('getAllIndexes', () => {
    it('returns all indexes for latest version', () => {
      const indexes = getAllIndexes()
      expect(indexes.length).toBeGreaterThan(0)
    })

    it('returns indexes with required fields', () => {
      const indexes = getAllIndexes()
      for (const idx of indexes) {
        expect(idx.id).toBeTruthy()
        expect(idx.name).toBeTruthy()
        expect(idx.category).toBeTruthy()
        expect(idx.subCategory).toBeTruthy()
        expect(idx.weight).toBeGreaterThan(0)
        expect(idx.dataSource).toBeTruthy()
        expect(idx.version).toBeTruthy()
      }
    })
  })

  describe('getIndexesByCategory', () => {
    it('returns indexes for process_quality', () => {
      const indexes = getIndexesByCategory('process_quality')
      expect(indexes.length).toBeGreaterThan(0)
      for (const idx of indexes) {
        expect(idx.category).toBe('process_quality')
      }
    })

    it('returns indexes for scheme_design', () => {
      const indexes = getIndexesByCategory('scheme_design')
      expect(indexes.length).toBeGreaterThan(0)
    })

    it('returns indexes for transport_safety', () => {
      const indexes = getIndexesByCategory('transport_safety')
      expect(indexes.length).toBeGreaterThan(0)
    })

    it('returns indexes for learning_performance', () => {
      const indexes = getIndexesByCategory('learning_performance')
      expect(indexes.length).toBeGreaterThan(0)
    })
  })

  describe('getIndexesBySubCategory', () => {
    it('returns indexes for error_count', () => {
      const indexes = getIndexesBySubCategory('error_count')
      expect(indexes.length).toBeGreaterThan(0)
      for (const idx of indexes) {
        expect(idx.subCategory).toBe('error_count')
      }
    })
  })

  describe('getIndexById', () => {
    it('returns existing index', () => {
      const idx = getIndexById('proc_error_total')
      expect(idx).not.toBeNull()
      expect(idx?.name).toBe('总错误次数')
    })

    it('returns null for non-existing index', () => {
      const idx = getIndexById('non_existing')
      expect(idx).toBeNull()
    })
  })

  describe('getCategoryWeights', () => {
    it('returns all category weights', () => {
      const weights = getCategoryWeights()
      expect(weights).toHaveLength(4)
    })

    it('category weights sum to 1.0', () => {
      const weights = getCategoryWeights()
      const sum = weights.reduce((s, w) => s + w.weight, 0)
      expect(sum).toBeCloseTo(1.0, 3)
    })
  })

  describe('getCategoryWeight', () => {
    it('returns correct weight for each category', () => {
      expect(getCategoryWeight('process_quality')).toBeCloseTo(0.3, 2)
      expect(getCategoryWeight('scheme_design')).toBeCloseTo(0.3, 2)
      expect(getCategoryWeight('transport_safety')).toBeCloseTo(0.25, 2)
      expect(getCategoryWeight('learning_performance')).toBeCloseTo(0.15, 2)
    })
  })

  describe('getSubCategoryWeight', () => {
    it('returns correct weight', () => {
      expect(getSubCategoryWeight('operation_normativity')).toBeCloseTo(0.4, 2)
      expect(getSubCategoryWeight('error_count')).toBeCloseTo(0.35, 2)
    })
  })

  describe('validateWeights', () => {
    it('validates v1.0 as valid', () => {
      const result = validateWeights('v1.0')
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('validates latest config as valid', () => {
      const result = validateWeights()
      expect(result.valid).toBe(true)
    })

    it('rejects non-existing version', () => {
      const result = validateWeights('v99.0')
      expect(result.valid).toBe(false)
    })
  })

  describe('versions', () => {
    it('lists available versions', () => {
      const versions = getAvailableVersions()
      expect(versions).toContain('v1.0')
    })

    it('gets config by version', () => {
      const config = getConfigVersion('v1.0')
      expect(config).not.toBeNull()
      expect(config?.version).toBe('v1.0')
    })

    it('returns null for non-existing version', () => {
      const config = getConfigVersion('v99.0')
      expect(config).toBeNull()
    })
  })

  describe('dataSource', () => {
    it('returns data source summary', () => {
      const summary = getDataSourceSummary()
      expect(summary.length).toBeGreaterThan(0)
      for (const item of summary) {
        expect(item.indexId).toBeTruthy()
        expect(item.dataSource).toBeTruthy()
      }
    })

    it('all indexes have valid data sources', () => {
      const indexes = getAllIndexes()
      const validSources = [
        'operation_logs',
        'attempt_steps',
        'rule_check_results',
        'transport_results',
        'loading_score',
        'transport_precheck',
      ]
      for (const idx of indexes) {
        expect(validSources).toContain(idx.dataSource)
      }
    })
  })

  describe('index completeness', () => {
    it('covers all 4 top-level categories', () => {
      const indexes = getAllIndexes()
      for (const cat of EVALUATION_CATEGORIES) {
        const catIndexes = indexes.filter((i) => i.category === cat)
        expect(catIndexes.length).toBeGreaterThan(0)
      }
    })

    it('category names are defined', () => {
      for (const cat of EVALUATION_CATEGORIES) {
        expect(CATEGORY_NAMES[cat]).toBeTruthy()
      }
    })

    it('index IDs are unique', () => {
      const indexes = getAllIndexes()
      const ids = indexes.map((i) => i.id)
      expect(new Set(ids).size).toBe(ids.length)
    })
  })
})
