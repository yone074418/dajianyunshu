import { z } from 'zod'

export const wireRopeEndpointTypeSchema = z.enum([
  'cargo_lashing_point',
  'vehicle_anchor_point',
])

export const wireRopeEndpointPositionSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
})

export const wireRopeEndpointSchema = z.object({
  id: z.string().trim().min(1),
  pointId: z.string().trim().min(1),
  type: wireRopeEndpointTypeSchema,
  label: z.string().trim().min(1),
  position: wireRopeEndpointPositionSchema,
})

export const wireRopeConnectionStatusSchema = z.enum([
  'draft',
  'connected',
  'missing_endpoint',
  'invalid_endpoint',
  'angle_updated',
  'blocked',
])

export const wireRopeAngleReferenceSchema = z.enum([
  'deck_horizontal_plane',
  'vehicle_longitudinal_axis',
  'teaching_reference_line',
])

export const wireRopeConnectionSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  wireRopeToolId: z.literal('steel_wire_rope'),
  startEndpoint: wireRopeEndpointSchema,
  endEndpoint: wireRopeEndpointSchema,
  angleDeg: z.number().finite().min(0).max(180),
  angleReference: wireRopeAngleReferenceSchema,
  status: wireRopeConnectionStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const wireRopeConnectionErrorCodeSchema = z.enum([
  'missing_lashing_points',
  'missing_start_endpoint',
  'missing_end_endpoint',
  'same_endpoint',
  'invalid_endpoint',
  'angle_calculation_failed',
  'connection_not_found',
  'cannot_continue',
])

export const wireRopeConnectionErrorSchema = z.object({
  code: wireRopeConnectionErrorCodeSchema,
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})

export const wireRopeConnectionStateSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  selectedLashingPointIds: z.array(z.string().trim().min(1)),
  availableEndpoints: z.array(wireRopeEndpointSchema),
  connections: z.array(wireRopeConnectionSchema),
  activeConnectionId: z.string().trim().min(1).optional(),
  canContinueToAngleRule: z.boolean(),
  lastError: wireRopeConnectionErrorSchema.optional(),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
})

export const wireRopeConnectionOperationLogActionSchema = z.enum([
  'view_wire_rope_connection',
  'create_wire_rope_connection',
  'remove_wire_rope_connection',
  'update_wire_rope_endpoint',
  'angle_recalculated',
  'connection_blocked',
  'continue_to_angle_rule_ready',
])

export const wireRopeConnectionOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: wireRopeConnectionOperationLogActionSchema,
  connectionId: z.string().trim().min(1).optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
