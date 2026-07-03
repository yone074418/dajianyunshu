export type PlacementToleranceStatus =
  | 'pass'
  | 'pass_with_warning'
  | 'fail'
  | 'blocked'

export type PlacementToleranceBoundaryCase =
  | 'inside_tolerance'
  | 'on_boundary'
  | 'outside_tolerance'
  | 'missing_parameter'
  | 'invalid_parameter'

export type PlacementToleranceCheckId =
  | 'offset_x_tolerance'
  | 'offset_z_tolerance'
  | 'absolute_offset_tolerance'
  | 'load_imbalance_tolerance'
  | 'parameter_completeness'

export type PlacementToleranceBoundaryPolicy = 'inclusive' | 'exclusive'

export type PlacementToleranceCheck = {
  checkId: PlacementToleranceCheckId
  status: PlacementToleranceStatus
  passed: boolean
  actualValue: number | null
  toleranceValue: number | null
  unit: 'm' | '%' | ''
  boundaryCase: PlacementToleranceBoundaryCase
  reason: string
  teachingNote: string
}

export type PlacementToleranceResult = {
  ruleId: 'correct_placement_tolerance'
  status: PlacementToleranceStatus
  passed: boolean
  canContinue: boolean
  mustAdjustPlacement: boolean
  boundaryCase: PlacementToleranceBoundaryCase
  checks: PlacementToleranceCheck[]
  summary: string
  reasons: string[]
  nextAction: string
  teachingNote: string
  evaluatedAt: string
  engineVersion: string
}

export type PlacementToleranceInput = {
  cargoPlacementDraftId?: string
  cargoId: string
  cargoName: string
  cargoPosition: {
    x: number
    y: number
    z: number
  }
  centerOffset: {
    offsetXM: number
    offsetZM: number
    absoluteOffsetM: number
  }
  loadFeedback?: {
    imbalancePercentage?: number
    maxRegionLoadT?: number
    minRegionLoadT?: number
  }
  tolerance: {
    maxOffsetXM: number
    maxOffsetZM: number
    maxAbsoluteOffsetM: number
    maxLoadImbalancePercentage?: number
    boundaryPolicy: PlacementToleranceBoundaryPolicy
  }
  source:
    | 'cargo_placement_draft'
    | 'center_of_gravity_hint'
    | 'load_feedback'
    | 'teaching_config'
    | 'manual_demo'
}

export type PlacementToleranceOperationLog = {
  id: string
  draftId: string
  routeId?: string
  action:
    | 'view_placement_tolerance'
    | 'evaluate_placement_tolerance'
    | 'placement_tolerance_pass'
    | 'placement_tolerance_boundary'
    | 'placement_tolerance_fail'
    | 'continue_allowed'
    | 'continue_blocked'
    | 'placement_tolerance_blocked'
  beforeValue?: string
  afterValue?: string
  resultStatus: PlacementToleranceStatus
  message: string
  createdAt: string
}

export type PlacementToleranceValidationResult =
  | { success: true; data: PlacementToleranceInput }
  | { success: false; errors: string[] }
