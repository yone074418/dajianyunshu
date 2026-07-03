export type TransportKeyResultId =
  | 'vehicle_selection'
  | 'route_selection'
  | 'vehicle_group'
  | 'cargo_loading'
  | 'lashing'

export type TransportKeyResultStatus =
  | 'pass'
  | 'fail'
  | 'missing'
  | 'blocked'
  | 'unknown'

export type TransportKeyResult = {
  id: TransportKeyResultId
  title: string
  stageName: string
  sourceModule: string
  sourceRecordId?: string
  exists: boolean
  passed: boolean
  traceable: boolean
  status: TransportKeyResultStatus
  summary: string
  missingReason?: string
  failedReason?: string
  returnPath?: string
  updatedAt?: string
  teachingNote: string
}

export type TransportReadinessStatus =
  | 'ready'
  | 'blocked'
  | 'missing_required_result'
  | 'failed_required_result'
  | 'untraceable_result'
  | 'invalid'

export type TransportBlockedReason = {
  resultId: TransportKeyResultId
  code:
    | 'missing_result'
    | 'failed_result'
    | 'untraceable_result'
    | 'invalid_result'
    | 'source_unavailable'
  message: string
  returnPath?: string
}

export type TransportInputSummary = {
  id: string
  attemptId?: string
  routeId?: string
  keyResults: TransportKeyResult[]
  status: TransportReadinessStatus
  canEnterTransport: boolean
  blockedReasons: TransportBlockedReason[]
  nextAction: string
  evaluatedAt: string
  engineVersion: string
}

export type TransportSummaryOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_transport_input_summary'
    | 'collect_transport_key_results'
    | 'evaluate_transport_readiness'
    | 'transport_entry_blocked'
    | 'transport_entry_allowed'
    | 'return_to_fix_key_result'
  resultId?: TransportKeyResultId
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
