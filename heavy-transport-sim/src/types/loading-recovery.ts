export type LoadingRecoveryStatus =
  | 'idle'
  | 'changed'
  | 'error'
  | 'undo_available'
  | 'reset'
  | 'recovered'
  | 'blocked'

export type LoadingSnapshot = {
  id: string
  cargoPlacementDraftId: string
  cargoPosition: {
    x: number
    y: number
    z: number
  }
  centerOffset?: {
    offsetXM: number
    offsetZM: number
    absoluteOffsetM: number
  }
  canContinue?: boolean
  reason: string
  createdAt: string
}

export type LoadingRecoveryError = {
  code:
    | 'missing_initial_snapshot'
    | 'missing_current_snapshot'
    | 'undo_stack_empty'
    | 'reset_not_available'
    | 'recovery_target_missing'
    | 'cannot_restore_invalid_snapshot'
    | 'derived_state_recalculation_failed'
  message: string
  createdAt: string
}

export type LoadingRecoveryState = {
  id: string
  routeId?: string
  attemptId?: string
  initialSnapshot: LoadingSnapshot
  currentSnapshot: LoadingSnapshot
  lastValidSnapshot?: LoadingSnapshot
  undoStack: LoadingSnapshot[]
  status: LoadingRecoveryStatus
  lastError?: LoadingRecoveryError
  logsPreserved: boolean
  createdAt: string
  updatedAt: string
}

export type LoadingRecoveryOperationLog = {
  id: string
  recoveryStateId: string
  routeId?: string
  action:
    | 'view_loading_recovery'
    | 'snapshot_created'
    | 'undo_last_action'
    | 'reset_loading_step'
    | 'recover_from_error'
    | 'restore_last_valid_state'
    | 'recalculate_derived_state'
    | 'undo_blocked'
    | 'reset_blocked'
    | 'recovery_blocked'
  beforeSnapshotId?: string
  afterSnapshotId?: string
  resultStatus: LoadingRecoveryStatus
  message: string
  createdAt: string
}

export type LoadingRecoveryValidationResult =
  | { success: true; data: LoadingRecoveryState }
  | { success: false; errors: string[] }
