export type LoadingStepLogEventType =
  | 'loading_step_started'
  | 'cargo_move_success'
  | 'cargo_move_blocked_out_of_bounds'
  | 'cargo_move_blocked_collision'
  | 'center_offset_updated'
  | 'load_feedback_updated'
  | 'placement_tolerance_evaluated'
  | 'placement_tolerance_failed'
  | 'undo_last_action'
  | 'reset_loading_step'
  | 'recover_from_error'
  | 'final_position_confirmed'
  | 'loading_step_completed'

export type LoadingStepLogEvent = {
  id: string
  attemptId?: string
  routeId?: string
  eventType: LoadingStepLogEventType
  eventTime: string
  stepId: 'cargo_loading'
  actionLabel: string
  result: 'success' | 'blocked' | 'failed' | 'recovered' | 'info'
  cargoPosition?: {
    x: number
    y: number
    z: number
  }
  centerOffset?: {
    offsetXM: number
    offsetZM: number
    absoluteOffsetM: number
  }
  loadFeedbackSummary?: {
    maxRegionLoadT?: number
    minRegionLoadT?: number
    imbalancePercentage?: number
  }
  toleranceResult?: {
    status: 'pass' | 'pass_with_warning' | 'fail' | 'blocked'
    canContinue: boolean
  }
  message: string
  metadata?: Record<string, unknown>
}

export type LoadingStepScoringConfig = {
  baseScore: number
  maxScore: number
  minScore: number
  timeLimitSeconds: number
  overtimePenalty: number
  resetPenalty: number
  undoPenalty: number
  outOfBoundsPenalty: number
  collisionPenalty: number
  toleranceFailPenalty: number
  recoveryPenalty: number
  finalPositionRequired: boolean
  tolerancePassRequired: boolean
}

export type LoadingStepScoreStatus =
  | 'scored'
  | 'incomplete'
  | 'blocked'
  | 'invalid'

export type LoadingScoreTraceItem = {
  id: string
  category:
    | 'time'
    | 'reset'
    | 'undo'
    | 'error'
    | 'recovery'
    | 'final_position'
    | 'tolerance'
    | 'completion'
  label: string
  scoreDelta: number
  evidenceLogIds: string[]
  evidenceText: string
}

export type LoadingStepScoreInput = {
  attemptId?: string
  routeId?: string
  logs: LoadingStepLogEvent[]
  finalState: {
    finalCargoPosition?: {
      x: number
      y: number
      z: number
    }
    centerOffset?: {
      offsetXM: number
      offsetZM: number
      absoluteOffsetM: number
    }
    loadFeedback?: {
      imbalancePercentage?: number
      maxRegionLoadT?: number
      minRegionLoadT?: number
    }
    toleranceStatus?: 'pass' | 'pass_with_warning' | 'fail' | 'blocked'
    canContinue?: boolean
  }
  scoringConfig: LoadingStepScoringConfig
  source:
    | 'loading_step_logs'
    | 'cargo_placement'
    | 'center_of_gravity'
    | 'load_feedback'
    | 'placement_tolerance'
    | 'loading_recovery'
    | 'teaching_config'
}

export type LoadingStepScoreResult = {
  id: string
  attemptId?: string
  routeId?: string
  status: LoadingStepScoreStatus
  totalScore: number
  maxScore: number
  minScore: number
  durationSeconds?: number
  resetCount: number
  undoCount: number
  outOfBoundsErrorCount: number
  collisionErrorCount: number
  toleranceFailCount: number
  recoveryCount: number
  finalCargoPosition?: {
    x: number
    y: number
    z: number
  }
  finalToleranceStatus?: string
  traceItems: LoadingScoreTraceItem[]
  summary: string
  teachingNote: string
  calculatedAt: string
}

export type LoadingScoreOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_loading_score'
    | 'calculate_loading_score'
    | 'loading_score_blocked'
    | 'loading_score_incomplete'
    | 'loading_score_ready'
    | 'trace_item_opened'
  scoreResultId?: string
  resultStatus: LoadingStepScoreStatus
  message: string
  createdAt: string
}
