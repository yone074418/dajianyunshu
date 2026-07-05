export type TransportAnimationStatus =
  | 'idle'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'skipped'
  | 'completed'
  | 'blocked'
  | 'error'

export type TransportAnimationPlaybackState = {
  id: string
  attemptId?: string
  routeId: string
  routeResultId?: string
  precheckReviewId?: string
  status: TransportAnimationStatus
  progress: number
  currentStageIndex: number
  currentStageId?: string
  elapsedSeconds: number
  durationSeconds: number
  playbackRate: number
  startedAt?: string
  pausedAt?: string
  completedAt?: string
  skippedAt?: string
  canPause: boolean
  canResume: boolean
  canSkip: boolean
  canEnterResultPage: boolean
  blockedReason?: string
  errorMessage?: string
}

export type TransportRouteAnimationPoint = {
  id: string
  stageId: string
  position: {
    x: number
    y: number
    z: number
  }
  speedFactor?: number
  cameraHint?: {
    x: number
    y: number
    z: number
  }
  teachingMessage?: string
}

export type TransportRouteAnimationStage = {
  id: string
  title: string
  description: string
  startProgress: number
  endProgress: number
  teachingMessage: string
}

export type CorrectRouteAnimationConfig = {
  routeId: string
  title: string
  durationSeconds: number
  points: TransportRouteAnimationPoint[]
  stages: TransportRouteAnimationStage[]
  allowPause: boolean
  allowSkip: boolean
  resultPath: string
  teachingNote: string
}

export type TransportAnimationOperationLog = {
  id: string
  attemptId?: string
  routeId: string
  action:
    | 'view_correct_route_animation'
    | 'transport_animation_entry_blocked'
    | 'start_transport_animation'
    | 'pause_transport_animation'
    | 'resume_transport_animation'
    | 'skip_transport_animation'
    | 'transport_stage_changed'
    | 'complete_transport_animation'
    | 'enter_transport_result_page'
    | 'transport_animation_error'
  statusBefore?: TransportAnimationStatus
  statusAfter?: TransportAnimationStatus
  progress?: number
  stageId?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
