import { z } from 'zod'

export const transportFailureReasonCodeSchema = z.enum([
  'height_clearance_failed',
  'circular_curve_failed',
  'right_angle_curve_failed',
  'slope_traction_failed',
  'bridge_capacity_failed',
  'axle_load_failed',
  'precheck_blocked',
  'unknown_failure',
])

export const transportObstacleTypeSchema = z.enum([
  'height_limit',
  'circular_curve',
  'right_angle_curve',
  'slope',
  'bridge',
  'axle_load',
  'precheck',
  'unknown',
])

export const vector3Schema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
})

export const failureRuleSummarySchema = z.object({
  actualValue: z.number().finite().optional(),
  requiredValue: z.number().finite().optional(),
  limitValue: z.number().finite().optional(),
  unit: z.string().optional(),
  formulaSummary: z.string().optional(),
})

export const failureAnimationCueSchema = z.enum([
  'stop_before_obstacle',
  'stop_inside_curve',
  'stop_at_curve_exit',
  'stall_on_slope',
  'stop_before_bridge',
  'show_generic_failure',
])

export const transportFailureScenarioSchema = z.object({
  id: z.string().trim().min(1),
  reasonCode: transportFailureReasonCodeSchema,
  obstacleType: transportObstacleTypeSchema,
  routeId: z.string().trim().min(1),
  routeTitle: z.string().optional(),
  obstacleId: z.string().optional(),
  obstacleTitle: z.string().trim().min(1),
  failureTitle: z.string().trim().min(1),
  failureDescription: z.string().trim().min(1),
  position: vector3Schema,
  triggerProgress: z.number().min(0).max(1),
  ruleSummary: failureRuleSummarySchema,
  animationCue: failureAnimationCueSchema,
  returnPath: z.string().trim().min(1),
  returnLabel: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const transportFailureAnimationStatusSchema = z.enum([
  'idle',
  'ready',
  'playing',
  'paused',
  'failure_triggered',
  'skipped',
  'completed',
  'blocked',
  'error',
])

export const transportFailureAnimationStateSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1),
  failureScenarioId: z.string().trim().min(1),
  reasonCode: transportFailureReasonCodeSchema,
  status: transportFailureAnimationStatusSchema,
  progress: z.number().min(0).max(1),
  elapsedSeconds: z.number().finite().min(0),
  durationSeconds: z.number().finite().positive(),
  failureTriggeredAtProgress: z.number().min(0).max(1),
  failureTriggered: z.boolean(),
  canPause: z.boolean(),
  canResume: z.boolean(),
  canSkip: z.boolean(),
  canEnterFailureResultPage: z.boolean(),
  startedAt: z.string().datetime().optional(),
  pausedAt: z.string().datetime().optional(),
  failureTriggeredAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  skippedAt: z.string().datetime().optional(),
  blockedReason: z.string().optional(),
  errorMessage: z.string().optional(),
})

export const transportFailureResultSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1),
  status: z.literal('failed'),
  failureReasonCode: transportFailureReasonCodeSchema,
  obstacleType: transportObstacleTypeSchema,
  obstacleTitle: z.string().trim().min(1),
  failureDescription: z.string().trim().min(1),
  animationOutcome: z.enum(['completed', 'skipped']),
  reachedDestination: z.literal(false),
  failureProgress: z.number().min(0).max(1),
  startedAt: z.string().datetime().optional(),
  finishedAt: z.string().datetime(),
  elapsedSeconds: z.number().finite().min(0).optional(),
  returnPath: z.string().trim().min(1),
  correctionSuggestion: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const transportFailureOperationLogActionSchema = z.enum([
  'view_wrong_route_failure_animation',
  'failure_animation_entry_blocked',
  'start_failure_animation',
  'pause_failure_animation',
  'resume_failure_animation',
  'skip_failure_animation',
  'failure_obstacle_reached',
  'transport_failure_triggered',
  'complete_failure_animation',
  'enter_failure_result_page',
  'return_to_modify_route',
  'failure_animation_error',
])

export const transportFailureOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1),
  failureScenarioId: z.string().trim().min(1).optional(),
  reasonCode: transportFailureReasonCodeSchema.optional(),
  action: transportFailureOperationLogActionSchema,
  statusBefore: transportFailureAnimationStatusSchema.optional(),
  statusAfter: transportFailureAnimationStatusSchema.optional(),
  progress: z.number().min(0).max(1).optional(),
  obstacleId: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
