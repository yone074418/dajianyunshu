import { z } from 'zod'

const finiteNumber = z.number().finite()
const nonNegativeFiniteNumber = finiteNumber.min(0)

export const loadingStepLogEventTypeSchema = z.enum([
  'loading_step_started',
  'cargo_move_success',
  'cargo_move_blocked_out_of_bounds',
  'cargo_move_blocked_collision',
  'center_offset_updated',
  'load_feedback_updated',
  'placement_tolerance_evaluated',
  'placement_tolerance_failed',
  'undo_last_action',
  'reset_loading_step',
  'recover_from_error',
  'final_position_confirmed',
  'loading_step_completed',
])

export const loadingStepLogEventSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  eventType: loadingStepLogEventTypeSchema,
  eventTime: z.string().datetime(),
  stepId: z.literal('cargo_loading'),
  actionLabel: z.string(),
  result: z.enum(['success', 'blocked', 'failed', 'recovered', 'info']),
  cargoPosition: z
    .object({
      x: finiteNumber,
      y: finiteNumber,
      z: finiteNumber,
    })
    .optional(),
  centerOffset: z
    .object({
      offsetXM: finiteNumber,
      offsetZM: finiteNumber,
      absoluteOffsetM: nonNegativeFiniteNumber,
    })
    .optional(),
  loadFeedbackSummary: z
    .object({
      maxRegionLoadT: nonNegativeFiniteNumber.optional(),
      minRegionLoadT: nonNegativeFiniteNumber.optional(),
      imbalancePercentage: nonNegativeFiniteNumber.optional(),
    })
    .optional(),
  toleranceResult: z
    .object({
      status: z.enum(['pass', 'pass_with_warning', 'fail', 'blocked']),
      canContinue: z.boolean(),
    })
    .optional(),
  message: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const loadingStepScoringConfigSchema = z.object({
  baseScore: finiteNumber,
  maxScore: finiteNumber,
  minScore: finiteNumber,
  timeLimitSeconds: nonNegativeFiniteNumber,
  overtimePenalty: nonNegativeFiniteNumber,
  resetPenalty: nonNegativeFiniteNumber,
  undoPenalty: nonNegativeFiniteNumber,
  outOfBoundsPenalty: nonNegativeFiniteNumber,
  collisionPenalty: nonNegativeFiniteNumber,
  toleranceFailPenalty: nonNegativeFiniteNumber,
  recoveryPenalty: nonNegativeFiniteNumber,
  finalPositionRequired: z.boolean(),
  tolerancePassRequired: z.boolean(),
})

export const loadingStepScoreStatusSchema = z.enum([
  'scored',
  'incomplete',
  'blocked',
  'invalid',
])

export const loadingScoreTraceItemSchema = z.object({
  id: z.string().trim().min(1),
  category: z.enum([
    'time',
    'reset',
    'undo',
    'error',
    'recovery',
    'final_position',
    'tolerance',
    'completion',
  ]),
  label: z.string(),
  scoreDelta: finiteNumber,
  evidenceLogIds: z.array(z.string()),
  evidenceText: z.string(),
})

export const loadingStepScoreInputSchema = z.object({
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  logs: z.array(loadingStepLogEventSchema),
  finalState: z.object({
    finalCargoPosition: z
      .object({
        x: finiteNumber,
        y: finiteNumber,
        z: finiteNumber,
      })
      .optional(),
    centerOffset: z
      .object({
        offsetXM: finiteNumber,
        offsetZM: finiteNumber,
        absoluteOffsetM: nonNegativeFiniteNumber,
      })
      .optional(),
    loadFeedback: z
      .object({
        imbalancePercentage: nonNegativeFiniteNumber.optional(),
        maxRegionLoadT: nonNegativeFiniteNumber.optional(),
        minRegionLoadT: nonNegativeFiniteNumber.optional(),
      })
      .optional(),
    toleranceStatus: z
      .enum(['pass', 'pass_with_warning', 'fail', 'blocked'])
      .optional(),
    canContinue: z.boolean().optional(),
  }),
  scoringConfig: loadingStepScoringConfigSchema,
  source: z.enum([
    'loading_step_logs',
    'cargo_placement',
    'center_of_gravity',
    'load_feedback',
    'placement_tolerance',
    'loading_recovery',
    'teaching_config',
  ]),
})

export const loadingStepScoreResultSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  status: loadingStepScoreStatusSchema,
  totalScore: finiteNumber,
  maxScore: finiteNumber,
  minScore: finiteNumber,
  durationSeconds: nonNegativeFiniteNumber.optional(),
  resetCount: nonNegativeFiniteNumber,
  undoCount: nonNegativeFiniteNumber,
  outOfBoundsErrorCount: nonNegativeFiniteNumber,
  collisionErrorCount: nonNegativeFiniteNumber,
  toleranceFailCount: nonNegativeFiniteNumber,
  recoveryCount: nonNegativeFiniteNumber,
  finalCargoPosition: z
    .object({
      x: finiteNumber,
      y: finiteNumber,
      z: finiteNumber,
    })
    .optional(),
  finalToleranceStatus: z.string().optional(),
  traceItems: z.array(loadingScoreTraceItemSchema),
  summary: z.string(),
  teachingNote: z.string(),
  calculatedAt: z.string().datetime(),
})

export const loadingScoreOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: z.enum([
    'view_loading_score',
    'calculate_loading_score',
    'loading_score_blocked',
    'loading_score_incomplete',
    'loading_score_ready',
    'trace_item_opened',
  ]),
  scoreResultId: z.string().optional(),
  resultStatus: loadingStepScoreStatusSchema,
  message: z.string(),
  createdAt: z.string().datetime(),
})
