import { useMemo, useState, useCallback, type CSSProperties } from 'react'
import { defaultCargoPlacementInput } from '../../data/cargo-placement/defaultCargoPlacementInput'
import { defaultCenterOfGravityInput } from '../../data/center-of-gravity/defaultCenterOfGravityInput'
import {
  createCargoPlacementDraft,
  createCargoPlacementOperationLog,
  createCargoPlacementViewLog,
  moveCargoWithinPlacementArea,
  resetCargoPlacement,
} from '../../rules/cargo-placement/cargoPlacementRules'
import {
  calculateCenterOfGravityHint,
  createCenterOfGravityOperationLog,
} from '../../rules/center-of-gravity/centerOfGravityRules'
import type {
  CargoPlacementDraft,
  CargoPlacementMoveResult,
  CargoPlacementOperationLog,
  CargoPlacementVector,
} from '../../types/cargo-placement'
import type {
  CenterOfGravityHintInput,
  CenterOfGravityHintResult,
  CenterOfGravityOperationLog,
} from '../../types/center-of-gravity'

const placementInput = defaultCargoPlacementInput
const cogInput = defaultCenterOfGravityInput
const sceneScale = 24
const sceneWidth = placementInput.vehicleDeck.deckLengthM * sceneScale
const sceneHeight = placementInput.vehicleDeck.deckWidthM * sceneScale
const moveStepM = 1

function buildCogInput(
  cargoPosition: CargoPlacementVector,
  unit: 'm' | 'cm',
): CenterOfGravityHintInput {
  return {
    ...cogInput,
    cargoPosition,
    unit,
    source: 'cargo_placement_draft',
  }
}

export default function CenterOfGravityPage() {
  const initialDraft = useMemo(
    () => createCargoPlacementDraft(placementInput),
    [],
  )
  const [draft, setDraft] = useState<CargoPlacementDraft>(initialDraft)
  const [unit, setUnit] = useState<'m' | 'cm'>('m')
  const [feedback, setFeedback] = useState('Day79 center-of-gravity hint ready')
  const [placementLogs, setPlacementLogs] = useState<
    CargoPlacementOperationLog[]
  >(() => [createCargoPlacementViewLog(initialDraft)])
  const [cogLogs, setCogLogs] = useState<CenterOfGravityOperationLog[]>(() => {
    const hint = calculateCenterOfGravityHint(
      buildCogInput(initialDraft.position, unit),
    )
    return [
      createCenterOfGravityOperationLog(
        'view_center_of_gravity_hint',
        initialDraft.id,
        hint,
      ),
    ]
  })

  const cogResult: CenterOfGravityHintResult = useMemo(
    () => calculateCenterOfGravityHint(buildCogInput(draft.position, unit)),
    [draft.position, unit],
  )

  const appendMove = useCallback(
    (result: CargoPlacementMoveResult) => {
      const action = result.accepted
        ? 'move_cargo'
        : result.draft.status === 'out_of_bounds'
          ? 'move_blocked_out_of_bounds'
          : result.draft.status === 'collision_blocked'
            ? 'move_blocked_collision'
            : 'placement_blocked'
      setDraft(result.draft)
      setFeedback(result.reason)
      setPlacementLogs((current) => [
        createCargoPlacementOperationLog(action, result),
        ...current,
      ])

      if (result.accepted) {
        const newHint = calculateCenterOfGravityHint(
          buildCogInput(result.draft.position, unit),
        )
        setCogLogs((current) => [
          createCenterOfGravityOperationLog(
            'cargo_position_changed_offset_updated',
            result.draft.id,
            newHint,
            JSON.stringify(result.previousPosition),
            JSON.stringify(result.draft.position),
          ),
          ...current,
        ])
      }
    },
    [unit],
  )

  const moveCargo = useCallback(
    (nextPosition: CargoPlacementVector) => {
      appendMove(
        moveCargoWithinPlacementArea(draft, placementInput, nextPosition),
      )
    },
    [draft, appendMove],
  )

  const resetCargo = useCallback(() => {
    const previousPosition = draft.position
    const resetDraft = resetCargoPlacement(draft, placementInput)
    setDraft(resetDraft)
    setFeedback('Cargo position reset to initial position')
    setPlacementLogs((current) => [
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

    const resetHint = calculateCenterOfGravityHint(
      buildCogInput(resetDraft.position, unit),
    )
    setCogLogs((current) => [
      createCenterOfGravityOperationLog(
        'reset_position_offset_updated',
        resetDraft.id,
        resetHint,
        JSON.stringify(previousPosition),
        JSON.stringify(resetDraft.position),
      ),
      ...current,
    ])
  }, [draft, unit])

  const toggleUnit = useCallback(() => {
    setUnit((prev) => (prev === 'm' ? 'cm' : 'm'))
  }, [])

  return (
    <div data-testid="center-of-gravity-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>重心与车组中心位置提示</h1>
          <p style={mutedTextStyle}>
            Day79 实现重心与车组中心位置提示。偏移量实时显示且单位明确。
          </p>
        </div>
        <div data-testid="cargo-position-readout" style={readoutStyle}>
          货物位置: x={draft.position.x.toFixed(2)}, z=
          {draft.position.z.toFixed(2)}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={scenePanelStyle}>
          <div data-testid="cog-canvas" style={canvasStyle}>
            <div
              data-testid="vehicle-deck"
              style={{
                ...vehicleDeckStyle,
                width: `${sceneWidth}px`,
                height: `${sceneHeight}px`,
              }}
            />
            <div
              data-testid="allowed-area"
              style={rectToStyle(
                placementInput.allowedArea.minX,
                placementInput.allowedArea.maxX,
                placementInput.allowedArea.minZ,
                placementInput.allowedArea.maxZ,
                allowedAreaStyle,
              )}
            />
            {placementInput.vehicleCollisionBoxes.map((box) => (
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
            {/* Vehicle center marker */}
            <div
              data-testid="vehicle-center-marker"
              style={pointToStyle(
                cogResult.vehicleCenter.x,
                cogResult.vehicleCenter.z,
                '#1565c0',
              )}
              title="车组中心"
            />
            {/* Cargo center marker */}
            <div
              data-testid="cargo-center-marker"
              style={pointToStyle(
                cogResult.cargoCenter.x,
                cogResult.cargoCenter.z,
                '#c62828',
              )}
              title="货物重心"
            />
            {/* Offset arrow line */}
            <svg
              data-testid="offset-arrow"
              style={svgOverlayStyle}
              viewBox={`0 0 ${sceneWidth} ${sceneHeight}`}
            >
              <line
                x1={sceneWidth / 2 + cogResult.vehicleCenter.x * sceneScale}
                y1={sceneHeight / 2 + cogResult.vehicleCenter.z * sceneScale}
                x2={sceneWidth / 2 + cogResult.cargoCenter.x * sceneScale}
                y2={sceneHeight / 2 + cogResult.cargoCenter.z * sceneScale}
                stroke={cogResult.status === 'centered' ? '#4caf50' : '#e65100'}
                strokeWidth={3}
                strokeDasharray={
                  cogResult.status === 'centered' ? '4,4' : 'none'
                }
              />
            </svg>
            {/* Cargo footprint */}
            <div
              data-testid="cargo-footprint"
              style={cargoToStyle(draft.position, draft.status)}
              title={placementInput.cargoName}
            >
              Cargo
            </div>
          </div>
          <div style={legendStyle}>
            <span style={{ ...legendSwatchStyle, background: '#d8efe3' }} />
            允许区域
            <span style={{ ...legendSwatchStyle, background: '#f5b7aa' }} />
            禁止区域
            <span style={{ ...legendSwatchStyle, background: '#1565c0' }} />
            车组中心
            <span style={{ ...legendSwatchStyle, background: '#c62828' }} />
            货物重心
          </div>
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>偏移信息</h2>

          <div data-testid="offset-readout" style={offsetReadoutStyle}>
            <div style={offsetRowStyle}>
              <span style={offsetLabelStyle}>横向偏移:</span>
              <span data-testid="offset-x-value" style={offsetValueStyle}>
                {cogResult.offsetXText}
              </span>
            </div>
            <div style={offsetRowStyle}>
              <span style={offsetLabelStyle}>纵向偏移:</span>
              <span data-testid="offset-z-value" style={offsetValueStyle}>
                {cogResult.offsetZText}
              </span>
            </div>
            <div style={offsetRowStyle}>
              <span style={offsetLabelStyle}>总偏移:</span>
              <span
                data-testid="offset-absolute-value"
                style={offsetValueStyle}
              >
                {cogResult.absoluteOffsetText}
              </span>
            </div>
            <div style={offsetRowStyle}>
              <span style={offsetLabelStyle}>方向:</span>
              <span
                data-testid="offset-direction"
                style={{
                  ...offsetValueStyle,
                  color:
                    cogResult.direction === 'centered' ? '#2e7d32' : '#e65100',
                  fontWeight: 700,
                }}
              >
                {cogResult.directionText}
              </span>
            </div>
          </div>

          <div data-testid="offset-visual-hint" style={visualHintStyle}>
            {cogResult.visualHint.label}
          </div>

          <div style={controlsSectionStyle}>
            <h3 style={smallTitleStyle}>控制</h3>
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
                data-testid="reset-cargo"
                onClick={resetCargo}
                style={secondaryButtonStyle}
              >
                重置
              </button>
              <button
                data-testid="toggle-unit"
                onClick={toggleUnit}
                style={secondaryButtonStyle}
              >
                单位: {unit}
              </button>
            </div>
          </div>

          <div data-testid="feedback" style={feedbackStyle}>
            {feedback}
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>坐标系说明</h3>
            <p style={infoTextStyle}>
              X 为横向，正值表示右偏；Z 为纵向，正值表示后偏。偏移量= 货物位置 -
              车组中心。
            </p>
          </section>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>教学范围</h3>
            <p style={infoTextStyle}>Day80 液压表或载荷反馈未实现。</p>
            <p style={infoTextStyle}>Day81 正确放置判定与容差未实现。</p>
          </section>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="operation-log" style={logListStyle}>
              {[...cogLogs, ...placementLogs]
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
                )
                .slice(0, 10)
                .map((log) => (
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

function pointToStyle(x: number, z: number, color: string): CSSProperties {
  return {
    position: 'absolute',
    left: `${sceneWidth / 2 + x * sceneScale - 6}px`,
    top: `${sceneHeight / 2 + z * sceneScale - 6}px`,
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: color,
    border: '2px solid #fff',
    zIndex: 10,
    boxShadow: `0 0 4px ${color}`,
  }
}

function cargoToStyle(
  position: CargoPlacementVector,
  status: CargoPlacementDraft['status'],
): CSSProperties {
  const width = placementInput.cargoSizeM.length * sceneScale
  const height = placementInput.cargoSizeM.width * sceneScale
  return {
    position: 'absolute',
    display: 'grid',
    placeItems: 'center',
    background:
      status === 'out_of_bounds' || status === 'collision_blocked'
        ? '#ef9a9a'
        : '#a5d6a7',
    color: '#333',
    border: `3px solid ${
      status === 'out_of_bounds' || status === 'collision_blocked'
        ? '#c62828'
        : '#2e7d32'
    }`,
    boxSizing: 'border-box',
    fontSize: '12px',
    fontWeight: 700,
    width: `${width}px`,
    height: `${height}px`,
    left: `${sceneWidth / 2 + position.x * sceneScale - width / 2}px`,
    top: `${sceneHeight / 2 + position.z * sceneScale - height / 2}px`,
    opacity: 0.8,
  }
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
const readoutStyle: CSSProperties = {
  padding: '10px 12px',
  border: '1px solid #cfd8dc',
  borderRadius: '6px',
  background: '#f7faf9',
  fontSize: '14px',
  minWidth: '200px',
}
const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 340px',
  gap: '20px',
}
const scenePanelStyle: CSSProperties = { minWidth: 0 }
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
const svgOverlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  zIndex: 5,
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
const offsetReadoutStyle: CSSProperties = {
  background: '#f5f7f9',
  borderRadius: '6px',
  padding: '12px',
  marginBottom: '12px',
}
const offsetRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginBottom: '6px',
  fontSize: '14px',
}
const offsetLabelStyle: CSSProperties = { color: '#546e7a' }
const offsetValueStyle: CSSProperties = { fontWeight: 600, color: '#263238' }
const visualHintStyle: CSSProperties = {
  padding: '10px',
  background: '#fff3e0',
  borderRadius: '6px',
  fontSize: '13px',
  color: '#e65100',
  marginBottom: '12px',
  textAlign: 'center',
  fontWeight: 600,
}
const controlsSectionStyle: CSSProperties = { marginBottom: '12px' }
const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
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
const secondaryButtonStyle: CSSProperties = {
  ...buttonStyle,
  borderColor: '#6b7280',
  color: '#374151',
}
const feedbackStyle: CSSProperties = {
  padding: '10px',
  borderRadius: '6px',
  background: '#f3f6f8',
  fontSize: '13px',
  marginBottom: '12px',
}
const infoBlockStyle: CSSProperties = {
  marginTop: '12px',
  paddingTop: '10px',
  borderTop: '1px solid #e5eaec',
}
const infoTextStyle: CSSProperties = {
  fontSize: '12px',
  color: '#4c5962',
  margin: '0 0 4px',
}
const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  fontSize: '12px',
  maxHeight: '200px',
  overflowY: 'auto',
}
