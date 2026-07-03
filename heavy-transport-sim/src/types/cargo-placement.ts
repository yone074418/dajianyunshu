export type CargoPlacementVector = {
  x: number
  y: number
  z: number
}

export type CargoPlacementArea = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type CargoPlacementCollisionBox = CargoPlacementArea & {
  id: string
  label: string
}

export type CargoPlacementInput = {
  cargoId: string
  cargoName: string
  cargoSizeM: {
    length: number
    width: number
    height: number
  }
  vehicleDeck: {
    deckLengthM: number
    deckWidthM: number
    deckHeightM?: number
  }
  initialPosition: CargoPlacementVector
  allowedArea: CargoPlacementArea
  vehicleCollisionBoxes: CargoPlacementCollisionBox[]
  source:
    | 'final_vehicle_configuration'
    | 'unique_transport_case'
    | 'teaching_config'
    | 'manual_demo'
}

export type CargoPlacementStatus =
  | 'idle'
  | 'moving'
  | 'valid'
  | 'out_of_bounds'
  | 'collision_blocked'
  | 'blocked'

export type CargoPlacementError = {
  code:
    | 'outside_allowed_area'
    | 'collision_with_vehicle'
    | 'missing_cargo_data'
    | 'missing_vehicle_deck'
    | 'invalid_position'
    | 'movement_not_allowed'
  message: string
  attemptedPosition?: CargoPlacementVector
  createdAt: string
}

export type CargoPlacementDraft = {
  id: string
  cargoId: string
  routeId?: string
  finalVehicleConfigurationId?: string
  position: CargoPlacementVector
  rotationYDeg?: number
  status: CargoPlacementStatus
  lastError?: CargoPlacementError
  updatedAt: string
  createdAt: string
}

export type CargoFootprint = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type CargoPlacementMoveResult = {
  accepted: boolean
  draft: CargoPlacementDraft
  previousPosition: CargoPlacementVector
  attemptedPosition: CargoPlacementVector
  reason: string
  feedbackType: 'success' | 'warning' | 'error' | 'blocked'
}

export type CargoPlacementOperationLog = {
  id: string
  draftId: string
  routeId?: string
  action:
    | 'view_cargo_placement'
    | 'move_cargo'
    | 'move_blocked_out_of_bounds'
    | 'move_blocked_collision'
    | 'reset_cargo_position'
    | 'placement_blocked'
    | 'control_hint_viewed'
  beforeValue?: string
  afterValue?: string
  attemptedValue?: string
  resultStatus: CargoPlacementStatus
  message: string
  createdAt: string
}

export type CargoPlacementValidationResult =
  | { success: true; data: CargoPlacementInput }
  | { success: false; errors: string[] }
