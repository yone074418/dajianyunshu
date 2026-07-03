import { useMemo, useState, type CSSProperties } from 'react'
import { createDefaultInitialSnapshot } from '../../data/loading-recovery/defaultLoadingRecoveryInput'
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
} from '../../rules/loading-recovery/loadingRecoveryRules'
import type {
  LoadingRecoveryOperationLog,
  LoadingRecoveryState,
} from '../../types/loading-recovery'
import { defaultCargoPlacementInput } from '../../data/cargo-placement/defaultCargoPlacementInput'
import {
  moveCargoWithinPlacementArea,
  createCargoPlacementDraft,
} from '../../rules/cargo-placement/cargoPlacementRules'
import type {
  CargoPlacementDraft,
  CargoPlacementVector,
} from '../../types/cargo-placement'
import { calculateCenterOffset } from '../../rules/center-of-gravity/centerOfGravityRules'
import type { CenterOfGravityHintInput } from '../../types/center-of-gravity'
import { evaluateCorrectPlacementTolerance } from '../../rules/placement-tolerance/placementToleranceRules'
import type { PlacementToleranceInput } from '../../types/placement-tolerance'

const cargoInput = defaultCargoPlacementInput
const moveStepM = 1

export default function LoadingRecoveryPage() {
  const initialDraft = useMemo(() => createCargoPlacementDraft(cargoInput), [])
  const initialSnapshot = useMemo(() => createDefaultInitialSnapshot(), [])
  const [recoveryState, setRecoveryState] = useState<LoadingRecoveryState>(() =>
    createLoadingRecoveryState(initialSnapshot, 'route-demo', 'attempt-demo'),
  )
  const [draft, setDraft] = useState<CargoPlacementDraft>(initialDraft)
  const [feedback, setFeedback] = useState('Loading recovery page ready')
  const [logs, setLogs] = useState<LoadingRecoveryOperationLog[]>(() => [
    createLoadingRecoveryOperationLog(
      'view_loading_recovery',
      recoveryState.id,
      'idle',
      'Loading recovery page viewed',
      undefined,
      undefined,
      'route-demo',
    ),
  ])
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  const currentCenterOffset = useMemo(() => {
    const cogInput: CenterOfGravityHintInput = {
      cargoId: cargoInput.cargoId,
      cargoName: cargoInput.cargoName,
      cargoSizeM: cargoInput.cargoSizeM,
      cargoPosition: draft.position,
      vehicleDeck: cargoInput.vehicleDeck,
      vehicleCenter: { x: 0, y: 0, z: 0 },
      unit: 'm',
      source: 'cargo_placement_draft',
    }
    return calculateCenterOffset(cogInput)
  }, [draft.position])

  const toleranceInput: PlacementToleranceInput = useMemo(
    () => ({
      cargoPlacementDraftId: draft.id,
      cargoId: cargoInput.cargoId,
      cargoName: cargoInput.cargoName,
      cargoPosition: draft.position,
      centerOffset: currentCenterOffset,
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        maxLoadImbalancePercentage: 20,
        boundaryPolicy: 'inclusive' as const,
      },
      source: 'teaching_config' as const,
    }),
    [draft.id, draft.position, currentCenterOffset],
  )

  const toleranceResult = useMemo(
    () => evaluateCorrectPlacementTolerance(toleranceInput),
    [toleranceInput],
  )

  const moveCargo = (nextPosition: CargoPlacementVector) => {
    const previousPosition = { ...draft.position }
    const result = moveCargoWithinPlacementArea(draft, cargoInput, nextPosition)

    if (result.accepted) {
      const newSnap = createSnapshot(
        draft.id,
        result.draft.position,
        `Moved to (${result.draft.position.x}, ${result.draft.position.z})`,
        currentCenterOffset,
        toleranceResult.canContinue,
      )
      setRecoveryState((prev) => pushSnapshot(prev, newSnap))
      setDraft(result.draft)
      setFeedback(result.reason)
      const log = createLoadingRecoveryOperationLog(
        'snapshot_created',
        recoveryState.id,
        'changed',
        `Move accepted: (${previousPosition.x}, ${previousPosition.z}) → (${result.draft.position.x}, ${result.draft.position.z})`,
        undefined,
        newSnap.id,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
    } else {
      const errSnap = createSnapshot(
        draft.id,
        nextPosition,
        result.reason,
        undefined,
        false,
      )
      setRecoveryState((prev) =>
        pushErrorSnapshot(
          prev,
          errSnap,
          'cannot_restore_invalid_snapshot',
          result.reason,
        ),
      )
      setDraft(result.draft)
      setFeedback(`Error: ${result.reason}`)
      const log = createLoadingRecoveryOperationLog(
        'recovery_blocked',
        recoveryState.id,
        'error',
        `Move blocked: ${result.reason}`,
        undefined,
        errSnap.id,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
    }
  }

  const handleUndo = () => {
    const { state: newState, success, error } = undoLastAction(recoveryState)
    if (success) {
      setRecoveryState(newState)
      setDraft((d) => ({
        ...d,
        position: { ...newState.currentSnapshot.cargoPosition },
        status: 'valid',
        lastError: undefined,
        updatedAt: new Date().toISOString(),
      }))
      setFeedback('Undo successful: restored to previous position')
      const log = createLoadingRecoveryOperationLog(
        'undo_last_action',
        recoveryState.id,
        newState.status,
        'Undo: restored to previous position',
        recoveryState.currentSnapshot.id,
        newState.currentSnapshot.id,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
    } else {
      const log = createLoadingRecoveryOperationLog(
        'undo_blocked',
        recoveryState.id,
        recoveryState.status,
        `Undo blocked: ${error!.message}`,
        undefined,
        undefined,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
      setFeedback(`Cannot undo: ${error!.message}`)
    }
  }

  const handleReset = () => {
    const newState = resetToInitialState(recoveryState)
    setRecoveryState(newState)
    setDraft((d) => ({
      ...d,
      position: { ...newState.currentSnapshot.cargoPosition },
      status: 'idle',
      lastError: undefined,
      updatedAt: new Date().toISOString(),
    }))
    setFeedback('Reset to initial state')
    setShowResetConfirm(false)
    const log = createLoadingRecoveryOperationLog(
      'reset_loading_step',
      recoveryState.id,
      'reset',
      'Reset: all cargo and derived state returned to initial',
      recoveryState.currentSnapshot.id,
      newState.currentSnapshot.id,
      'route-demo',
    )
    setLogs((prev) => preserveOperationLogs(prev, log))
  }

  const handleRecover = () => {
    const { state: newState, success, error } = recoverFromError(recoveryState)
    if (success) {
      setRecoveryState(newState)
      setDraft((d) => ({
        ...d,
        position: { ...newState.currentSnapshot.cargoPosition },
        status: 'valid',
        lastError: undefined,
        updatedAt: new Date().toISOString(),
      }))
      setFeedback('Recovered to last valid position')
      const log = createLoadingRecoveryOperationLog(
        'recover_from_error',
        recoveryState.id,
        'recovered',
        'Error recovered: restored to last valid state',
        recoveryState.currentSnapshot.id,
        newState.currentSnapshot.id,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
    } else {
      const log = createLoadingRecoveryOperationLog(
        'recovery_blocked',
        recoveryState.id,
        'blocked',
        `Recovery failed: ${error!.message}`,
        undefined,
        undefined,
        'route-demo',
      )
      setLogs((prev) => preserveOperationLogs(prev, log))
      setFeedback(`Cannot recover: ${error!.message}`)
    }
  }

  const undoAvailable = canUndo(recoveryState)
  const isError = recoveryState.status === 'error'
  const hasLastValid = !!recoveryState.lastValidSnapshot

  return (
    <div data-testid="loading-recovery-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>Loading Reset, Undo & Error Recovery</h1>
          <p style={mutedTextStyle}>
            Day82: undo moves, reset to initial state, and recover from errors.
            Logs are always preserved.
          </p>
        </div>
        <div
          data-testid="recovery-status-badge"
          style={statusBadgeStyle(recoveryState.status)}
        >
          {recoveryState.status.toUpperCase()}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={leftPanelStyle}>
          <h2 style={sectionTitleStyle}>Current Position</h2>
          <div data-testid="current-position" style={positionCardStyle}>
            <span>x: {draft.position.x.toFixed(2)}</span>
            <span>y: {draft.position.y.toFixed(2)}</span>
            <span>z: {draft.position.z.toFixed(2)}</span>
          </div>

          <h2 style={sectionTitleStyle}>Initial Position</h2>
          <div data-testid="initial-position" style={positionCardStyle}>
            <span>
              x: {recoveryState.initialSnapshot.cargoPosition.x.toFixed(2)}
            </span>
            <span>
              y: {recoveryState.initialSnapshot.cargoPosition.y.toFixed(2)}
            </span>
            <span>
              z: {recoveryState.initialSnapshot.cargoPosition.z.toFixed(2)}
            </span>
          </div>

          {recoveryState.lastValidSnapshot && (
            <>
              <h2 style={sectionTitleStyle}>Last Valid Position</h2>
              <div data-testid="last-valid-position" style={positionCardStyle}>
                <span>
                  x:{' '}
                  {recoveryState.lastValidSnapshot.cargoPosition.x.toFixed(2)}
                </span>
                <span>
                  y:{' '}
                  {recoveryState.lastValidSnapshot.cargoPosition.y.toFixed(2)}
                </span>
                <span>
                  z:{' '}
                  {recoveryState.lastValidSnapshot.cargoPosition.z.toFixed(2)}
                </span>
              </div>
            </>
          )}

          <h2 style={sectionTitleStyle}>Cargo Controls</h2>
          <div style={controlsGridStyle}>
            <button
              data-testid="move-negative-x"
              onClick={() =>
                moveCargo({
                  ...draft.position,
                  x: draft.position.x - moveStepM,
                })
              }
              style={buttonStyle}
            >
              X-
            </button>
            <button
              data-testid="move-positive-x"
              onClick={() =>
                moveCargo({
                  ...draft.position,
                  x: draft.position.x + moveStepM,
                })
              }
              style={buttonStyle}
            >
              X+
            </button>
            <button
              data-testid="move-negative-z"
              onClick={() =>
                moveCargo({
                  ...draft.position,
                  z: draft.position.z - moveStepM,
                })
              }
              style={buttonStyle}
            >
              Z-
            </button>
            <button
              data-testid="move-positive-z"
              onClick={() =>
                moveCargo({
                  ...draft.position,
                  z: draft.position.z + moveStepM,
                })
              }
              style={buttonStyle}
            >
              Z+
            </button>
            <button
              data-testid="test-out-of-bounds"
              onClick={() => moveCargo({ ...draft.position, x: 8 })}
              style={warningButtonStyle}
            >
              Test OOB
            </button>
            <button
              data-testid="test-collision"
              onClick={() =>
                moveCargo({ ...draft.position, z: draft.position.z - 3 })
              }
              style={warningButtonStyle}
            >
              Test Collision
            </button>
          </div>

          <div data-testid="feedback-message" style={feedbackStyle}>
            {feedback}
          </div>

          {recoveryState.lastError && (
            <div data-testid="error-banner" style={errorBannerStyle}>
              <strong>Error: </strong>
              {recoveryState.lastError.message}
            </div>
          )}
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>Recovery Controls</h2>

          <div data-testid="undo-section" style={controlSectionStyle}>
            <button
              data-testid="undo-button"
              disabled={!undoAvailable}
              onClick={handleUndo}
              style={undoAvailable ? undoButtonStyle : disabledButtonStyle}
            >
              Undo Last Move
            </button>
            <span data-testid="undo-status" style={undoStatusStyle}>
              {undoAvailable
                ? `${recoveryState.undoStack.length} action(s) can be undone`
                : 'No actions to undo'}
            </span>
          </div>

          <div data-testid="reset-section" style={controlSectionStyle}>
            {!showResetConfirm ? (
              <button
                data-testid="reset-button"
                onClick={() => setShowResetConfirm(true)}
                style={resetButtonStyle}
              >
                Reset to Initial State
              </button>
            ) : (
              <div data-testid="reset-confirm" style={confirmBoxStyle}>
                <p
                  style={{
                    margin: '0 0 8px',
                    fontSize: '13px',
                    color: '#c62828',
                  }}
                >
                  Confirm reset? All positions will return to initial. Logs will
                  be preserved.
                </p>
                <button
                  data-testid="reset-confirm-yes"
                  onClick={handleReset}
                  style={confirmYesButtonStyle}
                >
                  Yes, Reset
                </button>
                <button
                  data-testid="reset-confirm-no"
                  onClick={() => setShowResetConfirm(false)}
                  style={confirmNoButtonStyle}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {isError && (
            <div data-testid="recovery-section" style={controlSectionStyle}>
              <button
                data-testid="recover-button"
                disabled={!hasLastValid}
                onClick={handleRecover}
                style={hasLastValid ? recoverButtonStyle : disabledButtonStyle}
              >
                Recover to Last Valid State
              </button>
              {!hasLastValid && (
                <span
                  data-testid="recovery-blocked-reason"
                  style={errorTextStyle}
                >
                  No valid state to recover to
                </span>
              )}
            </div>
          )}

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Log Preservation</h3>
            <p data-testid="log-preservation-notice" style={infoTextStyle}>
              Operation logs are always preserved. Undo, reset, and recovery do
              not delete any log entries.
            </p>
          </div>

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Teaching Scope</h3>
            <p style={infoTextStyle}>
              Day82 implements undo, reset, and error recovery only. Day83 step
              logging and scoring is not implemented. Day84 weekly module
              acceptance is not implemented.
            </p>
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Operation Log</h3>
            <ol data-testid="operation-log" style={logListStyle}>
              {logs.map((log) => (
                <li key={log.id}>
                  <strong>{log.action}</strong>: {log.message}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </main>
    </div>
  )
}

const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '1200px',
  margin: '0 auto',
}

const headerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '16px',
  alignItems: 'flex-start',
  marginBottom: '20px',
}

const mutedTextStyle: CSSProperties = {
  color: '#5e6670',
  fontSize: '14px',
  marginTop: '8px',
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 360px',
  gap: '20px',
  alignItems: 'start',
}

const leftPanelStyle: CSSProperties = { minWidth: 0 }

const sectionTitleStyle: CSSProperties = {
  fontSize: '18px',
  margin: '20px 0 12px',
  color: '#263238',
}

const panelStyle: CSSProperties = {
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  padding: '16px',
  background: '#fff',
}

const panelTitleStyle: CSSProperties = {
  fontSize: '18px',
  margin: '0 0 12px',
}

const positionCardStyle: CSSProperties = {
  display: 'flex',
  gap: '16px',
  padding: '10px 12px',
  background: '#f7faf9',
  border: '1px solid #e0e4e6',
  borderRadius: '6px',
  fontSize: '14px',
}

const controlsGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '8px',
}

const buttonStyle: CSSProperties = {
  padding: '9px 10px',
  border: '1px solid #315d58',
  borderRadius: '6px',
  background: '#fff',
  color: '#315d58',
  cursor: 'pointer',
  fontWeight: 700,
}

const warningButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#a95e16',
  color: '#7a3e00',
}

const undoButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#1565c0',
  color: '#1565c0',
  width: '100%',
}

const resetButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#c62828',
  color: '#c62828',
  width: '100%',
}

const recoverButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#2e7d32',
  color: '#2e7d32',
  width: '100%',
}

const disabledButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#bdbdbd',
  color: '#9e9e9e',
  cursor: 'not-allowed',
  width: '100%',
}

const feedbackStyle: CSSProperties = {
  marginTop: '14px',
  padding: '10px',
  borderRadius: '6px',
  background: '#f3f6f8',
  fontSize: '13px',
}

const errorBannerStyle: CSSProperties = {
  marginTop: '10px',
  padding: '10px',
  borderRadius: '6px',
  background: '#ffebee',
  border: '1px solid #ef9a9a',
  fontSize: '13px',
  color: '#c62828',
}

const controlSectionStyle: CSSProperties = {
  marginBottom: '12px',
}

const undoStatusStyle: CSSProperties = {
  display: 'block',
  fontSize: '12px',
  color: '#5e6670',
  marginTop: '4px',
}

const confirmBoxStyle: CSSProperties = {
  padding: '12px',
  background: '#fff3e0',
  border: '1px solid #ffcc80',
  borderRadius: '6px',
}

const confirmYesButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#c62828',
  background: '#c62828',
  color: '#fff',
  marginRight: '8px',
}

const confirmNoButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#6b7280',
  color: '#374151',
}

const infoBlockStyle: CSSProperties = {
  marginTop: '16px',
  paddingTop: '12px',
  borderTop: '1px solid #e5eaec',
}

const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
}

const infoTextStyle: CSSProperties = {
  margin: 0,
  fontSize: '12px',
  color: '#4c5962',
}

const errorTextStyle: CSSProperties = {
  display: 'block',
  fontSize: '12px',
  color: '#c62828',
  marginTop: '4px',
}

const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '12px',
}

function statusBadgeStyle(status: string): CSSProperties {
  const bg =
    status === 'idle'
      ? '#eceff1'
      : status === 'changed'
        ? '#e3f2fd'
        : status === 'error'
          ? '#ffebee'
          : status === 'undo_available'
            ? '#e8f5e9'
            : status === 'reset'
              ? '#fff3e0'
              : status === 'recovered'
                ? '#e8f5e9'
                : '#eceff1'
  const color =
    status === 'idle'
      ? '#546e7a'
      : status === 'changed'
        ? '#1565c0'
        : status === 'error'
          ? '#c62828'
          : status === 'undo_available'
            ? '#2e7d32'
            : status === 'reset'
              ? '#e65100'
              : status === 'recovered'
                ? '#2e7d32'
                : '#546e7a'
  return {
    padding: '8px 16px',
    borderRadius: '6px',
    fontWeight: 700,
    fontSize: '14px',
    background: bg,
    color,
    border: `1px solid ${color}`,
  }
}
