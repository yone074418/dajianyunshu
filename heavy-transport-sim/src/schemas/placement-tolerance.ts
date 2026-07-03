import { z } from 'zod'

const finiteNumber = z.number().finite()
const nonNegativeFiniteNumber = finiteNumber.min(0)

export const placementToleranceStatusSchema = z.enum([
  'pass',
  'pass_with_warning',
  'fail',
  'blocked',
])

export const placementToleranceBoundaryCaseSchema = z.enum([
  'inside_tolerance',
  'on_boundary',
  'outside_tolerance',
  'missing_parameter',
  'invalid_parameter',
])

export const placementToleranceCheckIdSchema = z.enum([
  'offset_x_tolerance',
  'offset_z_tolerance',
  'absolute_offset_tolerance',
  'load_imbalance_tolerance',
  'parameter_completeness',
])

export const placementToleranceBoundaryPolicySchema = z.enum([
  'inclusive',
  'exclusive',
])

export const placementToleranceInputSchema = z.object({
  cargoPlacementDraftId: z.string().trim().min(1).optional(),
  cargoId: z.string().trim().min(1),
  cargoName: z.string().trim().min(1),
  cargoPosition: z.object({
    x: finiteNumber,
    y: finiteNumber,
    z: finiteNumber,
  }),
  centerOffset: z.object({
    offsetXM: finiteNumber,
    offsetZM: finiteNumber,
    absoluteOffsetM: nonNegativeFiniteNumber,
  }),
  loadFeedback: z
    .object({
      imbalancePercentage: nonNegativeFiniteNumber.optional(),
      maxRegionLoadT: nonNegativeFiniteNumber.optional(),
      minRegionLoadT: nonNegativeFiniteNumber.optional(),
    })
    .optional(),
  tolerance: z.object({
    maxOffsetXM: nonNegativeFiniteNumber,
    maxOffsetZM: nonNegativeFiniteNumber,
    maxAbsoluteOffsetM: nonNegativeFiniteNumber,
    maxLoadImbalancePercentage: nonNegativeFiniteNumber.optional(),
    boundaryPolicy: placementToleranceBoundaryPolicySchema,
  }),
  source: z.enum([
    'cargo_placement_draft',
    'center_of_gravity_hint',
    'load_feedback',
    'teaching_config',
    'manual_demo',
  ]),
})

export const placementToleranceCheckSchema = z.object({
  checkId: placementToleranceCheckIdSchema,
  status: placementToleranceStatusSchema,
  passed: z.boolean(),
  actualValue: finiteNumber.nullable(),
  toleranceValue: finiteNumber.nullable(),
  unit: z.enum(['m', '%', '']),
  boundaryCase: placementToleranceBoundaryCaseSchema,
  reason: z.string(),
  teachingNote: z.string(),
})

export const placementToleranceResultSchema = z.object({
  ruleId: z.literal('correct_placement_tolerance'),
  status: placementToleranceStatusSchema,
  passed: z.boolean(),
  canContinue: z.boolean(),
  mustAdjustPlacement: z.boolean(),
  boundaryCase: placementToleranceBoundaryCaseSchema,
  checks: z.array(placementToleranceCheckSchema),
  summary: z.string(),
  reasons: z.array(z.string()),
  nextAction: z.string(),
  teachingNote: z.string(),
  evaluatedAt: z.string().datetime(),
  engineVersion: z.string(),
})

export const placementToleranceOperationLogSchema = z.object({
  id: z.string(),
  draftId: z.string(),
  routeId: z.string().optional(),
  action: z.enum([
    'view_placement_tolerance',
    'evaluate_placement_tolerance',
    'placement_tolerance_pass',
    'placement_tolerance_boundary',
    'placement_tolerance_fail',
    'continue_allowed',
    'continue_blocked',
    'placement_tolerance_blocked',
  ]),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  resultStatus: placementToleranceStatusSchema,
  message: z.string(),
  createdAt: z.string().datetime(),
})
