export type WireRopeEndpointType =
  | 'cargo_lashing_point'
  | 'vehicle_anchor_point'

export type WireRopeEndpoint = {
  id: string
  pointId: string
  type: WireRopeEndpointType
  label: string
  position: {
    x: number
    y: number
    z: number
  }
}

export type WireRopeConnectionStatus =
  | 'draft'
  | 'connected'
  | 'missing_endpoint'
  | 'invalid_endpoint'
  | 'angle_updated'
  | 'blocked'

export type WireRopeAngleReference =
  | 'deck_horizontal_plane'
  | 'vehicle_longitudinal_axis'
  | 'teaching_reference_line'

export type WireRopeConnection = {
  id: string
  attemptId?: string
  routeId?: string
  wireRopeToolId: 'steel_wire_rope'
  startEndpoint: WireRopeEndpoint
  endEndpoint: WireRopeEndpoint
  angleDeg: number
  angleReference: WireRopeAngleReference
  status: WireRopeConnectionStatus
  createdAt: string
  updatedAt: string
}

export type WireRopeConnectionError = {
  code:
    | 'missing_lashing_points'
    | 'missing_start_endpoint'
    | 'missing_end_endpoint'
    | 'same_endpoint'
    | 'invalid_endpoint'
    | 'angle_calculation_failed'
    | 'connection_not_found'
    | 'cannot_continue'
  message: string
  createdAt: string
}

export type WireRopeConnectionState = {
  id: string
  attemptId?: string
  routeId?: string
  selectedLashingPointIds: string[]
  availableEndpoints: WireRopeEndpoint[]
  connections: WireRopeConnection[]
  activeConnectionId?: string
  canContinueToAngleRule: boolean
  lastError?: WireRopeConnectionError
  updatedAt: string
  createdAt: string
}

export type WireRopeConnectionOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_wire_rope_connection'
    | 'create_wire_rope_connection'
    | 'remove_wire_rope_connection'
    | 'update_wire_rope_endpoint'
    | 'angle_recalculated'
    | 'connection_blocked'
    | 'continue_to_angle_rule_ready'
  connectionId?: string
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
