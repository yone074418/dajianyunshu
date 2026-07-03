import { useMemo, useState, type CSSProperties } from 'react'
import { defaultCargoPlacementInput } from '../../data/cargo-placement/defaultCargoPlacementInput'
import {
  createCargoPlacementDraft,
  createCargoPlacementOperationLog,
  createCargoPlacementViewLog,
  moveCargoWithinPlacementArea,
  resetCargoPlacement,
} from '../../rules/cargo-placement/cargoPlacementRules'
import type {
  CargoPlacementDraft,
  CargoPlacementMoveResult,
  CargoPlacementOperationLog,
  CargoPlacementVector,
} from '../../types/cargo-placement'

const input = defaultCargoPlacementInput
const sceneScale = 24
const sceneWidth = input.vehicleDeck.deckLengthM * sceneScale
const sceneHeight = input.vehicleDeck.deckWidthM * sceneScale
const moveStepM = 1

export default function CargoPlacementPage() {
  const initialDraft = useMemo(() => createCargoPlacementDraft(input), [])
  const [draft, setDraft] = useState<CargoPlacementDraft>(initialDraft)
  const [feedback, setFeedback] = useState('Day78 placement scene ready')
  const [logs, setLogs] = useState<CargoPlacementOperationLog[]>(() => [
    createCargoPlacementViewLog(initialDraft),
  ])

  const appendMove = (result: CargoPlacementMoveResult) => {
    const action = result.accepted
      ? 'move_cargo'
      : result.draft.status === 'out_of_bounds'
        ? 'move_blocked_out_of_bounds'
        : result.draft.status === 'collision_blocked'
          ? 'move_blocked_collision'
          : 'placement_blocked'
    setDraft(result.draft)
    setFeedback(result.reason)
    setLogs((current) => [
      createCargoPlacementOperationLog(action, result),
      ...current,
    ])
  }

  const moveCargo = (nextPosition: CargoPlacementVector) => {
    appendMove(moveCargoWithinPlacementArea(draft, input, nextPosition))
  }

  const resetCargo = () => {
    const previousPosition = draft.position
    const resetDraft = resetCargoPlacement(draft, input)
    setDraft(resetDraft)
    setFeedback('Cargo position reset to initial position')
    setLogs((current) => [
      createCargoPlacementOperationLog('reset_cargo_position', {
        accepted: true,
        draft: resetDraft,
        previousPosition,
        attemptedPosition: resetDraft.position,
        reason: 'Reset to initial position',
        feedbackType: 'success',
      }),
      ...current,
    ])
  }

  return (
    <div data-testid="cargo-placement-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>Cargo Placement Controls</h1>
          <p style={mutedTextStyle}>
            Day78 implements only cargo placement scene controls, allowed-area
            limits and vehicle collision feedback.
          </p>
        </div>
        <div data-testid="cargo-position-readout" style={readoutStyle}>
          x: {draft.position.x.toFixed(2)} | y: {draft.position.y.toFixed(2)} |
          z: {draft.position.z.toFixed(2)}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={scenePanelStyle}>
          <div data-testid="cargo-placement-canvas" style={canvasStyle}>
            <div
              data-testid="cargo-placement-vehicle-deck"
              style={{
                ...vehicleDeckStyle,
                width: `${sceneWidth}px`,
                height: `${sceneHeight}px`,
              }}
            />
            <div
              data-testid="cargo-placement-allowed-area"
              style={rectToStyle(
                input.allowedArea.minX,
                input.allowedArea.maxX,
                input.allowedArea.minZ,
                input.allowedArea.maxZ,
                allowedAreaStyle,
              )}
            />
            {input.vehicleCollisionBoxes.map((box) => (
              <div
                key={box.id}
                data-testid={`collision-box-${box.id}`}
                style={rectToStyle(
                  box.minX,
                  box.maxX,
                  box.minZ,
                  box.maxZ,
                  forbiddenAreaStyle,
                )}
                title={box.label}
              />
            ))}
            <div
              data-testid="cargo-placement-cargo"
              style={cargoToStyle(draft.position, draft.status)}
              title={input.cargoName}
            >
              Cargo
            </div>
          </div>
          <div style={legendStyle}>
            <span style={{ ...legendSwatchStyle, background: '#d8efe3' }} />
            allowed area
            <span style={{ ...legendSwatchStyle, background: '#f5b7aa' }} />
            forbidden vehicle zone
            <span style={{ ...legendSwatchStyle, background: '#537f7a' }} />
            cargo footprint
          </div>
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>Controls</h2>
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
              data-testid="move-outside-allowed-area"
              onClick={() => moveCargo({ ...draft.position, x: 8 })}
              style={warningButtonStyle}
            >
              Test boundary
            </button>
            <button
              data-testid="reset-cargo-placement"
              onClick={resetCargo}
              style={secondaryButtonStyle}
            >
              Reset
            </button>
          </div>

          <div data-testid="cargo-placement-feedback" style={feedbackStyle}>
            {feedback}
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Teaching scope</h3>
            <p>Day79 center-of-gravity hints are not implemented.</p>
            <p>Day80 load feedback is not implemented.</p>
            <p>Day81 final correctness judgement is not implemented.</p>
          </section>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Operation log</h3>
            <ol
              data-testid="cargo-placement-operation-log"
              style={logListStyle}
            >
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

function rectToStyle(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  base: CSSProperties,
): CSSProperties {
  return {
    ...base,
    left: `${sceneWidth / 2 + minX * sceneScale}px`,
    top: `${sceneHeight / 2 + minZ * sceneScale}px`,
    width: `${(maxX - minX) * sceneScale}px`,
    height: `${(maxZ - minZ) * sceneScale}px`,
  }
}

function cargoToStyle(
  position: CargoPlacementVector,
  status: CargoPlacementDraft['status'],
): CSSProperties {
  const width = input.cargoSizeM.length * sceneScale
  const height = input.cargoSizeM.width * sceneScale
  return {
    ...cargoStyle,
    width: `${width}px`,
    height: `${height}px`,
    left: `${sceneWidth / 2 + position.x * sceneScale - width / 2}px`,
    top: `${sceneHeight / 2 + position.z * sceneScale - height / 2}px`,
    borderColor:
      status === 'out_of_bounds' || status === 'collision_blocked'
        ? '#c0392b'
        : '#315d58',
  }
}

const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '1120px',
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

const readoutStyle: CSSProperties = {
  padding: '10px 12px',
  border: '1px solid #cfd8dc',
  borderRadius: '6px',
  background: '#f7faf9',
  fontSize: '14px',
  minWidth: '220px',
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const scenePanelStyle: CSSProperties = {
  minWidth: 0,
}

const canvasStyle: CSSProperties = {
  position: 'relative',
  width: `${sceneWidth}px`,
  height: `${sceneHeight}px`,
  maxWidth: '100%',
  overflow: 'hidden',
  border: '1px solid #b8c3c7',
  borderRadius: '8px',
  background: '#eef3f2',
}

const vehicleDeckStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: '#eef1f4',
}

const allowedAreaStyle: CSSProperties = {
  position: 'absolute',
  background: '#d8efe3',
  border: '2px solid #4b9b70',
  boxSizing: 'border-box',
}

const forbiddenAreaStyle: CSSProperties = {
  position: 'absolute',
  background: '#f5b7aa',
  border: '2px solid #c0392b',
  boxSizing: 'border-box',
  opacity: 0.85,
}

const cargoStyle: CSSProperties = {
  position: 'absolute',
  display: 'grid',
  placeItems: 'center',
  background: '#537f7a',
  color: '#fff',
  border: '3px solid #315d58',
  boxSizing: 'border-box',
  fontSize: '13px',
  fontWeight: 700,
}

const legendStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px 12px',
  alignItems: 'center',
  fontSize: '12px',
  color: '#53606a',
  marginTop: '10px',
}

const legendSwatchStyle: CSSProperties = {
  display: 'inline-block',
  width: '18px',
  height: '10px',
  border: '1px solid #80919a',
}

const panelStyle: CSSProperties = {
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  padding: '16px',
  background: '#fff',
}

const panelTitleStyle: CSSProperties = {
  fontSize: '20px',
  margin: '0 0 12px',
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

const secondaryButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#6b7280',
  color: '#374151',
}

const feedbackStyle: CSSProperties = {
  marginTop: '14px',
  padding: '10px',
  borderRadius: '6px',
  background: '#f3f6f8',
  fontSize: '13px',
}

const infoBlockStyle: CSSProperties = {
  marginTop: '16px',
  paddingTop: '12px',
  borderTop: '1px solid #e5eaec',
  fontSize: '12px',
  color: '#4c5962',
}

const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
}

const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
}
