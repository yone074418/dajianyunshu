import { describe, it, expect } from 'vitest'
import {
  experimentReplaySnapshotSchema,
  experimentCompletionOperationLogSchema,
  validateExperimentReplaySnapshot,
  validateExperimentCompletionOperationLog,
} from './experiment-replay'

describe('Experiment Replay Schemas', () => {
  describe('experimentReplaySnapshotSchema', () => {
    it('should validate a valid replay snapshot', () => {
      const snapshot = {
        id: 'snapshot-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        outcome: 'success',
        isReadonly: true,
        events: [
          {
            id: 'event-1',
            attemptId: 'attempt-1',
            eventType: 'attempt_started',
            stageId: 'stage_1_task_intro',
            title: '实验开始',
            summary: '学生开始实验',
            result: 'info',
            occurredAt: '2024-01-01T00:00:00.000Z',
          },
          {
            id: 'event-2',
            attemptId: 'attempt-1',
            eventType: 'attempt_submitted',
            stageId: 'stage_6_transport',
            title: '实验提交',
            summary: '实验已提交',
            result: 'success',
            occurredAt: '2024-01-01T01:00:00.000Z',
          },
        ],
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        createdAt: '2024-01-01T02:00:00.000Z',
      }

      const result = experimentReplaySnapshotSchema.parse(snapshot)
      expect(result.isReadonly).toBe(true)
      expect(result.events).toHaveLength(2)
    })

    it('should reject snapshot with isReadonly = false', () => {
      const snapshot = {
        id: 'snapshot-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        outcome: 'success',
        isReadonly: false,
        events: [],
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        createdAt: '2024-01-01T02:00:00.000Z',
      }

      expect(() => experimentReplaySnapshotSchema.parse(snapshot)).toThrow()
    })

    it('should reject events not sorted by occurredAt', () => {
      const snapshot = {
        id: 'snapshot-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        outcome: 'success',
        isReadonly: true,
        events: [
          {
            id: 'event-1',
            attemptId: 'attempt-1',
            eventType: 'attempt_submitted',
            stageId: 'stage_6_transport',
            title: '实验提交',
            summary: '实验已提交',
            result: 'success',
            occurredAt: '2024-01-01T01:00:00.000Z',
          },
          {
            id: 'event-2',
            attemptId: 'attempt-1',
            eventType: 'attempt_started',
            stageId: 'stage_1_task_intro',
            title: '实验开始',
            summary: '学生开始实验',
            result: 'info',
            occurredAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        createdAt: '2024-01-01T02:00:00.000Z',
      }

      expect(() => experimentReplaySnapshotSchema.parse(snapshot)).toThrow()
    })

    it('should reject events with different attemptId', () => {
      const snapshot = {
        id: 'snapshot-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        outcome: 'success',
        isReadonly: true,
        events: [
          {
            id: 'event-1',
            attemptId: 'attempt-2',
            eventType: 'attempt_started',
            stageId: 'stage_1_task_intro',
            title: '实验开始',
            summary: '学生开始实验',
            result: 'info',
            occurredAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        createdAt: '2024-01-01T02:00:00.000Z',
      }

      expect(() => experimentReplaySnapshotSchema.parse(snapshot)).toThrow()
    })
  })

  describe('experimentCompletionOperationLogSchema', () => {
    it('should validate a valid operation log', () => {
      const log = {
        id: 'log-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        action: 'submit_experiment_attempt',
        result: 'success',
        message: '实验提交成功',
        createdAt: '2024-01-01T00:00:00.000Z',
      }

      const result = experimentCompletionOperationLogSchema.parse(log)
      expect(result.action).toBe('submit_experiment_attempt')
      expect(result.result).toBe('success')
    })

    it('should reject invalid action', () => {
      const log = {
        id: 'log-1',
        attemptId: 'attempt-1',
        action: 'invalid_action',
        result: 'success',
        message: 'test',
        createdAt: '2024-01-01T00:00:00.000Z',
      }

      expect(() => experimentCompletionOperationLogSchema.parse(log)).toThrow()
    })

    it('should reject invalid result', () => {
      const log = {
        id: 'log-1',
        attemptId: 'attempt-1',
        action: 'submit_experiment_attempt',
        result: 'invalid_result',
        message: 'test',
        createdAt: '2024-01-01T00:00:00.000Z',
      }

      expect(() => experimentCompletionOperationLogSchema.parse(log)).toThrow()
    })
  })

  describe('validateExperimentReplaySnapshot', () => {
    it('should return parsed data for valid input', () => {
      const snapshot = {
        id: 'snapshot-1',
        attemptId: 'attempt-1',
        userId: 'student-1',
        caseId: 'case-1',
        outcome: 'success',
        isReadonly: true,
        events: [
          {
            id: 'event-1',
            attemptId: 'attempt-1',
            eventType: 'attempt_started',
            stageId: 'stage_1_task_intro',
            title: '实验开始',
            summary: '学生开始实验',
            result: 'info',
            occurredAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        submittedAt: '2024-01-01T01:00:00.000Z',
        lockedAt: '2024-01-01T01:00:00.000Z',
        createdAt: '2024-01-01T02:00:00.000Z',
      }

      const result = validateExperimentReplaySnapshot(snapshot)
      expect(result.id).toBe('snapshot-1')
    })
  })

  describe('validateExperimentCompletionOperationLog', () => {
    it('should return parsed data for valid input', () => {
      const log = {
        id: 'log-1',
        attemptId: 'attempt-1',
        action: 'submit_experiment_attempt',
        result: 'success',
        message: '实验提交成功',
        createdAt: '2024-01-01T00:00:00.000Z',
      }

      const result = validateExperimentCompletionOperationLog(log)
      expect(result.id).toBe('log-1')
    })
  })
})
