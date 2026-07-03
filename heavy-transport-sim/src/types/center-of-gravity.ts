export type CenterOffsetDirection =
  | 'centered'
  | 'left'
  | 'right'
  | 'front'
  | 'rear'
  | 'front_left'
  | 'front_right'
  | 'rear_left'
  | 'rear_right'
  | 'unknown'

export type CenterOfGravityVector = {
  x: number
  y: number
  z: number
}

export type CenterOfGravityHintInput = {
  cargoId: string
  cargoName: string
  cargoMassT?: number
  cargoSizeM: {
    length: number
    width: number
    height: number
  }
  cargoPosition: CenterOfGravityVector
  vehicleDeck: {
    deckLengthM: number
    deckWidthM: number
    deckHeightM?: number
  }
  vehicleCenter: CenterOfGravityVector
  unit: 'm' | 'cm'
  source:
    | 'cargo_placement_draft'
    | 'final_vehicle_configuration'
    | 'unique_transport_case'
    | 'teaching_config'
    | 'manual_demo'
}

export type CenterOfGravityHintResult = {
  cargoCenter: CenterOfGravityVector
  vehicleCenter: CenterOfGravityVector
  offsetXM: number
  offsetZM: number
  absoluteOffsetM: number
  offsetXText: string
  offsetZText: string
  absoluteOffsetText: string
  unit: 'm' | 'cm'
  direction: CenterOffsetDirection
  directionText: string
  visualHint: {
    arrowFrom: CenterOfGravityVector
    arrowTo: CenterOfGravityVector
    label: string
  }
  status:
    | 'valid'
    | 'centered'
    | 'missing_parameter'
    | 'invalid_parameter'
    | 'blocked'
  teachingNote: string
  calculatedAt: string
}

export type CenterOfGravityOperationLog = {
  id: string
  draftId: string
  routeId?: string
  action:
    | 'view_center_of_gravity_hint'
    | 'calculate_center_offset'
    | 'cargo_position_changed_offset_updated'
    | 'reset_position_offset_updated'
    | 'center_hint_blocked'
    | 'unit_changed'
  beforeValue?: string
  afterValue?: string
  resultStatus: CenterOfGravityHintResult['status']
  message: string
  createdAt: string
}

export type CenterOfGravityValidationResult =
  | { success: true; data: CenterOfGravityHintInput }
  | { success: false; errors: string[] }
