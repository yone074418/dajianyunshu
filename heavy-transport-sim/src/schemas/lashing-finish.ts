import { z } from 'zod'

export const lashingFinishStepIdSchema = z.enum([
  'tighten_chain_hoist',
  'place_anti_wear_liner',
])

export const lashingFinishStepStatusSchema = z.enum([
  'locked',
  'available',
  'completed',
  'blocked',
])

export const lashingFinishStepSchema = z.object({
  id: lashingFinishStepIdSchema,
  toolId: z.enum(['chain_hoist', 'anti_wear_liner']),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  order: z.number().int().positive(),
  status: lashingFinishStepStatusSchema,
  prerequisiteLabels: z.array(z.string().trim().min(1)),
  completionMessage: z.string().trim().min(1),
  blockedMessage: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const lashingFinishPrerequisiteCheckIdSchema = z.enum([
  'tools_available',
  'preparation_sequence_completed',
  'four_lashing_points_selected',
  'wire_rope_connections_completed',
  'lashing_rules_passed',
])

export const lashingFinishPrerequisiteCheckStatusSchema = z.enum([
  'pass',
  'fail',
  'blocked',
  'missing',
])

export const lashingFinishPrerequisiteCheckSchema = z.object({
  checkId: lashingFinishPrerequisiteCheckIdSchema,
  passed: z.boolean(),
  status: lashingFinishPrerequisiteCheckStatusSchema,
  reason: z.string().trim().min(1),
  nextAction: z.string().trim().min(1),
})

export const lashingFinishStatusSchema = z.enum([
  'not_started',
  'prerequisite_blocked',
  'in_progress',
  'completed',
  'blocked',
])

export const lashingFinishStateSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1).optional(),
    prerequisiteChecks: z.array(lashingFinishPrerequisiteCheckSchema),
    completedStepIds: z.array(lashingFinishStepIdSchema),
    currentStepId: lashingFinishStepIdSchema.optional(),
    status: lashingFinishStatusSchema,
    canFinish: z.boolean(),
    canContinueToWeeklyAcceptance: z.boolean(),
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

export const lashingFinishActionResultSchema = z.object({
  accepted: z.boolean(),
  status: lashingFinishStatusSchema,
  attemptedStepId: lashingFinishStepIdSchema.optional(),
  completedStepIds: z.array(lashingFinishStepIdSchema),
  canFinish: z.boolean(),
  canContinueToWeeklyAcceptance: z.boolean(),
  reason: z.string().trim().min(1),
  nextAction: z.string().trim().min(1),
  feedbackType: z.enum(['success', 'warning', 'error', 'blocked']),
  updatedAt: z.string().datetime(),
})

export const lashingFinishOperationLogActionSchema = z.enum([
  'view_lashing_finish',
  'evaluate_lashing_finish_prerequisites',
  'finish_blocked_by_prerequisite',
  'tighten_chain_hoist',
  'place_anti_wear_liner',
  'finish_step_blocked',
  'lashing_finish_completed',
  'lashing_finish_reset',
])

export const lashingFinishOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: lashingFinishOperationLogActionSchema,
  stepId: lashingFinishStepIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
