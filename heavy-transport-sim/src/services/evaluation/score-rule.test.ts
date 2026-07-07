import { describe, it, expect } from 'vitest'
import {
  getAllScoreRules,
  getScoreRule,
  calculateIndexScore,
  SCORE_RULES_VERSION,
} from './score-rule'
import type { ExperimentData } from '../../types/scoring'

// ─── 测试数据 ──────────────────────────────────────────────────────────────

/** 完美实验数据：所有指标满分 */
const perfectData: ExperimentData = {
  attemptId: 'test-perfect',
  steps: Array.from({ length: 6 }, (_, i) => ({
    stageId: `stage_${i + 1}`,
    status: 'passed' as const,
    durationSeconds: 200,
  })),
  operationLogs: {
    errorCount: 0,
    ruleFailCount: 0,
    hintCount: 0,
    retryCount: 0,
    undoCount: 0,
  },
  transportResult: {
    reachedDestination: true,
    success: true,
    failureCount: 0,
  },
  ruleChecks: {
    vehiclePassRate: 1.0,
    routePassRate: 1.0,
    lashingPassRate: 1.0,
    precheckPassRate: 1.0,
  },
  loadingScore: 100,
  totalDurationSeconds: 1200,
}

/** 差劲实验数据：很多错误，运输失败 */
const poorData: ExperimentData = {
  attemptId: 'test-poor',
  steps: [
    { stageId: 'stage_1', status: 'passed', durationSeconds: 600 },
    { stageId: 'stage_2', status: 'passed', durationSeconds: 800 },
    { stageId: 'stage_3', status: 'failed', durationSeconds: 1200 },
    { stageId: 'stage_4', status: 'skipped', durationSeconds: 0 },
    { stageId: 'stage_5', status: 'skipped', durationSeconds: 0 },
    { stageId: 'stage_6', status: 'skipped', durationSeconds: 0 },
  ],
  operationLogs: {
    errorCount: 15,
    ruleFailCount: 8,
    hintCount: 12,
    retryCount: 7,
    undoCount: 10,
  },
  transportResult: {
    reachedDestination: false,
    success: false,
    failureCount: 4,
  },
  ruleChecks: {
    vehiclePassRate: 0.3,
    routePassRate: 0.2,
    lashingPassRate: 0.4,
    precheckPassRate: 0.5,
  },
  loadingScore: 30,
  totalDurationSeconds: 6000,
}

describe('score-rule', () => {
  describe('getAllScoreRules', () => {
    it('returns all 17 scoring rules', () => {
      const rules = getAllScoreRules()
      expect(rules).toHaveLength(17)
    })

    it('each rule has required fields', () => {
      const rules = getAllScoreRules()
      for (const rule of rules) {
        expect(rule.indexId).toBeTruthy()
        expect(rule.indexName).toBeTruthy()
        expect(typeof rule.scoreFn).toBe('function')
        expect(rule.description).toBeTruthy()
      }
    })
  })

  describe('getScoreRule', () => {
    it('returns rule by id', () => {
      const rule = getScoreRule('proc_error_total')
      expect(rule).not.toBeNull()
      expect(rule!.indexName).toBe('总错误次数')
    })

    it('returns null for unknown id', () => {
      expect(getScoreRule('unknown_index')).toBeNull()
    })
  })

  describe('calculateIndexScore', () => {
    it('returns null for unknown index', () => {
      expect(calculateIndexScore('unknown', perfectData)).toBeNull()
    })

    it('all indexes return 0-100 range', () => {
      const rules = getAllScoreRules()
      for (const rule of rules) {
        const score = calculateIndexScore(rule.indexId, perfectData)
        expect(score).not.toBeNull()
        expect(score!).toBeGreaterThanOrEqual(0)
        expect(score!).toBeLessThanOrEqual(100)

        const poorScore = calculateIndexScore(rule.indexId, poorData)
        expect(poorScore).not.toBeNull()
        expect(poorScore!).toBeGreaterThanOrEqual(0)
        expect(poorScore!).toBeLessThanOrEqual(100)
      }
    })
  })

  describe('proc_op_count', () => {
    it('perfect: 6/6 steps = 100', () => {
      expect(calculateIndexScore('proc_op_count', perfectData)).toBe(100)
    })

    it('3/6 steps = 50', () => {
      const data = {
        ...perfectData,
        steps: [
          ...perfectData.steps.slice(0, 3).map((s) => ({
            ...s,
            status: 'passed' as const,
          })),
          ...perfectData.steps.slice(3).map((s) => ({
            ...s,
            status: 'skipped' as const,
          })),
        ],
      }
      expect(calculateIndexScore('proc_op_count', data)).toBeCloseTo(50, 0)
    })

    it('0 steps = 0', () => {
      const data = { ...perfectData, steps: [] }
      expect(calculateIndexScore('proc_op_count', data)).toBe(0)
    })
  })

  describe('proc_step_duration', () => {
    it('200s avg (below 300s threshold) = 100', () => {
      expect(calculateIndexScore('proc_step_duration', perfectData)).toBe(100)
    })

    it('no passed steps = 0', () => {
      const data = {
        ...perfectData,
        steps: perfectData.steps.map((s) => ({
          ...s,
          status: 'failed' as const,
        })),
      }
      expect(calculateIndexScore('proc_step_duration', data)).toBe(0)
    })

    it('1950s avg (midpoint) = 50', () => {
      const data = {
        ...perfectData,
        steps: perfectData.steps.map((s) => ({
          ...s,
          status: 'passed' as const,
          durationSeconds: 1950,
        })),
      }
      expect(calculateIndexScore('proc_step_duration', data)).toBeCloseTo(50, 0)
    })

    it('3600s+ avg = 0', () => {
      const data = {
        ...perfectData,
        steps: perfectData.steps.map((s) => ({
          ...s,
          status: 'passed' as const,
          durationSeconds: 4000,
        })),
      }
      expect(calculateIndexScore('proc_step_duration', data)).toBe(0)
    })
  })

  describe('proc_rule_fail', () => {
    it('0 failures = 100', () => {
      expect(calculateIndexScore('proc_rule_fail', perfectData)).toBe(100)
    })

    it('5 failures = 50', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, ruleFailCount: 5 },
      }
      expect(calculateIndexScore('proc_rule_fail', data)).toBeCloseTo(50, 0)
    })

    it('10+ failures = 0', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, ruleFailCount: 15 },
      }
      expect(calculateIndexScore('proc_rule_fail', data)).toBe(0)
    })
  })

  describe('proc_error_total', () => {
    it('0 errors = 100', () => {
      expect(calculateIndexScore('proc_error_total', perfectData)).toBe(100)
    })

    it('10 errors = 50', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, errorCount: 10 },
      }
      expect(calculateIndexScore('proc_error_total', data)).toBeCloseTo(50, 0)
    })

    it('20+ errors = 0', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, errorCount: 25 },
      }
      expect(calculateIndexScore('proc_error_total', data)).toBe(0)
    })
  })

  describe('proc_hint_count', () => {
    it('0 hints = 100', () => {
      expect(calculateIndexScore('proc_hint_count', perfectData)).toBe(100)
    })

    it('15+ hints = 0', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, hintCount: 20 },
      }
      expect(calculateIndexScore('proc_hint_count', data)).toBe(0)
    })
  })

  describe('scheme_vehicle_pass', () => {
    it('100% pass rate = 100', () => {
      expect(calculateIndexScore('scheme_vehicle_pass', perfectData)).toBe(100)
    })

    it('50% pass rate = 50', () => {
      const data = {
        ...perfectData,
        ruleChecks: { ...perfectData.ruleChecks, vehiclePassRate: 0.5 },
      }
      expect(calculateIndexScore('scheme_vehicle_pass', data)).toBeCloseTo(
        50,
        0,
      )
    })

    it('0% pass rate = 0', () => {
      const data = {
        ...perfectData,
        ruleChecks: { ...perfectData.ruleChecks, vehiclePassRate: 0 },
      }
      expect(calculateIndexScore('scheme_vehicle_pass', data)).toBe(0)
    })
  })

  describe('scheme_route_pass', () => {
    it('success route = 100', () => {
      expect(calculateIndexScore('scheme_route_pass', perfectData)).toBe(100)
    })

    it('failed route = 0', () => {
      const data = {
        ...perfectData,
        transportResult: {
          ...perfectData.transportResult,
          success: false,
        },
      }
      expect(calculateIndexScore('scheme_route_pass', data)).toBe(0)
    })
  })

  describe('scheme_loading_score', () => {
    it('directly uses loading score', () => {
      expect(calculateIndexScore('scheme_loading_score', perfectData)).toBe(100)
    })

    it('clamps to 0-100', () => {
      const data = { ...perfectData, loadingScore: 150 }
      expect(calculateIndexScore('scheme_loading_score', data)).toBe(100)
    })
  })

  describe('safe_obstacle_pass', () => {
    it('reached destination = 100', () => {
      expect(calculateIndexScore('safe_obstacle_pass', perfectData)).toBe(100)
    })

    it('did not reach = 0', () => {
      const data = {
        ...perfectData,
        transportResult: {
          ...perfectData.transportResult,
          reachedDestination: false,
        },
      }
      expect(calculateIndexScore('safe_obstacle_pass', data)).toBe(0)
    })
  })

  describe('safe_transport_result', () => {
    it('success = 100', () => {
      expect(calculateIndexScore('safe_transport_result', perfectData)).toBe(
        100,
      )
    })

    it('failure = 0', () => {
      const data = {
        ...perfectData,
        transportResult: {
          ...perfectData.transportResult,
          reachedDestination: false,
        },
      }
      expect(calculateIndexScore('safe_transport_result', data)).toBe(0)
    })
  })

  describe('learn_total_time', () => {
    it('1200s (below 1800s threshold) = 100', () => {
      const score = calculateIndexScore('learn_total_time', perfectData)
      expect(score).toBe(100)
    })

    it('4500s (midpoint) = 50', () => {
      const data = { ...perfectData, totalDurationSeconds: 4500 }
      const score = calculateIndexScore('learn_total_time', data)
      expect(score).toBeCloseTo(50, 0)
    })

    it('7000s (near max) = low score', () => {
      const data = { ...perfectData, totalDurationSeconds: 7000 }
      const score = calculateIndexScore('learn_total_time', data)
      expect(score).toBeLessThan(10)
    })

    it('7200s+ = 0', () => {
      const data = { ...perfectData, totalDurationSeconds: 8000 }
      expect(calculateIndexScore('learn_total_time', data)).toBe(0)
    })
  })

  describe('learn_retry_count', () => {
    it('0 retries = 100', () => {
      expect(calculateIndexScore('learn_retry_count', perfectData)).toBe(100)
    })

    it('10+ retries = 0', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, retryCount: 15 },
      }
      expect(calculateIndexScore('learn_retry_count', data)).toBe(0)
    })
  })

  describe('learn_modification_count', () => {
    it('0 modifications = 100', () => {
      expect(calculateIndexScore('learn_modification_count', perfectData)).toBe(
        100,
      )
    })

    it('15+ modifications = 0', () => {
      const data = {
        ...perfectData,
        operationLogs: { ...perfectData.operationLogs, undoCount: 20 },
      }
      expect(calculateIndexScore('learn_modification_count', data)).toBe(0)
    })
  })

  describe('SCORE_RULES_VERSION', () => {
    it('has correct version format', () => {
      expect(SCORE_RULES_VERSION).toMatch(/^score-v\d+\.\d+$/)
    })
  })

  describe('poor data produces lower scores', () => {
    it('all indexes score lower with poor data', () => {
      const rules = getAllScoreRules()
      for (const rule of rules) {
        const perfect = calculateIndexScore(rule.indexId, perfectData)!
        const poor = calculateIndexScore(rule.indexId, poorData)!
        expect(poor).toBeLessThanOrEqual(perfect)
      }
    })
  })
})
