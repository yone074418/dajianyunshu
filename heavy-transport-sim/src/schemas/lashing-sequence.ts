import { z } from 'zod'

export const lashingPreparationStepIdSchema = z.enum([
  'place_rubber_pad',
  'setup_ladder',
  'wear_safety_belt',
])

export const lashingPreparationStepStatusSchema = z.enum([
  'locked',
  'available',
  'completed',
  'blocked',
])

export const lashingPreparationStepSchema = z.object({
  id: lashingPreparationStepIdSchema,
  toolId: z.enum(['rubber_pad', 'ladder', 'safety_belt']),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  order: z.number().int().positive(),
  status: lashingPreparationStepStatusSchema,
  prerequisiteStepIds: z.array(lashingPreparationStepIdSchema),
  completionMessage: z.string().trim().min(1),
  blockedMessage: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const lashingPreparationSequenceStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'blocked',
  'completed',
])

export const lashingPreparationSequenceStateSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1).optional(),
    currentStepId: lashingPreparationStepIdSchema,
    completedStepIds: z.array(lashingPreparationStepIdSchema),
    blockedStepId: lashingPreparationStepIdSchema.optional(),
    status: lashingPreparationSequenceStatusSchema,
    lastBlockedReason: z.string().optional(),
    updatedAt: z.string().datetime(),
    createdAt: z.string().datetime(),
  })
  .refine(
    (data) => {
      const unique = new Set(data.completedStepIds)
      return unique.size === data.completedStepIds.length
    },
    { message: 'completedStepIds must not contain duplicates' },
  )
  .refine(
    (data) => {
      if (data.status === 'blocked' && data.blockedStepId) {
        return (
          data.lastBlockedReason !== undefined &&
          data.lastBlockedReason.length > 0
        )
      }
      return true
    },
    {
      message:
        'lastBlockedReason must be non-empty when status is blocked and blockedStepId is set',
    },
  )

export const lashingPreparationActionResultSchema = z.object({
  accepted: z.boolean(),
  status: lashingPreparationSequenceStatusSchema,
  attemptedStepId: lashingPreparationStepIdSchema,
  completedStepIds: z.array(lashingPreparationStepIdSchema),
  currentStepId: lashingPreparationStepIdSchema,
  reason: z.string().trim().min(1),
  nextAction: z.string().trim().min(1),
  feedbackType: z.enum(['success', 'warning', 'error', 'blocked']),
  updatedAt: z.string().datetime(),
})

export const lashingSequenceOperationLogActionSchema = z.enum([
  'view_lashing_preparation_sequence',
  'complete_rubber_pad_step',
  'complete_ladder_step',
  'complete_safety_belt_step',
  'jump_blocked',
  'sequence_completed',
  'sequence_reset',
])

export const lashingSequenceOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: lashingSequenceOperationLogActionSchema,
  stepId: lashingPreparationStepIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
