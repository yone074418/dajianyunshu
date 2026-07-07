import { describe, it, expect, beforeEach } from 'vitest'
import {
  getTeacherAnalysisData,
  validateTeacherAccess,
} from './teacherAnalysisService'

describe('teacherAnalysisService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('validateTeacherAccess', () => {
    it('allows teacher role', () => {
      const result = validateTeacherAccess('teacher')
      expect(result.allowed).toBe(true)
    })

    it('allows admin role', () => {
      const result = validateTeacherAccess('admin')
      expect(result.allowed).toBe(true)
    })

    it('denies student role', () => {
      const result = validateTeacherAccess('student')
      expect(result.allowed).toBe(false)
      expect(result.error).toBe('无权访问教师分析页面')
    })
  })

  describe('getTeacherAnalysisData', () => {
    it('returns empty data when no attempts exist', () => {
      const data = getTeacherAnalysisData()
      expect(data.overview.totalStudents).toBe(0)
      expect(data.students).toHaveLength(0)
      expect(data.scoreDistribution.every((d) => d.count === 0)).toBe(true)
    })

    it('aggregates student attempts correctly', () => {
      localStorage.setItem(
        'experiment_attempt_a1',
        JSON.stringify({
          id: 'a1',
          userId: 'student-1',
          caseId: 'case-1',
          status: 'submitted',
          isSubmitted: true,
          isReadonly: true,
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          retrySequence: 0,
          version: 1,
        }),
      )
      localStorage.setItem(
        'experiment_attempt_a2',
        JSON.stringify({
          id: 'a2',
          userId: 'student-2',
          caseId: 'case-1',
          status: 'submitted',
          isSubmitted: true,
          isReadonly: true,
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:30:00Z',
          retrySequence: 0,
          version: 1,
        }),
      )

      const data = getTeacherAnalysisData()
      expect(data.overview.totalStudents).toBe(2)
      expect(data.students).toHaveLength(2)
    })

    it('counts success and failure correctly', () => {
      localStorage.setItem(
        'experiment_attempt_a1',
        JSON.stringify({
          id: 'a1',
          userId: 'student-1',
          caseId: 'case-1',
          status: 'submitted',
          isSubmitted: true,
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          retrySequence: 0,
          version: 1,
        }),
      )
      localStorage.setItem(
        'transport_result_a1',
        JSON.stringify({ status: 'success', reachedDestination: true }),
      )
      localStorage.setItem(
        'experiment_attempt_a2',
        JSON.stringify({
          id: 'a2',
          userId: 'student-2',
          caseId: 'case-1',
          status: 'submitted',
          isSubmitted: true,
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          retrySequence: 0,
          version: 1,
        }),
      )
      localStorage.setItem(
        'transport_result_a2',
        JSON.stringify({ status: 'failed', reachedDestination: false }),
      )

      const data = getTeacherAnalysisData()
      expect(data.overview.successCount).toBe(1)
      expect(data.overview.failureCount).toBe(1)
    })

    it('returns correct category averages', () => {
      localStorage.setItem(
        'experiment_attempt_a1',
        JSON.stringify({
          id: 'a1',
          userId: 'student-1',
          caseId: 'case-1',
          status: 'submitted',
          isSubmitted: true,
          startedAt: '2026-07-07T09:00:00Z',
          updatedAt: '2026-07-07T10:00:00Z',
          retrySequence: 0,
          version: 1,
        }),
      )
      localStorage.setItem(
        'attempt_steps_a1',
        JSON.stringify([
          { stageId: 'stage_1', status: 'passed', durationSeconds: 300 },
          { stageId: 'stage_2', status: 'passed', durationSeconds: 400 },
          { stageId: 'stage_3', status: 'passed', durationSeconds: 500 },
          { stageId: 'stage_4', status: 'passed', durationSeconds: 350 },
          { stageId: 'stage_5', status: 'passed', durationSeconds: 450 },
          { stageId: 'stage_6', status: 'passed', durationSeconds: 600 },
        ]),
      )
      localStorage.setItem(
        'transport_result_a1',
        JSON.stringify({ status: 'success', reachedDestination: true }),
      )

      const data = getTeacherAnalysisData()
      expect(data.categoryAverages).toHaveLength(4)
      expect(data.categoryAverages[0].categoryName).toBe('实验过程质量')
    })

    it('returns error analysis with zero counts when no logs', () => {
      const data = getTeacherAnalysisData()
      expect(data.errorAnalysis).toHaveLength(6)
      expect(data.errorAnalysis.every((e) => e.errorCount === 0)).toBe(true)
    })

    it('returns score distribution with all zeros when no scores', () => {
      const data = getTeacherAnalysisData()
      expect(data.scoreDistribution).toHaveLength(5)
      expect(data.scoreDistribution[0].range).toBe('90-100')
      expect(data.scoreDistribution[0].count).toBe(0)
    })
  })
})
