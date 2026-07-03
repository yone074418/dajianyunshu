export type LoadFeedbackStatus =
  | 'valid'
  | 'warning'
  | 'missing_parameter'
  | 'invalid_parameter'
  | 'blocked'

export type HydraulicRegionPosition =
  | 'front'
  | 'middle'
  | 'rear'
  | 'left'
  | 'right'
  | 'center'

export type LoadFeedbackInput = {
  cargoId: string
  cargoName: string
  cargoMassT: number
  cargoPosition: { x: number; y: number; z: number }
  cargoSizeM: { length: number; width: number; height: number }
  vehicleCenter: { x: number; y: number; z: number }
  vehicleDeck: { deckLengthM: number; deckWidthM: number; deckHeightM?: number }
  centerOffset: {
    offsetXM: number
    offsetZM: number
    absoluteOffsetM: number
  }
  hydraulicRegions: HydraulicRegionConfig[]
  feedbackMode:
    | 'teaching_hydraulic_gauge'
    | 'teaching_load_distribution'
    | 'region_percentage'
  source:
    | 'cargo_placement_draft'
    | 'center_of_gravity_hint'
    | 'hydraulic_support_regions'
    | 'teaching_config'
    | 'manual_demo'
}

export type HydraulicRegionConfig = {
  id: string
  name: string
  positionFactor: HydraulicRegionPosition
  baseShare: number
}

export type HydraulicGaugeReading = {
  regionId: string
  regionName: string
  loadT: number
  loadKN: number
  percentage: number
  displayValue: string
  unit: 't' | 'kN' | '%'
  trend: 'increased' | 'decreased' | 'unchanged'
  hint: string
}

export type LoadFeedbackResult = {
  id: string
  cargoId: string
  readings: HydraulicGaugeReading[]
  totalLoadT: number
  totalLoadKN: number
  maxRegionLoadT: number
  minRegionLoadT: number
  imbalancePercentage: number
  offsetXM: number
  offsetZM: number
  absoluteOffsetM: number
  status: LoadFeedbackStatus
  summary: string
  teachingNote: string
  calculatedAt: string
}

export type LoadFeedbackOperationLog = {
  id: string
  draftId: string
  routeId?: string
  action:
    | 'view_load_feedback'
    | 'calculate_load_feedback'
    | 'cargo_position_changed_feedback_updated'
    | 'reset_position_feedback_updated'
    | 'load_feedback_blocked'
    | 'unit_changed'
  beforeValue?: string
  afterValue?: string
  resultStatus: LoadFeedbackStatus
  message: string
  createdAt: string
}

export type LoadFeedbackValidationResult =
  | { success: true; data: LoadFeedbackInput }
  | { success: false; errors: string[] }
