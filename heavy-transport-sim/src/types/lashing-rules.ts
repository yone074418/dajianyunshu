export type LashingArrangementRuleConfig = {
  maxAngleDeg: number
  maxLeftRightAngleDiffDeg: number
  maxFrontRearAngleDiffDeg: number
  minConnections: number
  expectedConnectionCount: number
  boundaryPolicy: 'inclusive' | 'exclusive'
}

export type LashingArrangementRuleInputConnection = {
  id: string
  startPointId: string
  endPointId: string
  startPosition: { x: number; y: number; z: number }
  endPosition: { x: number; y: number; z: number }
  angleDeg: number
  labels?: {
    startLabel?: string
    endLabel?: string
  }
}

export type LashingArrangementRuleInput = {
  attemptId?: string
  routeId?: string
  selectedPointIds: string[]
  connections: LashingArrangementRuleInputConnection[]
  config: LashingArrangementRuleConfig
  source:
    | 'wire_rope_connection'
    | 'lashing_point_selection'
    | 'teaching_config'
    | 'manual_demo'
}

export type LashingRuleStatus =
  | 'pass'
  | 'pass_with_warning'
  | 'fail'
  | 'blocked'

export type LashingRuleCheckId =
  | 'angle_limit'
  | 'inverted_v_arrangement'
  | 'left_right_symmetry'
  | 'front_rear_symmetry'
  | 'connection_completeness'
  | 'parameter_completeness'

export type LashingRuleCheck = {
  checkId: LashingRuleCheckId
  status: LashingRuleStatus
  passed: boolean
  actualValue?: number | string | null
  expectedValue?: number | string | null
  unit?: 'deg' | 'count' | ''
  reason: string
  teachingNote: string
}

export type LashingArrangementRuleResult = {
  ruleId: 'lashing_angle_inverted_v_symmetry'
  status: LashingRuleStatus
  passed: boolean
  canContinue: boolean
  mustAdjustConnections: boolean
  checks: LashingRuleCheck[]
  failureReasons: string[]
  nextAction: string
  teachingNote: string
  evaluatedAt: string
  engineVersion: string
}

export type LashingRuleOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_lashing_rules'
    | 'evaluate_lashing_rules'
    | 'angle_rule_failed'
    | 'inverted_v_rule_failed'
    | 'symmetry_rule_failed'
    | 'lashing_rules_passed'
    | 'continue_blocked'
    | 'continue_allowed'
  ruleResultId?: string
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
