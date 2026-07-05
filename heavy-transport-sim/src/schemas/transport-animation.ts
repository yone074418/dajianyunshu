import { z } from 'zod'

export const transportAnimationStatusSchema = z.enum([
  'idle',
  'ready',
  'playing',
  'paused',
  'skipped',
  'completed',
  'blocked',
  'error',
])

export const vector3Schema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
})

export const transportRouteAnimationPointSchema = z.object({
  id: z.string().trim().min(1),
  stageId: z.string().trim().min(1),
  position: vector3Schema,
  speedFactor: z.number().finite().positive().optional(),
  cameraHint: vector3Schema.optional(),
  teachingMessage: z.string().optional(),
})

export const transportRouteAnimationStageSchema = z
  .object({
    id: z.string().trim().min(1),
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    startProgress: z.number().min(0).max(1),
    endProgress: z.number().min(0).max(1),
    teachingMessage: z.string().trim().min(1),
  })
  .refine((data) => data.startProgress <= data.endProgress, {
    message: 'startProgress must not be greater than endProgress',
  })

export const correctRouteAnimationConfigSchema = z
  .object({
    routeId: z.string().trim().min(1),
    title: z.string().trim().min(1),
    durationSeconds: z.number().finite().positive(),
    points: z.array(transportRouteAnimationPointSchema).min(2),
    stages: z.array(transportRouteAnimationStageSchema).min(1),
    allowPause: z.boolean(),
    allowSkip: z.boolean(),
    resultPath: z.string().trim().min(1),
    teachingNote: z.string().trim().min(1),
  })
  .refine(
    (data) => {
      for (const stage of data.stages) {
        if (stage.startProgress < 0 || stage.endProgress > 1) return false
      }
      return true
    },
    { message: 'stage progress must be within 0-1 range' },
  )

export const transportAnimationPlaybackStateSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1),
    routeResultId: z.string().trim().min(1).optional(),
    precheckReviewId: z.string().trim().min(1).optional(),
    status: transportAnimationStatusSchema,
    progress: z.number().min(0).max(1),
    currentStageIndex: z.number().int().min(0),
    currentStageId: z.string().optional(),
    elapsedSeconds: z.number().finite().min(0),
    durationSeconds: z.number().finite().positive(),
    playbackRate: z.number().finite().positive(),
    startedAt: z.string().datetime().optional(),
    pausedAt: z.string().datetime().optional(),
    completedAt: z.string().datetime().optional(),
    skippedAt: z.string().datetime().optional(),
    canPause: z.boolean(),
    canResume: z.boolean(),
    canSkip: z.boolean(),
    canEnterResultPage: z.boolean(),
    blockedReason: z.string().optional(),
    errorMessage: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.status === 'blocked' || data.status === 'error') {
        return data.canEnterResultPage === false
      }
      return true
    },
    {
      message:
        'canEnterResultPage must be false when status is blocked or error',
    },
  )

export const transportAnimationOperationLogActionSchema = z.enum([
  'view_correct_route_animation',
  'transport_animation_entry_blocked',
  'start_transport_animation',
  'pause_transport_animation',
  'resume_transport_animation',
  'skip_transport_animation',
  'transport_stage_changed',
  'complete_transport_animation',
  'enter_transport_result_page',
  'transport_animation_error',
])

export const transportAnimationOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1),
  action: transportAnimationOperationLogActionSchema,
  statusBefore: transportAnimationStatusSchema.optional(),
  statusAfter: transportAnimationStatusSchema.optional(),
  progress: z.number().min(0).max(1).optional(),
  stageId: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
