export type TransportPrecheckItemId =
  | 'vehicle_selection'
  | 'route_selection'
  | 'vehicle_group'
  | 'cargo_loading'
  | 'lashing'

export type TransportPrecheckItemStatus =
  | 'passed'
  | 'risk'
  | 'blocked'
  | 'missing'

export type TransportPrecheckSeverity = 'info' | 'warning' | 'blocking'

export type TransportPrecheckItem = {
  id: TransportPrecheckItemId
  title: string
  stageName: string
  sourceModule: string
  sourceRecordId?: string
  status: TransportPrecheckItemStatus
  severity: TransportPrecheckSeverity
  passed: boolean
  riskReasons: string[]
  blockedReasons: string[]
  summary: string
  returnPath?: string
  returnLabel: string
  updatedAt?: string
  teachingNote: string
}

export type TransportPrecheckReviewStatus =
  | 'ready'
  | 'ready_with_risk'
  | 'blocked'
  | 'missing'
  | 'invalid'

export type TransportPrecheckReview = {
  id: string
  attemptId?: string
  routeId?: string
  items: TransportPrecheckItem[]
  passedItems: TransportPrecheckItem[]
  riskItems: TransportPrecheckItem[]
  blockedItems: TransportPrecheckItem[]
  status: TransportPrecheckReviewStatus
  canStartTransportAnimation: boolean
  requiresStudentConfirmation: boolean
  confirmedAt?: string
  blockedReasons: Array<{
    itemId: TransportPrecheckItemId
    message: string
    returnPath?: string
  }>
  nextAction: string
  evaluatedAt: string
  engineVersion: string
}

export type TransportPrecheckOperationLog = {
  id: string
  attemptId?: string
  routeId?: string
  action:
    | 'view_transport_precheck'
    | 'collect_transport_precheck_items'
    | 'evaluate_transport_precheck'
    | 'confirm_transport_precheck'
    | 'transport_precheck_blocked'
    | 'return_to_modify_precheck_item'
    | 'precheck_risk_acknowledged'
  itemId?: TransportPrecheckItemId
  beforeValue?: string
  afterValue?: string
  result: 'success' | 'blocked' | 'failed' | 'info'
  message: string
  createdAt: string
}
