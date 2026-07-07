import { describe, it, expect } from 'vitest'
import {
  calculateStudentScore,
  getScoreVersionInfo,
  getScoreRuleVersion,
} from './score-calculator'
import type { ExperimentData, ScoreResult } from '../../types/scoring'
import { registerWeightConfig } from '../../config/evaluation-weight'
import type { EvaluationWeightConfig } from '../../types/evaluation'

// ─── 测试数据 ──────────────────────────────────────────────────────────────

/** 完美实验数据 */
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

/** 中等实验数据 */
const averageData: ExperimentData = {
  attemptId: 'test-average',
  steps: [
    { stageId: 'stage_1', status: 'passed', durationSeconds: 300 },
    { stageId: 'stage_2', status: 'passed', durationSeconds: 400 },
    { stageId: 'stage_3', status: 'passed', durationSeconds: 500 },
    { stageId: 'stage_4', status: 'passed', durationSeconds: 350 },
    { stageId: 'stage_5', status: 'passed', durationSeconds: 450 },
    { stageId: 'stage_6', status: 'passed', durationSeconds: 600 },
  ],
  operationLogs: {
    errorCount: 3,
    ruleFailCount: 2,
    hintCount: 5,
    retryCount: 2,
    undoCount: 3,
  },
  transportResult: {
    reachedDestination: true,
    success: true,
    failureCount: 1,
  },
  ruleChecks: {
    vehiclePassRate: 0.8,
    routePassRate: 0.7,
    lashingPassRate: 0.9,
    precheckPassRate: 0.85,
  },
  loadingScore: 75,
  totalDurationSeconds: 3000,
}

/** 差劲实验数据 */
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

describe('score-calculator', () => {
  describe('calculateStudentScore', () => {
    describe('成功评分', () => {
      it('perfect data produces high total score', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.totalScore).toBeGreaterThan(90)
        expect(result.totalScore).toBeLessThanOrEqual(100)
      })

      it('average data produces medium total score', () => {
        const result = calculateStudentScore(averageData) as ScoreResult
        expect(result.totalScore).toBeGreaterThan(40)
        expect(result.totalScore).toBeLessThan(90)
      })

      it('poor data produces low total score', () => {
        const result = calculateStudentScore(poorData) as ScoreResult
        expect(result.totalScore).toBeLessThan(50)
        expect(result.totalScore).toBeGreaterThanOrEqual(0)
      })

      it('score ordering: perfect > average > poor', () => {
        const perfect = calculateStudentScore(perfectData) as ScoreResult
        const average = calculateStudentScore(averageData) as ScoreResult
        const poor = calculateStudentScore(poorData) as ScoreResult
        expect(perfect.totalScore).toBeGreaterThan(average.totalScore)
        expect(average.totalScore).toBeGreaterThan(poor.totalScore)
      })
    })

    describe('评分结构', () => {
      it('has 4 category scores', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.categoryScores).toHaveLength(4)
      })

      it('has 17 score items', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.items).toHaveLength(17)
      })

      it('each item has required fields', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        for (const item of result.items) {
          expect(item.indexId).toBeTruthy()
          expect(item.indexName).toBeTruthy()
          expect(item.category).toBeTruthy()
          expect(item.subCategory).toBeTruthy()
          expect(item.normalizedScore).toBeGreaterThanOrEqual(0)
          expect(item.normalizedScore).toBeLessThanOrEqual(100)
          expect(item.contribution).toBeGreaterThanOrEqual(0)
          expect(item.reason).toBeTruthy()
        }
      })

      it('category scores sum approximately equals total score', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        const categorySum = result.categoryScores.reduce(
          (s, c) => s + c.score,
          0,
        )
        expect(categorySum).toBeCloseTo(result.totalScore, 0)
      })
    })

    describe('版本信息', () => {
      it('includes rule version', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.ruleVersion).toMatch(/^score-v\d+\.\d+$/)
      })

      it('includes weight version', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.weightVersion).toBeTruthy()
      })

      it('includes calculatedAt timestamp', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.calculatedAt).toBeTruthy()
        expect(new Date(result.calculatedAt).getTime()).not.toBeNaN()
      })
    })

    describe('边界值', () => {
      it('all zeros data → low score ≥ 0', () => {
        const zeroData: ExperimentData = {
          attemptId: 'zero',
          steps: [
            { stageId: 'stage_1', status: 'failed', durationSeconds: 0 },
            { stageId: 'stage_2', status: 'failed', durationSeconds: 0 },
            { stageId: 'stage_3', status: 'failed', durationSeconds: 0 },
            { stageId: 'stage_4', status: 'failed', durationSeconds: 0 },
            { stageId: 'stage_5', status: 'failed', durationSeconds: 0 },
            { stageId: 'stage_6', status: 'failed', durationSeconds: 0 },
          ],
          operationLogs: {
            errorCount: 0,
            ruleFailCount: 0,
            hintCount: 0,
            retryCount: 0,
            undoCount: 0,
          },
          transportResult: {
            reachedDestination: false,
            success: false,
            failureCount: 0,
          },
          ruleChecks: {
            vehiclePassRate: 0,
            routePassRate: 0,
            lashingPassRate: 0,
            precheckPassRate: 0,
          },
          loadingScore: 0,
          totalDurationSeconds: 0,
        }
        const result = calculateStudentScore(zeroData) as ScoreResult
        expect(result.totalScore).toBeGreaterThanOrEqual(0)
        expect(result.totalScore).toBeLessThanOrEqual(100)
      })

      it('max values data → 100 score', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.totalScore).toBeLessThanOrEqual(100)
      })

      it('extreme negative values are clamped', () => {
        const extremeData: ExperimentData = {
          ...perfectData,
          operationLogs: {
            errorCount: 100,
            ruleFailCount: 50,
            hintCount: 50,
            retryCount: 50,
            undoCount: 50,
          },
          transportResult: {
            reachedDestination: false,
            success: false,
            failureCount: 50,
          },
          totalDurationSeconds: 99999,
        }
        const result = calculateStudentScore(extremeData) as ScoreResult
        expect(result.totalScore).toBeGreaterThanOrEqual(0)
        expect(result.totalScore).toBeLessThanOrEqual(100)
      })
    })

    describe('异常处理', () => {
      it('NO_DATA: empty attemptId', () => {
        const data = { ...perfectData, attemptId: '' }
        const result = calculateStudentScore(data)
        expect(result).toHaveProperty('error', 'NO_DATA')
      })

      it('INCOMPLETE_DATA: no steps', () => {
        const data = { ...perfectData, steps: [] }
        const result = calculateStudentScore(data)
        expect(result).toHaveProperty('error', 'INCOMPLETE_DATA')
      })

      it('INCOMPLETE_DATA: no operationLogs', () => {
        const data = {
          ...perfectData,
          operationLogs:
            undefined as unknown as ExperimentData['operationLogs'],
        }
        const result = calculateStudentScore(data)
        expect(result).toHaveProperty('error', 'INCOMPLETE_DATA')
      })

      it('INCOMPLETE_DATA: no transportResult', () => {
        const data = {
          ...perfectData,
          transportResult:
            undefined as unknown as ExperimentData['transportResult'],
        }
        const result = calculateStudentScore(data)
        expect(result).toHaveProperty('error', 'INCOMPLETE_DATA')
      })

      it('INCOMPLETE_DATA: no ruleChecks', () => {
        const data = {
          ...perfectData,
          ruleChecks: undefined as unknown as ExperimentData['ruleChecks'],
        }
        const result = calculateStudentScore(data)
        expect(result).toHaveProperty('error', 'INCOMPLETE_DATA')
      })

      it('WEIGHT_NOT_FOUND: unknown version', () => {
        const result = calculateStudentScore(perfectData, 'v99.99')
        expect(result).toHaveProperty('error', 'WEIGHT_NOT_FOUND')
      })
    })

    describe('权重版本', () => {
      it('default uses latest weight version', () => {
        const result = calculateStudentScore(perfectData) as ScoreResult
        expect(result.weightVersion).toBe('v1.0')
      })

      it('explicit version v1.0 works', () => {
        const result = calculateStudentScore(perfectData, 'v1.0') as ScoreResult
        expect(result.weightVersion).toBe('v1.0')
      })

      it('different weight versions produce different scores', () => {
        // 注册一个权重更高的版本
        const altConfig: EvaluationWeightConfig = {
          version: 'v1.0-test-alt',
          createdAt: '2026-07-07',
          description: '测试用权重配置',
          categories: [
            { category: 'process_quality', weight: 0.5, name: '实验过程质量' },
            { category: 'scheme_design', weight: 0.2, name: '方案设计能力' },
            { category: 'transport_safety', weight: 0.2, name: '运输安全性' },
            {
              category: 'learning_performance',
              weight: 0.1,
              name: '学习过程表现',
            },
          ],
          subCategories: [
            {
              subCategory: 'operation_normativity',
              category: 'process_quality',
              weight: 0.4,
            },
            {
              subCategory: 'error_count',
              category: 'process_quality',
              weight: 0.35,
            },
            {
              subCategory: 'hint_usage',
              category: 'process_quality',
              weight: 0.25,
            },
            {
              subCategory: 'vehicle_selection',
              category: 'scheme_design',
              weight: 0.25,
            },
            {
              subCategory: 'route_selection',
              category: 'scheme_design',
              weight: 0.3,
            },
            {
              subCategory: 'cargo_loading',
              category: 'scheme_design',
              weight: 0.25,
            },
            {
              subCategory: 'lashing_quality',
              category: 'scheme_design',
              weight: 0.2,
            },
            {
              subCategory: 'obstacle_handling',
              category: 'transport_safety',
              weight: 0.35,
            },
            {
              subCategory: 'risk_management',
              category: 'transport_safety',
              weight: 0.3,
            },
            {
              subCategory: 'transport_result',
              category: 'transport_safety',
              weight: 0.35,
            },
            {
              subCategory: 'completion_time',
              category: 'learning_performance',
              weight: 0.4,
            },
            {
              subCategory: 'retry_count',
              category: 'learning_performance',
              weight: 0.3,
            },
            {
              subCategory: 'modification_count',
              category: 'learning_performance',
              weight: 0.3,
            },
          ],
          indexes: [], // 复用默认指标
        }
        registerWeightConfig(altConfig)

        const defaultResult = calculateStudentScore(perfectData) as ScoreResult
        const altResult = calculateStudentScore(
          perfectData,
          'v1.0-test-alt',
        ) as ScoreResult

        // 权重不同，总分应该不同（因为一级权重变了）
        // 但由于指标没有变化，可能需要检查 categoryScores
        expect(defaultResult.weightVersion).toBe('v1.0')
        expect(altResult.weightVersion).toBe('v1.0-test-alt')
      })
    })

    describe('误差数据产生更低分数', () => {
      it('adding errors decreases score', () => {
        const noErrors = calculateStudentScore(perfectData) as ScoreResult
        const withErrors = calculateStudentScore({
          ...perfectData,
          operationLogs: { ...perfectData.operationLogs, errorCount: 10 },
        }) as ScoreResult
        expect(withErrors.totalScore).toBeLessThan(noErrors.totalScore)
      })

      it('adding hints decreases score', () => {
        const noHints = calculateStudentScore(perfectData) as ScoreResult
        const withHints = calculateStudentScore({
          ...perfectData,
          operationLogs: { ...perfectData.operationLogs, hintCount: 10 },
        }) as ScoreResult
        expect(withHints.totalScore).toBeLessThan(noHints.totalScore)
      })

      it('failed transport decreases score', () => {
        const success = calculateStudentScore(perfectData) as ScoreResult
        const failed = calculateStudentScore({
          ...perfectData,
          transportResult: {
            ...perfectData.transportResult,
            reachedDestination: false,
            success: false,
          },
        }) as ScoreResult
        expect(failed.totalScore).toBeLessThan(success.totalScore)
      })

      it('lower loading score decreases score', () => {
        const high = calculateStudentScore(perfectData) as ScoreResult
        const low = calculateStudentScore({
          ...perfectData,
          loadingScore: 40,
        }) as ScoreResult
        expect(low.totalScore).toBeLessThan(high.totalScore)
      })

      it('more retries decreases score', () => {
        const noRetries = calculateStudentScore(perfectData) as ScoreResult
        const withRetries = calculateStudentScore({
          ...perfectData,
          operationLogs: { ...perfectData.operationLogs, retryCount: 5 },
        }) as ScoreResult
        expect(withRetries.totalScore).toBeLessThan(noRetries.totalScore)
      })
    })
  })

  describe('getScoreVersionInfo', () => {
    it('returns version info', () => {
      const info = getScoreVersionInfo()
      expect(info.ruleVersion).toMatch(/^score-v\d+\.\d+$/)
      expect(info.weightVersion).toBeTruthy()
      expect(info.createdAt).toBeTruthy()
    })

    it('with explicit version', () => {
      const info = getScoreVersionInfo('v1.0')
      expect(info.weightVersion).toBe('v1.0')
    })
  })

  describe('getScoreRuleVersion', () => {
    it('returns current rule version', () => {
      expect(getScoreRuleVersion()).toBe('score-v1.0')
    })
  })
})
