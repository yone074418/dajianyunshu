import { describe, it, expect, beforeEach } from 'vitest'
import {
  getScoreGrade,
  getGradeColor,
  generateSuggestions,
  validateResultAccess,
  getExperimentResult,
  type ScoreGrade,
} from './resultService'
import type { ScoreResult } from '../../types/scoring'

// ─── 测试数据 ──────────────────────────────────────────────────────────────

const mockScoreResult: ScoreResult = {
  totalScore: 92,
  categoryScores: [
    {
      category: 'process_quality',
      categoryName: '实验过程质量',
      weight: 0.3,
      score: 28,
      items: [
        {
          indexId: 'proc_op_count',
          indexName: '操作步骤完成数',
          category: 'process_quality',
          subCategory: 'operation_normativity',
          rawScore: 100,
          normalizedScore: 100,
          indexWeight: 0.5,
          subCategoryWeight: 0.4,
          categoryWeight: 0.3,
          contribution: 6,
          reason: '六阶段操作步骤的完成数量',
        },
      ],
    },
    {
      category: 'scheme_design',
      categoryName: '方案设计能力',
      weight: 0.3,
      score: 27,
      items: [],
    },
    {
      category: 'transport_safety',
      categoryName: '运输安全性',
      weight: 0.25,
      score: 22,
      items: [],
    },
    {
      category: 'learning_performance',
      categoryName: '学习过程表现',
      weight: 0.15,
      score: 15,
      items: [],
    },
  ],
  items: [
    {
      indexId: 'proc_op_count',
      indexName: '操作步骤完成数',
      category: 'process_quality',
      subCategory: 'operation_normativity',
      rawScore: 100,
      normalizedScore: 100,
      indexWeight: 0.5,
      subCategoryWeight: 0.4,
      categoryWeight: 0.3,
      contribution: 6,
      reason: '六阶段操作步骤的完成数量',
    },
  ],
  ruleVersion: 'score-v1.0',
  weightVersion: 'v1.0',
  calculatedAt: '2026-07-07T10:00:00Z',
}

const poorScoreResult: ScoreResult = {
  ...mockScoreResult,
  totalScore: 35,
  categoryScores: mockScoreResult.categoryScores.map((c) => ({
    ...c,
    score: c.score * 0.4,
  })),
}

// ─── 测试 ──────────────────────────────────────────────────────────────────

describe('resultService', () => {
  describe('getScoreGrade', () => {
    it('90+ = 优秀', () => {
      expect(getScoreGrade(90)).toBe('优秀')
      expect(getScoreGrade(95)).toBe('优秀')
      expect(getScoreGrade(100)).toBe('优秀')
    })

    it('80-89 = 良好', () => {
      expect(getScoreGrade(80)).toBe('良好')
      expect(getScoreGrade(85)).toBe('良好')
    })

    it('70-79 = 中等', () => {
      expect(getScoreGrade(70)).toBe('中等')
      expect(getScoreGrade(75)).toBe('中等')
    })

    it('60-69 = 及格', () => {
      expect(getScoreGrade(60)).toBe('及格')
      expect(getScoreGrade(65)).toBe('及格')
    })

    it('below 60 = 不及格', () => {
      expect(getScoreGrade(59)).toBe('不及格')
      expect(getScoreGrade(0)).toBe('不及格')
    })
  })

  describe('getGradeColor', () => {
    it('returns color for each grade', () => {
      const grades: ScoreGrade[] = ['优秀', '良好', '中等', '及格', '不及格']
      for (const grade of grades) {
        const color = getGradeColor(grade)
        expect(color).toBeTruthy()
        expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/)
      }
    })

    it('优秀 is green', () => {
      expect(getGradeColor('优秀')).toBe('#4CAF50')
    })

    it('不及格 is red', () => {
      expect(getGradeColor('不及格')).toBe('#F44336')
    })
  })

  describe('generateSuggestions', () => {
    it('returns suggestions for low scores', () => {
      const suggestions = generateSuggestions(poorScoreResult)
      expect(suggestions.length).toBeGreaterThan(0)
    })

    it('returns at most 5 suggestions', () => {
      const suggestions = generateSuggestions(poorScoreResult)
      expect(suggestions.length).toBeLessThanOrEqual(5)
    })

    it('returns positive message for high scores', () => {
      const suggestions = generateSuggestions(mockScoreResult)
      expect(suggestions.some((s) => s.includes('良好'))).toBe(true)
    })

    it('includes low-scoring items', () => {
      const lowItemResult: ScoreResult = {
        ...mockScoreResult,
        items: [
          {
            indexId: 'test',
            indexName: '测试指标',
            category: 'process_quality',
            subCategory: 'error_count',
            rawScore: 30,
            normalizedScore: 30,
            indexWeight: 1,
            subCategoryWeight: 0.35,
            categoryWeight: 0.3,
            contribution: 3,
            reason: '测试原因',
          },
        ],
      }
      const suggestions = generateSuggestions(lowItemResult)
      expect(suggestions.some((s) => s.includes('测试指标'))).toBe(true)
    })
  })

  describe('validateResultAccess', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    it('returns error for non-existent attempt', () => {
      const result = validateResultAccess('non-existent', 'user-1')
      expect(result.allowed).toBe(false)
      expect(result.error).toBe('实验尝试不存在')
    })

    it('returns error for wrong user', () => {
      localStorage.setItem(
        'experiment_attempt_test-1',
        JSON.stringify({ id: 'test-1', userId: 'user-1' }),
      )
      const result = validateResultAccess('test-1', 'user-2')
      expect(result.allowed).toBe(false)
      expect(result.error).toBe('无权查看此实验结果')
    })

    it('allows access for correct user', () => {
      localStorage.setItem(
        'experiment_attempt_test-1',
        JSON.stringify({ id: 'test-1', userId: 'user-1' }),
      )
      const result = validateResultAccess('test-1', 'user-1')
      expect(result.allowed).toBe(true)
    })
  })

  describe('getExperimentResult', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    it('returns error for non-existent attempt', () => {
      const result = getExperimentResult('non-existent', 'user-1')
      expect(result).toHaveProperty('error')
    })

    it('returns result for valid attempt', () => {
      localStorage.setItem(
        'experiment_attempt_test-1',
        JSON.stringify({
          id: 'test-1',
          userId: 'user-1',
          status: 'submitted',
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          caseId: 'case-1',
          retrySequence: 0,
          isReadonly: true,
          isSubmitted: true,
          version: 1,
        }),
      )
      localStorage.setItem(
        'attempt_steps_test-1',
        JSON.stringify([
          { stageId: 'stage_1', status: 'passed', durationSeconds: 300 },
          { stageId: 'stage_2', status: 'passed', durationSeconds: 400 },
        ]),
      )

      const result = getExperimentResult('test-1', 'user-1')
      expect(result).not.toHaveProperty('error')
      expect(result).toHaveProperty('attempt')
      expect(result).toHaveProperty('performance')
      expect(result).toHaveProperty('transportSummary')
    })

    it('includes performance summary', () => {
      localStorage.setItem(
        'experiment_attempt_test-1',
        JSON.stringify({
          id: 'test-1',
          userId: 'user-1',
          status: 'submitted',
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          caseId: 'case-1',
          retrySequence: 0,
          isReadonly: true,
          isSubmitted: true,
          version: 1,
        }),
      )

      const result = getExperimentResult('test-1', 'user-1') as {
        performance: { completedStages: number; totalStages: number }
      }
      expect(result.performance).toBeDefined()
      expect(result.performance.totalStages).toBe(6)
    })
  })
})
