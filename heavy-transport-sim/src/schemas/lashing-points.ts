import { z } from 'zod'

export const lashingPointIdSchema = z.enum([
  'front_left',
  'front_right',
  'rear_left',
  'rear_right',
])

export const lashingPointRoleSchema = z.enum(['front', 'rear', 'left', 'right'])

export const lashingPointPositionSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
})

export const lashingPointSchema = z.object({
  id: lashingPointIdSchema,
  name: z.string().trim().min(1),
  role: z.array(lashingPointRoleSchema).min(1),
  position: lashingPointPositionSchema,
  selectable: z.boolean(),
  selected: z.boolean(),
  highlighted: z.boolean(),
  description: z.string().trim().min(1),
  teachingNote: z.string().trim().min(1),
})

export const lashingPointSelectionErrorCodeSchema = z.enum([
  'missing_points',
  'duplicate_points',
  'invalid_point',
  'point_not_selectable',
  'preparation_sequence_incomplete',
  'cannot_continue',
])

export const lashingPointSelectionErrorSchema = z.object({
  code: lashingPointSelectionErrorCodeSchema,
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})

export const lashingPointSelectionStatusSchema = z.enum([
  'not_started',
  'selecting',
  'incomplete',
  'duplicate',
  'ready',
  'blocked',
])

export const lashingPointSelectionStateSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1).optional(),
    selectedPointIds: z.array(lashingPointIdSchema),
    activePointId: lashingPointIdSchema.optional(),
    status: lashingPointSelectionStatusSchema,
    canContinue: z.boolean(),
    lastError: lashingPointSelectionErrorSchema.optional(),
    updatedAt: z.string().datetime(),
    createdAt: z.string().datetime(),
  })
  .refine(
    (data) => {
      const unique = new Set(data.selectedPointIds)
      return unique.size === data.selectedPointIds.length
    },
    { message: 'selectedPointIds must not contain duplicates' },
  )
  .refine((data) => data.selectedPointIds.length <= 4, {
    message: 'selectedPointIds must not exceed 4',
  })

export const lashingPointOperationLogActionSchema = z.enum([
  'view_lashing_point_selection',
  'select_lashing_point',
  'unselect_lashing_point',
  'duplicate_point_blocked',
  'continue_blocked_missing_points',
  'continue_blocked_duplicate_points',
  'continue_allowed',
])

export const lashingPointOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: lashingPointOperationLogActionSchema,
  pointId: lashingPointIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
