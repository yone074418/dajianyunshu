import { describe, expect, it } from 'vitest'
import type {
  LoadingRecoveryState,
  LoadingSnapshot,
} from '../../types/loading-recovery'
import {
  canUndo,
  createLoadingRecoveryOperationLog,
  createLoadingRecoveryState,
  createSnapshot,
  preserveOperationLogs,
  pushErrorSnapshot,
  pushSnapshot,
  recoverFromError,
  resetToInitialState,
  undoLastAction,
  validateLoadingRecoveryState,
} from './loadingRecoveryRules'

function makeInitialSnapshot(): LoadingSnapshot {
  return createSnapshot('draft-001', { x: 0, y: 0, z: 0 }, 'Initial placement')
}

function makeValidSnapshot(x: number, z: number): LoadingSnapshot {
  return createSnapshot('draft-001', { x, y: 0, z }, `Moved to (${x}, ${z})`)
}

function makeErrorSnapshot(): LoadingSnapshot {
  return createSnapshot(
    'draft-001',
    { x: 8, y: 0, z: 0 },
    'Out of bounds attempt',
  )
}

function makeState(): LoadingRecoveryState {
  return createLoadingRecoveryState(
    makeInitialSnapshot(),
    'route-001',
    'attempt-001',
  )
}

describe('validateLoadingRecoveryState', () => {
  it('accepts valid state', () => {
    const state = makeState()
    const result = validateLoadingRecoveryState(state)
    expect(result.success).toBe(true)
  })

  it('rejects state with empty id', () => {
    const state = { ...makeState(), id: '' }
    const result = validateLoadingRecoveryState(state)
    expect(result.success).toBe(false)
  })

  it('rejects state with NaN cargoPosition', () => {
    const state = makeState()
    state.currentSnapshot.cargoPosition.x = NaN
    const result = validateLoadingRecoveryState(state)
    expect(result.success).toBe(false)
  })
})

describe('createSnapshot', () => {
  it('creates a snapshot with correct fields', () => {
    const snap = createSnapshot('draft-001', { x: 1, y: 0, z: 2 }, 'test move')
    expect(snap.cargoPlacementDraftId).toBe('draft-001')
    expect(snap.cargoPosition).toEqual({ x: 1, y: 0, z: 2 })
    expect(snap.reason).toBe('test move')
    expect(snap.id).toBeTruthy()
    expect(snap.createdAt).toBeTruthy()
  })
})

describe('createLoadingRecoveryState', () => {
  it('creates state with initial snapshot', () => {
    const initial = makeInitialSnapshot()
    const state = createLoadingRecoveryState(initial, 'route-001')
    expect(state.initialSnapshot.cargoPosition).toEqual(initial.cargoPosition)
    expect(state.currentSnapshot.cargoPosition).toEqual(initial.cargoPosition)
    expect(state.undoStack).toEqual([])
    expect(state.status).toBe('idle')
    expect(state.logsPreserved).toBe(true)
  })
})

describe('pushSnapshot (move creates snapshot)', () => {
  it('pushes previous snapshot to undoStack', () => {
    const state = makeState()
    const newSnap = makeValidSnapshot(1, 0)
    const newState = pushSnapshot(state, newSnap)
    expect(newState.undoStack.length).toBe(1)
    expect(newState.undoStack[0].cargoPosition).toEqual({ x: 0, y: 0, z: 0 })
    expect(newState.currentSnapshot.cargoPosition).toEqual({ x: 1, y: 0, z: 0 })
    expect(newState.status).toBe('changed')
  })

  it('undoStack grows with each move', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    state = pushSnapshot(state, makeValidSnapshot(2, 0))
    expect(state.undoStack.length).toBe(2)
  })
})

describe('pushErrorSnapshot', () => {
  it('sets error status and lastError', () => {
    const state = makeState()
    const errSnap = makeErrorSnapshot()
    const newState = pushErrorSnapshot(
      state,
      errSnap,
      'cannot_restore_invalid_snapshot',
      'Out of bounds',
    )
    expect(newState.status).toBe('error')
    expect(newState.lastError).toBeTruthy()
    expect(newState.lastError!.code).toBe('cannot_restore_invalid_snapshot')
  })
})

describe('canUndo', () => {
  it('returns false when undoStack is empty', () => {
    expect(canUndo(makeState())).toBe(false)
  })

  it('returns true when undoStack has entries', () => {
    const state = pushSnapshot(makeState(), makeValidSnapshot(1, 0))
    expect(canUndo(state)).toBe(true)
  })
})

describe('undoLastAction', () => {
  it('restores previous position', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    const { state: undone, success } = undoLastAction(state)
    expect(success).toBe(true)
    expect(undone.currentSnapshot.cargoPosition).toEqual({ x: 0, y: 0, z: 0 })
    expect(undone.undoStack.length).toBe(0)
  })

  it('fails when undoStack is empty', () => {
    const { state: result, success, error } = undoLastAction(makeState())
    expect(success).toBe(false)
    expect(error!.code).toBe('undo_stack_empty')
    expect(result.status).toBe('idle')
  })

  it('preserves initialSnapshot', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    const { state: undone } = undoLastAction(state)
    expect(undone.initialSnapshot.cargoPosition).toEqual({ x: 0, y: 0, z: 0 })
  })
})

describe('resetToInitialState', () => {
  it('restores initial position', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    state = pushSnapshot(state, makeValidSnapshot(2, 0))
    const reset = resetToInitialState(state)
    expect(reset.currentSnapshot.cargoPosition).toEqual({ x: 0, y: 0, z: 0 })
    expect(reset.status).toBe('reset')
    expect(reset.undoStack).toEqual([])
    expect(reset.lastError).toBeUndefined()
  })

  it('preserves initialSnapshot', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    const reset = resetToInitialState(state)
    expect(reset.initialSnapshot.cargoPosition).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('logs are preserved (not deleted)', () => {
    const state = makeState()
    const reset = resetToInitialState(state)
    expect(reset.logsPreserved).toBe(true)
  })
})

describe('recoverFromError', () => {
  it('recovers to lastValidSnapshot', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(1, 0))
    state = pushErrorSnapshot(
      state,
      makeErrorSnapshot(),
      'cannot_restore_invalid_snapshot',
      'Out of bounds',
    )
    const { state: recovered, success } = recoverFromError(state)
    expect(success).toBe(true)
    expect(recovered.status).toBe('recovered')
    expect(recovered.currentSnapshot.cargoPosition).toEqual({
      x: 1,
      y: 0,
      z: 0,
    })
    expect(recovered.lastError).toBeUndefined()
  })

  it('fails when no lastValidSnapshot', () => {
    const state = makeState()
    const { success, error } = recoverFromError(state)
    expect(success).toBe(false)
    expect(error!.code).toBe('recovery_target_missing')
  })

  it('recovers from out_of_bounds error', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(2, 0))
    state = pushErrorSnapshot(
      state,
      makeErrorSnapshot(),
      'cannot_restore_invalid_snapshot',
      'Out of bounds',
    )
    const { state: recovered, success } = recoverFromError(state)
    expect(success).toBe(true)
    expect(recovered.currentSnapshot.cargoPosition.x).toBe(2)
  })

  it('recovers from collision error', () => {
    let state = makeState()
    state = pushSnapshot(state, makeValidSnapshot(0, -1))
    state = pushErrorSnapshot(
      state,
      createSnapshot('draft-001', { x: 0, y: 0, z: -2.5 }, 'Collision attempt'),
      'cannot_restore_invalid_snapshot',
      'Collision with vehicle zone',
    )
    const { state: recovered, success } = recoverFromError(state)
    expect(success).toBe(true)
    expect(recovered.currentSnapshot.cargoPosition.z).toBe(-1)
  })
})

describe('createLoadingRecoveryOperationLog', () => {
  it('creates a log with all required fields', () => {
    const log = createLoadingRecoveryOperationLog(
      'undo_last_action',
      'recovery-001',
      'undo_available',
      'Undo successful',
    )
    expect(log.action).toBe('undo_last_action')
    expect(log.recoveryStateId).toBe('recovery-001')
    expect(log.resultStatus).toBe('undo_available')
    expect(log.id).toBeTruthy()
    expect(log.createdAt).toBeTruthy()
  })
})

describe('preserveOperationLogs', () => {
  it('prepends new log without deleting existing', () => {
    const log1 = createLoadingRecoveryOperationLog(
      'snapshot_created',
      'rec-001',
      'changed',
      'Moved',
    )
    const log2 = createLoadingRecoveryOperationLog(
      'undo_last_action',
      'rec-001',
      'idle',
      'Undone',
    )
    const result = preserveOperationLogs([log1], log2)
    expect(result.length).toBe(2)
    expect(result[0].action).toBe('undo_last_action')
    expect(result[1].action).toBe('snapshot_created')
  })

  it('does not delete logs on reset', () => {
    const log1 = createLoadingRecoveryOperationLog(
      'snapshot_created',
      'rec-001',
      'changed',
      'Moved',
    )
    const log2 = createLoadingRecoveryOperationLog(
      'reset_loading_step',
      'rec-001',
      'reset',
      'Reset',
    )
    const result = preserveOperationLogs([log1], log2)
    expect(result.length).toBe(2)
  })
})

describe('NaN / Infinity safety', () => {
  it('NaN position does not create valid snapshot', () => {
    const snap = createSnapshot('draft-001', { x: NaN, y: 0, z: 0 }, 'bad')
    const state = makeState()
    const validation = validateLoadingRecoveryState({
      ...state,
      currentSnapshot: snap,
    })
    expect(validation.success).toBe(false)
  })

  it('Infinity position does not create valid snapshot', () => {
    const snap = createSnapshot('draft-001', { x: Infinity, y: 0, z: 0 }, 'bad')
    const state = makeState()
    const validation = validateLoadingRecoveryState({
      ...state,
      currentSnapshot: snap,
    })
    expect(validation.success).toBe(false)
  })
})
