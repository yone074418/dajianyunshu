export type LashingFinishStepId =
  | 'tighten_chain_hoist'
  | 'place_anti_wear_liner'

export type LashingFinishStepStatus =
  | 'locked'
  | 'available'
  | 'completed'
  | 'blocked'

export type LashingFinishStep = {
  id: LashingFinishStepId
  toolId: 'chain_hoist' | 'anti_wear_liner'
  title: string
  description: string
  order: number
  status: LashingFinishStepStatus
  prerequisiteLabels: string[]
  completionMessage: string
  blockedMessage: string
  teachingNote: string
}

export type LashingFinishPrerequisiteCheckId =
  | 'tools_available'
  | 'preparation_sequence_completed'
  | 'four_lashing_points_selected'
  | 'wire_rope_connections_completed'
  | 'lashing_rules_passed'

export type LashingFinishPrerequisiteCheckStatus =
  | 'pass'
  | 'fail'
  | 'blocked'
  | 'missing'

export type LashingFinishPrerequisiteCheck = {
  checkId: LashingFinishPrerequisiteCheckId
  passed: boolean
  status: LashingFinishPrerequisiteCheckStatus
  reason: string
  nextAction: string
}

export type LashingFinishStatus =
  | 'not_started'
  | 'prerequisite_blocked'
  | 'in_progress'
  | 'completed'
  | 'blocked'

export type LashingFinishState = {
  id: string
  attemptId?: string
  routeId?: string
  prerequisiteChecks: LashingFinishPrerequisiteCheck[]
  completedStepIds: LashingFinishStepId[]
  currentStepId?: LashingFinishStepId
  status: LashingFinishStatus
  canFinish: boolean
  canContinueToWeeklyAcceptance: boolean
  lastBlockedReason?: string
  updatedAt: string
  createdAt: string
}

export type LashingFinishActionResult = {
  accepted: boolean
  status: LashingFinishStatus
  attemptedStepId?: LashingFinishStepId
  completedStepIds: LashingFinishStepId[]
  canFinish: boolean
  canContinueToWeeklyAcceptance: boolean
  reason: string
  nextAction: string
  feedbackType: 'success' | 'warning' | 'error' | 'blocked'
  updatedAt: string
}

export type LashingFinishOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_lashing_finish'
    | 'evaluate_lashing_finish_prerequisites'
    | 'finish_blocked_by_prerequisite'
    | 'tighten_chain_hoist'
    | 'place_anti_wear_liner'
    | 'finish_step_blocked'
    | 'lashing_finish_completed'
    | 'lashing_finish_reset'
  stepId?: LashingFinishStepId
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
