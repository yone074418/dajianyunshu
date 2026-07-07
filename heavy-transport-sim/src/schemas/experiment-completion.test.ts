import { describe, it, expect } from 'vitest'
import {
  experimentAttemptSchema,
  experimentSubmissionInputSchema,
  createNewAttemptInputSchema,
  validateExperimentAttempt,
  validateExperimentSubmissionInput,
} from './experiment-completion'

describe('Experiment Completion Schemas', () => {
  describe('experimentAttemptSchema', () => {
    it('should validate a valid draft attempt', () => {
      const attempt = {
        id: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        status: 'draft',
        startedAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        retrySequence: 0,
        isReadonly: false,
        isSubmitted: false,
        version: 0,
      }

      const result = experimentAttemptSchema.parse(attempt)
      expect(result.status).toBe('draft')
      expect(result.isReadonly).toBe(false)
      expect(result.isSubmitted).toBe(false)
    })

    it('should validate a submitted attempt', () => {
      const attempt = {
        id: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const result = experimentAttemptSchema.parse(attempt)
      expect(result.status).toBe('submitted')
      expect(result.isReadonly).toBe(true)
      expect(result.isSubmitted).toBe(true)
    })

    it('should reject submitted attempt with isSubmitted = false', () => {
      const attempt = {
        id: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        status: 'submitted',
        startedAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: false,
        version: 1,
      }

      expect(() => experimentAttemptSchema.parse(attempt)).toThrow()
    })

    it('should reject locked attempt with isReadonly = false', () => {
      const attempt = {
        id: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        status: 'locked',
        startedAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        retrySequence: 0,
        isReadonly: false,
        isSubmitted: true,
        version: 1,
      }

      expect(() => experimentAttemptSchema.parse(attempt)).toThrow()
    })
  })

  describe('experimentSubmissionInputSchema', () => {
    it('should validate a valid submission input', () => {
      const input = {
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        transportResult: {
          id: 'tr-1',
          status: 'success',
          routeId: 'route-1',
          reachedDestination: true,
          finishedAt: '2024-01-01T00:00:00.000Z',
        },
        completedStageIds: ['stage_1', 'stage_2'],
        operationLogCount: 0,
        submittedBy: 'student-1',
        clientSubmissionId: 'submit-1',
        expectedVersion: 0,
      }

      const result = experimentSubmissionInputSchema.parse(input)
      expect(result.attemptId).toBe('attempt-1')
    })

    it('should reject success result without reachedDestination', () => {
      const input = {
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        transportResult: {
          id: 'tr-1',
          status: 'success',
          routeId: 'route-1',
          reachedDestination: false,
          finishedAt: '2024-01-01T00:00:00.000Z',
        },
        completedStageIds: ['stage_1'],
        operationLogCount: 0,
        submittedBy: 'student-1',
        clientSubmissionId: 'submit-1',
        expectedVersion: 0,
      }

      expect(() => experimentSubmissionInputSchema.parse(input)).toThrow()
    })

    it('should reject failed result with reachedDestination', () => {
      const input = {
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        transportResult: {
          id: 'tr-1',
          status: 'failed',
          routeId: 'route-1',
          reachedDestination: true,
          finishedAt: '2024-01-01T00:00:00.000Z',
        },
        completedStageIds: ['stage_1'],
        operationLogCount: 0,
        submittedBy: 'student-1',
        clientSubmissionId: 'submit-1',
        expectedVersion: 0,
      }

      expect(() => experimentSubmissionInputSchema.parse(input)).toThrow()
    })
  })

  describe('createNewAttemptInputSchema', () => {
    it('should validate a valid new attempt input', () => {
      const input = {
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: 'attempt-1',
        parentRetrySequence: 0,
      }

      const result = createNewAttemptInputSchema.parse(input)
      expect(result.userId).toBe('student-1')
      expect(result.parentRetrySequence).toBe(0)
    })

    it('should reject empty userId', () => {
      const input = {
        userId: '',
        caseId: 'case-1',
        parentAttemptId: 'attempt-1',
        parentRetrySequence: 0,
      }

      expect(() => createNewAttemptInputSchema.parse(input)).toThrow()
    })
  })

  describe('validateExperimentAttempt', () => {
    it('should return parsed data for valid input', () => {
      const attempt = {
        id: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        status: 'in_progress',
        startedAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        retrySequence: 0,
        isReadonly: false,
        isSubmitted: false,
        version: 0,
      }

      const result = validateExperimentAttempt(attempt)
      expect(result.id).toBe('attempt-1')
    })
  })

  describe('validateExperimentSubmissionInput', () => {
    it('should return parsed data for valid input', () => {
      const input = {
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        transportResult: {
          id: 'tr-1',
          status: 'success',
          routeId: 'route-1',
          reachedDestination: true,
          finishedAt: '2024-01-01T00:00:00.000Z',
        },
        completedStageIds: ['stage_1'],
        operationLogCount: 0,
        submittedBy: 'student-1',
        clientSubmissionId: 'submit-1',
        expectedVersion: 0,
      }

      const result = validateExperimentSubmissionInput(input)
      expect(result.attemptId).toBe('attempt-1')
    })
  })
})
