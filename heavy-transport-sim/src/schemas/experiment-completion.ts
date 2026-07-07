import { z } from 'zod'

export const experimentAttemptStatusSchema = z.enum([
  'draft',
  'in_progress',
  'transport_completed',
  'transport_failed',
  'ready_to_submit',
  'submitting',
  'submitted',
  'locked',
  'archived',
  'error',
])

export const experimentOutcomeSchema = z.enum(['success', 'failed'])

export const transportResultStatusSchema = z.enum(['success', 'failed'])

export const transportResultTypeSchema = z.enum([
  'correct_route_success',
  'wrong_route_failure',
])

export const transportResultSchema = z.object({
  id: z.string().trim().min(1),
  status: transportResultStatusSchema,
  routeId: z.string().trim().min(1),
  animationOutcome: z.enum(['completed', 'skipped']).optional(),
  reachedDestination: z.boolean(),
  failureReasonCode: z.string().optional(),
  failureReason: z.string().optional(),
  finishedAt: z.string().datetime(),
})

export const experimentAttemptSchema = z
  .object({
    id: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    caseId: z.string().trim().min(1),
    status: experimentAttemptStatusSchema,
    outcome: experimentOutcomeSchema.optional(),
    currentStageId: z.string().optional(),
    startedAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    submittedAt: z.string().datetime().optional(),
    lockedAt: z.string().datetime().optional(),
    parentAttemptId: z.string().optional(),
    retrySequence: z.number().int().min(0),
    isReadonly: z.boolean(),
    isSubmitted: z.boolean(),
    transportResultId: z.string().optional(),
    transportResultType: transportResultTypeSchema.optional(),
    version: z.number().int().min(0),
  })
  .refine(
    (data) => {
      if (
        data.status === 'submitted' ||
        data.status === 'locked' ||
        data.status === 'archived'
      ) {
        return data.isSubmitted === true
      }
      return true
    },
    {
      message:
        'Submitted/locked/archived attempts must have isSubmitted = true',
    },
  )
  .refine(
    (data) => {
      if (data.status === 'locked' || data.status === 'archived') {
        return data.isReadonly === true
      }
      return true
    },
    {
      message: 'Locked/archived attempts must have isReadonly = true',
    },
  )
  .refine(
    (data) => {
      if (data.submittedAt) {
        return (
          data.status === 'submitted' ||
          data.status === 'locked' ||
          data.status === 'archived'
        )
      }
      return true
    },
    {
      message:
        'submittedAt must only exist for submitted/locked/archived status',
    },
  )

export const transportResultSubmissionSchema = z
  .object({
    id: z.string().trim().min(1),
    status: transportResultStatusSchema,
    routeId: z.string().trim().min(1),
    animationOutcome: z.enum(['completed', 'skipped']).optional(),
    reachedDestination: z.boolean(),
    failureReasonCode: z.string().optional(),
    finishedAt: z.string().datetime(),
  })
  .refine(
    (data) => {
      if (data.status === 'success') {
        return data.reachedDestination === true
      }
      return true
    },
    {
      message: 'Success result must have reachedDestination = true',
    },
  )
  .refine(
    (data) => {
      if (data.status === 'failed') {
        return data.reachedDestination === false
      }
      return true
    },
    {
      message: 'Failed result must have reachedDestination = false',
    },
  )

export const experimentSubmissionInputSchema = z.object({
  attemptId: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  caseId: z.string().trim().min(1),
  transportResult: transportResultSubmissionSchema,
  completedStageIds: z.array(z.string()).min(1),
  operationLogCount: z.number().int().min(0),
  submittedBy: z.string().trim().min(1),
  clientSubmissionId: z.string().trim().min(1),
  expectedVersion: z.number().int().min(0),
})

export const createNewAttemptInputSchema = z.object({
  userId: z.string().trim().min(1),
  caseId: z.string().trim().min(1),
  parentAttemptId: z.string().trim().min(1),
  parentRetrySequence: z.number().int().min(0),
})

export function validateExperimentAttempt(data: unknown) {
  return experimentAttemptSchema.parse(data)
}

export function validateExperimentSubmissionInput(data: unknown) {
  return experimentSubmissionInputSchema.parse(data)
}

export function validateCreateNewAttemptInput(data: unknown) {
  return createNewAttemptInputSchema.parse(data)
}
