export type TransportFailureReasonCode =
  | 'height_clearance_failed'
  | 'circular_curve_failed'
  | 'right_angle_curve_failed'
  | 'slope_traction_failed'
  | 'bridge_capacity_failed'
  | 'axle_load_failed'
  | 'precheck_blocked'
  | 'unknown_failure'

export type TransportObstacleType =
  | 'height_limit'
  | 'circular_curve'
  | 'right_angle_curve'
  | 'slope'
  | 'bridge'
  | 'axle_load'
  | 'precheck'
  | 'unknown'

export type TransportFailureScenario = {
  id: string
  reasonCode: TransportFailureReasonCode
  obstacleType: TransportObstacleType
  routeId: string
  routeTitle?: string
  obstacleId?: string
  obstacleTitle: string
  failureTitle: string
  failureDescription: string
  position: {
    x: number
    y: number
    z: number
  }
  triggerProgress: number
  ruleSummary: {
    actualValue?: number
    requiredValue?: number
    limitValue?: number
    unit?: string
    formulaSummary?: string
  }
  animationCue:
    | 'stop_before_obstacle'
    | 'stop_inside_curve'
    | 'stop_at_curve_exit'
    | 'stall_on_slope'
    | 'stop_before_bridge'
    | 'show_generic_failure'
  returnPath: string
  returnLabel: string
  teachingNote: string
}

export type TransportFailureAnimationStatus =
  | 'idle'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'failure_triggered'
  | 'skipped'
  | 'completed'
  | 'blocked'
  | 'error'

export type TransportFailureAnimationState = {
  id: string
  attemptId?: string
  routeId: string
  failureScenarioId: string
  reasonCode: TransportFailureReasonCode
  status: TransportFailureAnimationStatus
  progress: number
  elapsedSeconds: number
  durationSeconds: number
  failureTriggeredAtProgress: number
  failureTriggered: boolean
  canPause: boolean
  canResume: boolean
  canSkip: boolean
  canEnterFailureResultPage: boolean
  startedAt?: string
  pausedAt?: string
  failureTriggeredAt?: string
  completedAt?: string
  skippedAt?: string
  blockedReason?: string
  errorMessage?: string
}

export type TransportFailureResult = {
  id: string
  attemptId?: string
  routeId: string
  status: 'failed'
  failureReasonCode: TransportFailureReasonCode
  obstacleType: TransportObstacleType
  obstacleTitle: string
  failureDescription: string
  animationOutcome: 'completed' | 'skipped'
  reachedDestination: false
  failureProgress: number
  startedAt?: string
  finishedAt: string
  elapsedSeconds?: number
  returnPath: string
  correctionSuggestion: string
  teachingNote: string
}

export type TransportFailureOperationLog = {
  id: string
  attemptId?: string
  routeId: string
  failureScenarioId?: string
  reasonCode?: TransportFailureReasonCode
  action:
    | 'view_wrong_route_failure_animation'
    | 'failure_animation_entry_blocked'
    | 'start_failure_animation'
    | 'pause_failure_animation'
    | 'resume_failure_animation'
    | 'skip_failure_animation'
    | 'failure_obstacle_reached'
    | 'transport_failure_triggered'
    | 'complete_failure_animation'
    | 'enter_failure_result_page'
    | 'return_to_modify_route'
    | 'failure_animation_error'
  statusBefore?: TransportFailureAnimationStatus
  statusAfter?: TransportFailureAnimationStatus
  progress?: number
  obstacleId?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
