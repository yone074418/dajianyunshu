export type LashingPreparationStepId =
  | 'place_rubber_pad'
  | 'setup_ladder'
  | 'wear_safety_belt'

export type LashingPreparationStepStatus =
  | 'locked'
  | 'available'
  | 'completed'
  | 'blocked'

export type LashingPreparationStep = {
  id: LashingPreparationStepId
  toolId: 'rubber_pad' | 'ladder' | 'safety_belt'
  title: string
  description: string
  order: number
  status: LashingPreparationStepStatus
  prerequisiteStepIds: LashingPreparationStepId[]
  completionMessage: string
  blockedMessage: string
  teachingNote: string
}

export type LashingPreparationSequenceStatus =
  | 'not_started'
  | 'in_progress'
  | 'blocked'
  | 'completed'

export type LashingPreparationSequenceState = {
  id: string
  attemptId?: string
  routeId?: string
  currentStepId: LashingPreparationStepId
  completedStepIds: LashingPreparationStepId[]
  blockedStepId?: LashingPreparationStepId
  status: LashingPreparationSequenceStatus
  lastBlockedReason?: string
  updatedAt: string
  createdAt: string
}

export type LashingPreparationActionResult = {
  accepted: boolean
  status: LashingPreparationSequenceStatus
  attemptedStepId: LashingPreparationStepId
  completedStepIds: LashingPreparationStepId[]
  currentStepId: LashingPreparationStepId
  reason: string
  nextAction: string
  feedbackType: 'success' | 'warning' | 'error' | 'blocked'
  updatedAt: string
}

export type LashingSequenceOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_lashing_preparation_sequence'
    | 'complete_rubber_pad_step'
    | 'complete_ladder_step'
    | 'complete_safety_belt_step'
    | 'jump_blocked'
    | 'sequence_completed'
    | 'sequence_reset'
  stepId?: LashingPreparationStepId
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
