import { useMemo, useState, useCallback, type CSSProperties } from 'react'
import { defaultCargoPlacementInput } from '../../data/cargo-placement/defaultCargoPlacementInput'
import { defaultCenterOfGravityInput } from '../../data/center-of-gravity/defaultCenterOfGravityInput'
import { defaultLoadFeedbackInput } from '../../data/load-feedback/defaultLoadFeedbackInput'
import {
  createCargoPlacementDraft,
  createCargoPlacementOperationLog,
  createCargoPlacementViewLog,
  moveCargoWithinPlacementArea,
  resetCargoPlacement,
} from '../../rules/cargo-placement/cargoPlacementRules'
import { calculateCenterOfGravityHint } from '../../rules/center-of-gravity/centerOfGravityRules'
import {
  calculateTeachingLoadDistribution,
  createLoadFeedbackOperationLog,
} from '../../rules/load-feedback/loadFeedbackRules'
import type {
  CargoPlacementDraft,
  CargoPlacementMoveResult,
  CargoPlacementOperationLog,
  CargoPlacementVector,
} from '../../types/cargo-placement'
import type { CenterOfGravityHintResult } from '../../types/center-of-gravity'
import type {
  LoadFeedbackInput,
  LoadFeedbackOperationLog,
  LoadFeedbackResult,
} from '../../types/load-feedback'

const placementInput = defaultCargoPlacementInput
const cogInput = defaultCenterOfGravityInput
const lfInput = defaultLoadFeedbackInput
const sceneScale = 24
const sceneWidth = placementInput.vehicleDeck.deckLengthM * sceneScale
const sceneHeight = placementInput.vehicleDeck.deckWidthM * sceneScale
const moveStepM = 1

function buildCogResult(
  position: CargoPlacementVector,
): CenterOfGravityHintResult {
  return calculateCenterOfGravityHint({
    ...cogInput,
    cargoPosition: position,
    unit: 'm',
    source: 'cargo_placement_draft',
  })
}

function buildLfInput(position: CargoPlacementVector): LoadFeedbackInput {
  const cog = buildCogResult(position)
  return {
    ...lfInput,
    cargoPosition: position,
    centerOffset: {
      offsetXM: cog.offsetXM,
      offsetZM: cog.offsetZM,
      absoluteOffsetM: cog.absoluteOffsetM,
    },
    source: 'cargo_placement_draft',
  }
}

export default function LoadFeedbackPage() {
  const initialDraft = useMemo(
    () => createCargoPlacementDraft(placementInput),
    [],
  )
  const [draft, setDraft] = useState<CargoPlacementDraft>(initialDraft)
  const [feedback, setFeedback] = useState('Day80 load feedback ready')
  const [placementLogs, setPlacementLogs] = useState<
    CargoPlacementOperationLog[]
  >(() => [createCargoPlacementViewLog(initialDraft)])
  const [lfLogs, setLfLogs] = useState<LoadFeedbackOperationLog[]>(() => {
    const result = calculateTeachingLoadDistribution(
      buildLfInput(initialDraft.position),
    )
    return [
      createLoadFeedbackOperationLog(
        'view_load_feedback',
        initialDraft.id,
        result,
      ),
    ]
  })

  const lfResult: LoadFeedbackResult = useMemo(
    () => calculateTeachingLoadDistribution(buildLfInput(draft.position)),
    [draft.position],
  )

  const appendMove = useCallback((result: CargoPlacementMoveResult) => {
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
      const newLf = calculateTeachingLoadDistribution(
        buildLfInput(result.draft.position),
      )
      setLfLogs((current) => [
        createLoadFeedbackOperationLog(
          'cargo_position_changed_feedback_updated',
          result.draft.id,
          newLf,
          JSON.stringify(result.previousPosition),
          JSON.stringify(result.draft.position),
        ),
        ...current,
      ])
    }
  }, [])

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
    setFeedback('Cargo position reset')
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
    const resetLf = calculateTeachingLoadDistribution(
      buildLfInput(resetDraft.position),
    )
    setLfLogs((current) => [
      createLoadFeedbackOperationLog(
        'reset_position_feedback_updated',
        resetDraft.id,
        resetLf,
        JSON.stringify(previousPosition),
        JSON.stringify(resetDraft.position),
      ),
      ...current,
    ])
  }, [draft])

  const gaugeColors = ['#1565c0', '#2e7d32', '#e65100']

  return (
    <div data-testid="load-feedback-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>液压表与载荷反馈</h1>
          <p style={mutedTextStyle}>
            Day80 实现液压表或载荷反馈界面。放置变化会影响读数，不是固定图片。
          </p>
        </div>
        <div data-testid="cargo-position-readout" style={readoutStyle}>
          货物位置: x={draft.position.x.toFixed(2)}, z=
          {draft.position.z.toFixed(2)}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={scenePanelStyle}>
          <div data-testid="lf-canvas" style={canvasStyle}>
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
              data-testid="cargo-footprint"
              style={cargoToStyle(draft.position, draft.status)}
              title={placementInput.cargoName}
            >
              Cargo
            </div>
          </div>

          <div data-testid="load-feedback-readout" style={readoutPanelStyle}>
            <h3 style={readoutTitleStyle}>载荷读数</h3>
            <div style={readingsGridStyle}>
              {lfResult.readings.map((reading, i) => (
                <div
                  key={reading.regionId}
                  data-testid={`reading-${reading.regionId}`}
                  style={{
                    ...readingCardStyle,
                    borderTopColor: gaugeColors[i] ?? '#666',
                  }}
                >
                  <div style={readingNameStyle}>{reading.regionName}</div>
                  <div
                    style={readingValueStyle}
                    data-testid={`value-${reading.regionId}`}
                  >
                    {reading.displayValue}
                  </div>
                  <div style={readingPercentStyle}>
                    {reading.percentage.toFixed(1)}%
                  </div>
                  <div style={barTrackStyle}>
                    <div
                      style={{
                        ...barFillStyle,
                        width: `${Math.min(reading.percentage, 100)}%`,
                        background: gaugeColors[i] ?? '#666',
                      }}
                    />
                  </div>
                  <div style={readingHintStyle}>{reading.hint}</div>
                </div>
              ))}
            </div>
            <div style={summaryRowStyle}>
              <span>总载荷:</span>
              <span data-testid="total-load">{lfResult.totalLoadT} t</span>
              <span style={{ marginLeft: '12px' }}>不平衡率:</span>
              <span data-testid="imbalance">
                {lfResult.imbalancePercentage}%
              </span>
            </div>
          </div>
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>控制</h2>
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
          </div>

          <div data-testid="feedback" style={feedbackStyle}>
            {feedback}
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>教学范围</h3>
            <p style={infoTextStyle}>
              读数随货物放置位置实时变化，不是固定图片。
            </p>
            <p style={infoTextStyle}>Day81 正确放置判定与容差未实现。</p>
            <p style={infoTextStyle}>
              本反馈为教学简化计算，不替代真实液压压力校核。
            </p>
          </section>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="operation-log" style={logListStyle}>
              {[...lfLogs, ...placementLogs]
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
                )
                .slice(0, 8)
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

function cargoToStyle(
  position: CargoPlacementVector,
  status: CargoPlacementDraft['status'],
): CSSProperties {
  const w = placementInput.cargoSizeM.length * sceneScale
  const h = placementInput.cargoSizeM.width * sceneScale
  return {
    position: 'absolute',
    display: 'grid',
    placeItems: 'center',
    background:
      status === 'out_of_bounds' || status === 'collision_blocked'
        ? '#ef9a9a'
        : '#a5d6a7',
    color: '#333',
    border: `3px solid ${status === 'out_of_bounds' || status === 'collision_blocked' ? '#c62828' : '#2e7d32'}`,
    boxSizing: 'border-box',
    fontSize: '12px',
    fontWeight: 700,
    width: `${w}px`,
    height: `${h}px`,
    left: `${sceneWidth / 2 + position.x * sceneScale - w / 2}px`,
    top: `${sceneHeight / 2 + position.z * sceneScale - h / 2}px`,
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
  gridTemplateColumns: 'minmax(0, 1fr) 300px',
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
  marginBottom: '16px',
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
const readoutPanelStyle: CSSProperties = {
  background: '#fff',
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  padding: '16px',
}
const readoutTitleStyle: CSSProperties = {
  margin: '0 0 12px',
  fontSize: '16px',
  color: '#263238',
}
const readingsGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: '12px',
  marginBottom: '12px',
}
const readingCardStyle: CSSProperties = {
  background: '#f5f7f9',
  borderRadius: '6px',
  padding: '12px',
  textAlign: 'center',
  borderTop: '3px solid #666',
}
const readingNameStyle: CSSProperties = {
  fontSize: '13px',
  color: '#546e7a',
  marginBottom: '6px',
}
const readingValueStyle: CSSProperties = {
  fontSize: '22px',
  fontWeight: 700,
  color: '#263238',
  marginBottom: '2px',
}
const readingPercentStyle: CSSProperties = {
  fontSize: '13px',
  color: '#78909c',
  marginBottom: '8px',
}
const barTrackStyle: CSSProperties = {
  height: '6px',
  background: '#e0e0e0',
  borderRadius: '3px',
  overflow: 'hidden',
  marginBottom: '6px',
}
const barFillStyle: CSSProperties = {
  height: '100%',
  borderRadius: '3px',
  transition: 'width 0.3s',
}
const readingHintStyle: CSSProperties = { fontSize: '11px', color: '#90a4ae' }
const summaryRowStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  alignItems: 'center',
  fontSize: '14px',
  fontWeight: 600,
  color: '#263238',
}
const panelStyle: CSSProperties = {
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  padding: '16px',
  background: '#fff',
}
const panelTitleStyle: CSSProperties = { fontSize: '18px', margin: '0 0 12px' }
const controlsGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '8px',
  marginBottom: '12px',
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
  gridColumn: 'span 2',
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
const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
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
  maxHeight: '160px',
  overflowY: 'auto',
}
