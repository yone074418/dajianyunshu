import { loadingRecoveryStateSchema } from '../../schemas/loading-recovery'
import type {
  LoadingRecoveryError,
  LoadingRecoveryOperationLog,
  LoadingRecoveryState,
  LoadingRecoveryStatus,
  LoadingRecoveryValidationResult,
  LoadingSnapshot,
} from '../../types/loading-recovery'

const now = () => new Date().toISOString()

export function validateLoadingRecoveryState(
  input: unknown,
): LoadingRecoveryValidationResult {
  const parsed = loadingRecoveryStateSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data }
}

export function createSnapshot(
  cargoPlacementDraftId: string,
  cargoPosition: LoadingSnapshot['cargoPosition'],
  reason: string,
  centerOffset?: LoadingSnapshot['centerOffset'],
  canContinue?: boolean,
): LoadingSnapshot {
  return {
    id: `snapshot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cargoPlacementDraftId,
    cargoPosition: { ...cargoPosition },
    centerOffset: centerOffset ? { ...centerOffset } : undefined,
    canContinue,
    reason,
    createdAt: now(),
  }
}

export function createLoadingRecoveryState(
  initialSnapshot: LoadingSnapshot,
  routeId?: string,
  attemptId?: string,
): LoadingRecoveryState {
  const timestamp = now()
  return {
    id: `recovery-${Date.now()}`,
    routeId,
    attemptId,
    initialSnapshot: { ...initialSnapshot },
    currentSnapshot: { ...initialSnapshot },
    lastValidSnapshot: undefined,
    undoStack: [],
    status: 'idle',
    logsPreserved: true,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export function pushSnapshot(
  state: LoadingRecoveryState,
  newSnapshot: LoadingSnapshot,
): LoadingRecoveryState {
  const previousSnapshot = { ...state.currentSnapshot }
  const newUndoStack = [...state.undoStack, previousSnapshot]

  return {
    ...state,
    currentSnapshot: newSnapshot,
    lastValidSnapshot: { ...newSnapshot },
    undoStack: newUndoStack,
    status: 'changed',
    lastError: undefined,
    updatedAt: now(),
  }
}

export function pushErrorSnapshot(
  state: LoadingRecoveryState,
  errorSnapshot: LoadingSnapshot,
  errorCode: LoadingRecoveryError['code'],
  errorMessage: string,
): LoadingRecoveryState {
  return {
    ...state,
    currentSnapshot: errorSnapshot,
    status: 'error',
    lastError: {
      code: errorCode,
      message: errorMessage,
      createdAt: now(),
    },
    updatedAt: now(),
  }
}

export function canUndo(state: LoadingRecoveryState): boolean {
  return state.undoStack.length > 0
}

export function undoLastAction(state: LoadingRecoveryState): {
  state: LoadingRecoveryState
  success: boolean
  error?: LoadingRecoveryError
} {
  if (state.undoStack.length === 0) {
    return {
      state,
      success: false,
      error: {
        code: 'undo_stack_empty',
        message: '没有可撤销的操作',
        createdAt: now(),
      },
    }
  }

  const newStack = [...state.undoStack]
  const previousSnapshot = newStack.pop()!

  return {
    state: {
      ...state,
      currentSnapshot: { ...previousSnapshot },
      lastValidSnapshot:
        newStack.length > 0 ? { ...newStack[newStack.length - 1] } : undefined,
      undoStack: newStack,
      status: newStack.length > 0 ? 'undo_available' : 'idle',
      lastError: undefined,
      updatedAt: now(),
    },
    success: true,
  }
}

export function resetToInitialState(
  state: LoadingRecoveryState,
): LoadingRecoveryState {
  return {
    ...state,
    currentSnapshot: { ...state.initialSnapshot },
    lastValidSnapshot: undefined,
    undoStack: [],
    status: 'reset',
    lastError: undefined,
    updatedAt: now(),
  }
}

export function recoverFromError(state: LoadingRecoveryState): {
  state: LoadingRecoveryState
  success: boolean
  error?: LoadingRecoveryError
} {
  if (!state.lastValidSnapshot) {
    return {
      state,
      success: false,
      error: {
        code: 'recovery_target_missing',
        message: '没有可恢复的合法状态快照',
        createdAt: now(),
      },
    }
  }

  return {
    state: {
      ...state,
      currentSnapshot: { ...state.lastValidSnapshot },
      status: 'recovered',
      lastError: undefined,
      updatedAt: now(),
    },
    success: true,
  }
}

export function createLoadingRecoveryOperationLog(
  action: LoadingRecoveryOperationLog['action'],
  recoveryStateId: string,
  resultStatus: LoadingRecoveryStatus,
  message: string,
  beforeSnapshotId?: string,
  afterSnapshotId?: string,
  routeId?: string,
): LoadingRecoveryOperationLog {
  return {
    id: `log-${recoveryStateId}-${action}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recoveryStateId,
    routeId,
    action,
    beforeSnapshotId,
    afterSnapshotId,
    resultStatus,
    message,
    createdAt: now(),
  }
}

export function preserveOperationLogs(
  existingLogs: LoadingRecoveryOperationLog[],
  newLog: LoadingRecoveryOperationLog,
): LoadingRecoveryOperationLog[] {
  return [newLog, ...existingLogs]
}
