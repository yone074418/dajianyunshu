export type CorrectRouteTransportResult = {
  id: string
  attemptId?: string
  routeId: string
  status: 'success'
  animationOutcome: 'completed' | 'skipped'
  reachedDestination: true
  progress: 1
  startedAt?: string
  finishedAt: string
  elapsedSeconds?: number
  summary: string
  teachingNote: string
}

export type TransportResultOperationLog = {
  id: string
  attemptId?: string
  routeId: string
  action: 'view_transport_result' | 'enter_transport_result_page'
  result: 'success' | 'info'
  message: string
  createdAt: string
}
