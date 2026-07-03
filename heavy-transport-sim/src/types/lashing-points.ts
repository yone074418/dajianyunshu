export type LashingPointId =
  | 'front_left'
  | 'front_right'
  | 'rear_left'
  | 'rear_right'

export type LashingPointRole = 'front' | 'rear' | 'left' | 'right'

export type LashingPoint = {
  id: LashingPointId
  name: string
  role: LashingPointRole[]
  position: {
    x: number
    y: number
    z: number
  }
  selectable: boolean
  selected: boolean
  highlighted: boolean
  description: string
  teachingNote: string
}

export type LashingPointSelectionError = {
  code:
    | 'missing_points'
    | 'duplicate_points'
    | 'invalid_point'
    | 'point_not_selectable'
    | 'preparation_sequence_incomplete'
    | 'cannot_continue'
  message: string
  createdAt: string
}

export type LashingPointSelectionState = {
  id: string
  attemptId?: string
  routeId?: string
  selectedPointIds: LashingPointId[]
  activePointId?: LashingPointId
  status:
    | 'not_started'
    | 'selecting'
    | 'incomplete'
    | 'duplicate'
    | 'ready'
    | 'blocked'
  canContinue: boolean
  lastError?: LashingPointSelectionError
  updatedAt: string
  createdAt: string
}

export type LashingPointOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_lashing_point_selection'
    | 'select_lashing_point'
    | 'unselect_lashing_point'
    | 'duplicate_point_blocked'
    | 'continue_blocked_missing_points'
    | 'continue_blocked_duplicate_points'
    | 'continue_allowed'
  pointId?: LashingPointId
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
