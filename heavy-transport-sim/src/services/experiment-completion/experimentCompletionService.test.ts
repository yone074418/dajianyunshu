import { describe, it, expect, beforeEach } from 'vitest'
import {
  clearAll,
  registerAttempt,
  registerTransportResult,
  markTransportCompleted,
  markReadyToSubmit,
  submitExperimentAttempt,
  rejectSubmittedAttemptMutation,
  checkAttemptImmutability,
  createNewExperimentAttempt,
  createExperimentReplaySnapshot,
  evaluateExperimentReplayAccess,
  getAttempt,
  getOperationLogs,
} from './experimentCompletionService'
import type {
  ExperimentAttempt,
  TransportResult,
  ExperimentSubmissionInput,
} from '../../types/experiment-completion'

function createTestAttempt(
  overrides?: Partial<ExperimentAttempt>,
): ExperimentAttempt {
  return {
    id: 'attempt-1',
    userId: 'student-1',
    caseId: 'case-1',
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    retrySequence: 0,
    isReadonly: false,
    isSubmitted: false,
    version: 0,
    ...overrides,
  }
}

function createTestTransportResult(
  overrides?: Partial<TransportResult>,
): TransportResult {
  return {
    id: 'tr-1',
    status: 'success',
    routeId: 'route-1',
    reachedDestination: true,
    finishedAt: new Date().toISOString(),
    ...overrides,
  }
}

function createTestSubmissionInput(
  attemptId: string,
  overrides?: Partial<ExperimentSubmissionInput>,
): ExperimentSubmissionInput {
  return {
    attemptId,
    userId: 'student-1',
    caseId: 'case-1',
    transportResult: {
      id: 'tr-1',
      status: 'success',
      routeId: 'route-1',
      reachedDestination: true,
      finishedAt: new Date().toISOString(),
    },
    completedStageIds: [
      'stage_1_task_intro',
      'stage_2_simple_vehicle_selection',
      'stage_3_route_survey',
      'stage_4_vehicle_group_confirmation',
      'stage_5_loading_and_lashing',
      'stage_6_transport',
    ],
    operationLogCount: 0,
    submittedBy: 'student-1',
    clientSubmissionId: `submit-${attemptId}-test`,
    expectedVersion: 0,
    ...overrides,
  }
}

describe('ExperimentCompletionService', () => {
  beforeEach(() => {
    clearAll()
  })

  describe('registerAttempt', () => {
    it('should register an attempt', () => {
      const attempt = createTestAttempt()
      registerAttempt(attempt)

      const retrieved = getAttempt(attempt.id)
      expect(retrieved).toBeTruthy()
      expect(retrieved!.id).toBe(attempt.id)
    })
  })

  describe('registerTransportResult', () => {
    it('should register a transport result', () => {
      const tr = createTestTransportResult()
      registerTransportResult(tr)

      const attempt = createTestAttempt({ transportResultId: tr.id })
      registerAttempt(attempt)
    })
  })

  describe('markTransportCompleted', () => {
    it('should mark attempt as transport_completed for success', () => {
      const attempt = createTestAttempt()
      registerAttempt(attempt)

      const result = markTransportCompleted(attempt.id, 'tr-1', 'success')
      expect(result.status).toBe('transport_completed')
      expect(result.outcome).toBe('success')
    })

    it('should mark attempt as transport_failed for failure', () => {
      const attempt = createTestAttempt()
      registerAttempt(attempt)

      const result = markTransportCompleted(attempt.id, 'tr-1', 'failed')
      expect(result.status).toBe('transport_failed')
      expect(result.outcome).toBe('failed')
    })

    it('should throw if attempt not found', () => {
      expect(() =>
        markTransportCompleted('nonexistent', 'tr-1', 'success'),
      ).toThrow('ATTEMPT_NOT_FOUND')
    })

    it('should throw if attempt is not editable', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      expect(() =>
        markTransportCompleted(attempt.id, 'tr-1', 'success'),
      ).toThrow('ATTEMPT_NOT_EDITABLE')
    })
  })

  describe('markReadyToSubmit', () => {
    it('should mark attempt as ready_to_submit', () => {
      const attempt = createTestAttempt({
        status: 'transport_completed',
        transportResultId: 'tr-1',
      })
      registerAttempt(attempt)

      const result = markReadyToSubmit(attempt.id)
      expect(result.status).toBe('ready_to_submit')
    })

    it('should throw if transport result is missing', () => {
      const attempt = createTestAttempt({ status: 'transport_completed' })
      registerAttempt(attempt)

      expect(() => markReadyToSubmit(attempt.id)).toThrow(
        'TRANSPORT_RESULT_REQUIRED',
      )
    })
  })

  describe('submitExperimentAttempt', () => {
    it('should submit successfully with valid input', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
        outcome: 'success',
      })
      registerAttempt(attempt)
      registerTransportResult(createTestTransportResult())

      const result = await submitExperimentAttempt(
        createTestSubmissionInput(attempt.id),
      )

      expect(result.status).toBe('submitted')
      expect(result.outcome).toBe('success')
      expect(result.isReadonly).toBe(true)
      expect(result.submittedAt).toBeTruthy()
      expect(result.lockedAt).toBeTruthy()
    })

    it('should set attempt to submitted after successful submission', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
        outcome: 'success',
      })
      registerAttempt(attempt)
      registerTransportResult(createTestTransportResult())

      await submitExperimentAttempt(createTestSubmissionInput(attempt.id))

      const updatedAttempt = getAttempt(attempt.id)
      expect(updatedAttempt!.status).toBe('submitted')
      expect(updatedAttempt!.isSubmitted).toBe(true)
      expect(updatedAttempt!.isReadonly).toBe(true)
      expect(updatedAttempt!.submittedAt).toBeTruthy()
      expect(updatedAttempt!.lockedAt).toBeTruthy()
    })

    it('should block submission if attempt not found', async () => {
      const result = await submitExperimentAttempt(
        createTestSubmissionInput('nonexistent'),
      )

      expect(result.status).toBe('failed')
    })

    it('should block submission if user does not own attempt', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
      })
      registerAttempt(attempt)

      const result = await submitExperimentAttempt(
        createTestSubmissionInput(attempt.id, { userId: 'other-user' }),
      )

      expect(result.status).toBe('blocked')
    })

    it('should return already_submitted if attempt is already submitted', async () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
        submittedAt: new Date().toISOString(),
        lockedAt: new Date().toISOString(),
      })
      registerAttempt(attempt)

      const result = await submitExperimentAttempt(
        createTestSubmissionInput(attempt.id),
      )

      expect(result.status).toBe('already_submitted')
    })

    it('should block submission if transport result success but not reached destination', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
      })
      registerAttempt(attempt)
      registerTransportResult(
        createTestTransportResult({ reachedDestination: false }),
      )

      await expect(
        submitExperimentAttempt(
          createTestSubmissionInput(attempt.id, {
            transportResult: {
              id: 'tr-1',
              status: 'success',
              routeId: 'route-1',
              reachedDestination: false,
              finishedAt: new Date().toISOString(),
            },
          }),
        ),
      ).rejects.toThrow()
    })

    it('should block submission if transport result failed but reached destination', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
      })
      registerAttempt(attempt)
      registerTransportResult(
        createTestTransportResult({
          status: 'failed',
          reachedDestination: true,
        }),
      )

      await expect(
        submitExperimentAttempt(
          createTestSubmissionInput(attempt.id, {
            transportResult: {
              id: 'tr-1',
              status: 'failed',
              routeId: 'route-1',
              reachedDestination: true,
              finishedAt: new Date().toISOString(),
            },
          }),
        ),
      ).rejects.toThrow()
    })

    it('should return conflict if expectedVersion does not match', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
        version: 5,
      })
      registerAttempt(attempt)

      const result = await submitExperimentAttempt(
        createTestSubmissionInput(attempt.id, { expectedVersion: 0 }),
      )

      expect(result.status).toBe('conflict')
    })

    it('should prevent duplicate submission with same clientSubmissionId', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
        outcome: 'success',
      })
      registerAttempt(attempt)
      registerTransportResult(createTestTransportResult())

      const input = createTestSubmissionInput(attempt.id)

      const result1 = await submitExperimentAttempt(input)
      expect(result1.status).toBe('submitted')

      const result2 = await submitExperimentAttempt(input)
      expect(result2.status).toBe('already_submitted')
    })
  })

  describe('rejectSubmittedAttemptMutation', () => {
    it('should reject mutation and log', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = rejectSubmittedAttemptMutation(
        attempt.id,
        'student-1',
        'save_step',
      )

      expect(result.rejected).toBe(true)
      expect(result.message).toContain('只能查看')

      const logs = getOperationLogs()
      const mutationLog = logs.find(
        (l) => l.action === 'submitted_attempt_mutation_blocked',
      )
      expect(mutationLog).toBeTruthy()
    })
  })

  describe('checkAttemptImmutability', () => {
    it('should return readonly for submitted attempt', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = checkAttemptImmutability(attempt.id)
      expect(result.isReadonly).toBe(true)
      expect(result.isEditable).toBe(false)
    })

    it('should return editable for in_progress attempt', () => {
      const attempt = createTestAttempt({ status: 'in_progress' })
      registerAttempt(attempt)

      const result = checkAttemptImmutability(attempt.id)
      expect(result.isReadonly).toBe(false)
      expect(result.isEditable).toBe(true)
    })
  })

  describe('createNewExperimentAttempt', () => {
    it('should create new attempt from submitted parent', async () => {
      const parentAttempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
        submittedAt: new Date().toISOString(),
        lockedAt: new Date().toISOString(),
        retrySequence: 0,
      })
      registerAttempt(parentAttempt)

      const result = await createNewExperimentAttempt({
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: parentAttempt.id,
        parentRetrySequence: parentAttempt.retrySequence,
      })

      expect(result.status).toBe('created')
      expect(result.attempt).toBeTruthy()
      expect(result.attempt!.id).not.toBe(parentAttempt.id)
      expect(result.attempt!.parentAttemptId).toBe(parentAttempt.id)
      expect(result.attempt!.retrySequence).toBe(1)
      expect(result.attempt!.isSubmitted).toBe(false)
      expect(result.attempt!.isReadonly).toBe(false)
      expect(result.attempt!.status).toBe('draft')
    })

    it('should block if parent attempt not found', async () => {
      const result = await createNewExperimentAttempt({
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: 'nonexistent',
        parentRetrySequence: 0,
      })

      expect(result.status).toBe('failed')
    })

    it('should block if parent attempt is not submitted', async () => {
      const parentAttempt = createTestAttempt({ status: 'in_progress' })
      registerAttempt(parentAttempt)

      const result = await createNewExperimentAttempt({
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: parentAttempt.id,
        parentRetrySequence: 0,
      })

      expect(result.status).toBe('blocked')
    })

    it('should not modify parent attempt', async () => {
      const parentAttempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
        submittedAt: new Date().toISOString(),
        lockedAt: new Date().toISOString(),
        retrySequence: 0,
        outcome: 'success',
      })
      registerAttempt(parentAttempt)

      const parentBefore = { ...parentAttempt }

      await createNewExperimentAttempt({
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: parentAttempt.id,
        parentRetrySequence: parentAttempt.retrySequence,
      })

      const parentAfter = getAttempt(parentAttempt.id)
      expect(parentAfter!.status).toBe(parentBefore.status)
      expect(parentAfter!.isSubmitted).toBe(parentBefore.isSubmitted)
      expect(parentAfter!.isReadonly).toBe(parentBefore.isReadonly)
      expect(parentAfter!.outcome).toBe(parentBefore.outcome)
      expect(parentAfter!.retrySequence).toBe(parentBefore.retrySequence)
    })
  })

  describe('createExperimentReplaySnapshot', () => {
    it('should create replay snapshot for submitted attempt', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
        submittedAt: new Date().toISOString(),
        lockedAt: new Date().toISOString(),
        outcome: 'success',
      })
      registerAttempt(attempt)

      const snapshot = createExperimentReplaySnapshot(attempt.id, 'student-1')

      expect(snapshot.attemptId).toBe(attempt.id)
      expect(snapshot.isReadonly).toBe(true)
      expect(snapshot.outcome).toBe('success')
    })

    it('should throw if attempt is not readonly', () => {
      const attempt = createTestAttempt({ status: 'in_progress' })
      registerAttempt(attempt)

      expect(() =>
        createExperimentReplaySnapshot(attempt.id, 'student-1'),
      ).toThrow('ATTEMPT_NOT_READONLY')
    })
  })

  describe('evaluateExperimentReplayAccess', () => {
    it('should allow access for submitted attempt owner', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = evaluateExperimentReplayAccess(attempt.id, 'student-1')
      expect(result.allowed).toBe(true)
    })

    it('should deny access for non-owner', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = evaluateExperimentReplayAccess(attempt.id, 'other-user')
      expect(result.allowed).toBe(false)
    })

    it('should deny access for non-readonly attempt', () => {
      const attempt = createTestAttempt({ status: 'in_progress' })
      registerAttempt(attempt)

      const result = evaluateExperimentReplayAccess(attempt.id, 'student-1')
      expect(result.allowed).toBe(false)
    })
  })

  describe('operation logs', () => {
    it('should log submission', async () => {
      const attempt = createTestAttempt({
        status: 'ready_to_submit',
        transportResultId: 'tr-1',
        outcome: 'success',
      })
      registerAttempt(attempt)
      registerTransportResult(createTestTransportResult())

      await submitExperimentAttempt(createTestSubmissionInput(attempt.id))

      const logs = getOperationLogs()
      const submitLog = logs.find(
        (l) => l.action === 'submit_experiment_attempt',
      )
      expect(submitLog).toBeTruthy()
      expect(submitLog!.result).toBe('success')
    })

    it('should log mutation rejection', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      rejectSubmittedAttemptMutation(attempt.id, 'student-1', 'test')

      const logs = getOperationLogs()
      const rejectLog = logs.find(
        (l) => l.action === 'submitted_attempt_mutation_blocked',
      )
      expect(rejectLog).toBeTruthy()
    })

    it('should log new attempt creation', async () => {
      const parentAttempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
        submittedAt: new Date().toISOString(),
        lockedAt: new Date().toISOString(),
      })
      registerAttempt(parentAttempt)

      await createNewExperimentAttempt({
        userId: 'student-1',
        caseId: 'case-1',
        parentAttemptId: parentAttempt.id,
        parentRetrySequence: 0,
      })

      const logs = getOperationLogs()
      const createLog = logs.find(
        (l) => l.action === 'create_new_experiment_attempt',
      )
      expect(createLog).toBeTruthy()
    })
  })

  describe('immutability protection', () => {
    it('should reject saving step on submitted attempt', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = rejectSubmittedAttemptMutation(
        attempt.id,
        'student-1',
        'save_step',
      )
      expect(result.rejected).toBe(true)
    })

    it('should reject modifying transport result on submitted attempt', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      const result = rejectSubmittedAttemptMutation(
        attempt.id,
        'student-1',
        'modify_transport_result',
      )
      expect(result.rejected).toBe(true)
    })

    it('should not allow status transition from submitted to in_progress', () => {
      const attempt = createTestAttempt({
        status: 'submitted',
        isSubmitted: true,
        isReadonly: true,
      })
      registerAttempt(attempt)

      expect(() =>
        markTransportCompleted(attempt.id, 'tr-1', 'success'),
      ).toThrow('ATTEMPT_NOT_EDITABLE')
    })
  })
})
