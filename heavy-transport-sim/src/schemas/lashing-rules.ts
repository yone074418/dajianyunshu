import { z } from 'zod'

export const lashingArrangementRuleConfigSchema = z.object({
  maxAngleDeg: z.number().finite().positive(),
  maxLeftRightAngleDiffDeg: z.number().finite().nonnegative(),
  maxFrontRearAngleDiffDeg: z.number().finite().nonnegative(),
  minConnections: z.number().int().finite().positive(),
  expectedConnectionCount: z.number().int().finite().positive(),
  boundaryPolicy: z.enum(['inclusive', 'exclusive']),
})

export const lashingArrangementRuleInputConnectionSchema = z
  .object({
    id: z.string().trim().min(1),
    startPointId: z.string().trim().min(1),
    endPointId: z.string().trim().min(1),
    startPosition: z.object({
      x: z.number().finite(),
      y: z.number().finite(),
      z: z.number().finite(),
    }),
    endPosition: z.object({
      x: z.number().finite(),
      y: z.number().finite(),
      z: z.number().finite(),
    }),
    angleDeg: z.number().finite().min(0).max(180),
    labels: z
      .object({
        startLabel: z.string().optional(),
        endLabel: z.string().optional(),
      })
      .optional(),
  })
  .refine((data) => data.startPointId !== data.endPointId, {
    message: 'startPointId and endPointId must not be the same',
  })

export const lashingArrangementRuleInputSchema = z.object({
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  selectedPointIds: z.array(z.string().trim().min(1)),
  connections: z.array(lashingArrangementRuleInputConnectionSchema),
  config: lashingArrangementRuleConfigSchema,
  source: z.enum([
    'wire_rope_connection',
    'lashing_point_selection',
    'teaching_config',
    'manual_demo',
  ]),
})

export const lashingRuleStatusSchema = z.enum([
  'pass',
  'pass_with_warning',
  'fail',
  'blocked',
])

export const lashingRuleCheckIdSchema = z.enum([
  'angle_limit',
  'inverted_v_arrangement',
  'left_right_symmetry',
  'front_rear_symmetry',
  'connection_completeness',
  'parameter_completeness',
])

export const lashingRuleCheckSchema = z.object({
  checkId: lashingRuleCheckIdSchema,
  status: lashingRuleStatusSchema,
  passed: z.boolean(),
  actualValue: z.union([z.number(), z.string(), z.null()]).optional(),
  expectedValue: z.union([z.number(), z.string(), z.null()]).optional(),
  unit: z.enum(['deg', 'count', '']).optional(),
  reason: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const lashingArrangementRuleResultSchema = z.object({
  ruleId: z.literal('lashing_angle_inverted_v_symmetry'),
  status: lashingRuleStatusSchema,
  passed: z.boolean(),
  canContinue: z.boolean(),
  mustAdjustConnections: z.boolean(),
  checks: z.array(lashingRuleCheckSchema),
  failureReasons: z.array(z.string()),
  nextAction: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
  evaluatedAt: z.string().datetime(),
  engineVersion: z.string().trim().min(1),
})

export const lashingRuleOperationLogActionSchema = z.enum([
  'view_lashing_rules',
  'evaluate_lashing_rules',
  'angle_rule_failed',
  'inverted_v_rule_failed',
  'symmetry_rule_failed',
  'lashing_rules_passed',
  'continue_blocked',
  'continue_allowed',
])

export const lashingRuleOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: lashingRuleOperationLogActionSchema,
  ruleResultId: z.string().trim().min(1).optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
