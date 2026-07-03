import { useMemo, useState, type CSSProperties } from 'react'
import { defaultPlacementToleranceInput } from '../../data/placement-tolerance/defaultPlacementToleranceInput'
import {
  evaluateCorrectPlacementTolerance,
  createPlacementToleranceOperationLog,
  formatToleranceValue,
} from '../../rules/placement-tolerance/placementToleranceRules'
import type {
  PlacementToleranceCheck,
  PlacementToleranceInput,
  PlacementToleranceOperationLog,
  PlacementToleranceResult,
} from '../../types/placement-tolerance'

const baseInput = defaultPlacementToleranceInput
const SCENE_SCALE = 200

export default function PlacementTolerancePage() {
  const [demoOffsetX, setDemoOffsetX] = useState(0)
  const [demoOffsetZ, setDemoOffsetZ] = useState(0)
  const [demoImbalance, setDemoImbalance] = useState(0)
  const [logs, setLogs] = useState<PlacementToleranceOperationLog[]>([])

  const input: PlacementToleranceInput = useMemo(
    () => ({
      ...baseInput,
      centerOffset: {
        offsetXM: demoOffsetX,
        offsetZM: demoOffsetZ,
        absoluteOffsetM: Math.sqrt(
          demoOffsetX * demoOffsetX + demoOffsetZ * demoOffsetZ,
        ),
      },
      loadFeedback: baseInput.loadFeedback
        ? { ...baseInput.loadFeedback, imbalancePercentage: demoImbalance }
        : undefined,
    }),
    [demoOffsetX, demoOffsetZ, demoImbalance],
  )

  const result: PlacementToleranceResult = useMemo(
    () => evaluateCorrectPlacementTolerance(input),
    [input],
  )

  const handleEvaluate = () => {
    const log = createPlacementToleranceOperationLog(
      'evaluate_placement_tolerance',
      input.cargoPlacementDraftId ?? 'unknown',
      result,
    )
    setLogs((prev) => [log, ...prev])

    const actionLog = createPlacementToleranceOperationLog(
      result.canContinue
        ? result.status === 'pass_with_warning'
          ? 'placement_tolerance_boundary'
          : 'placement_tolerance_pass'
        : result.status === 'blocked'
          ? 'placement_tolerance_blocked'
          : 'placement_tolerance_fail',
      input.cargoPlacementDraftId ?? 'unknown',
      result,
    )
    setLogs((prev) => [actionLog, ...prev])
  }

  const handleContinue = () => {
    if (result.canContinue) {
      const log = createPlacementToleranceOperationLog(
        'continue_allowed',
        input.cargoPlacementDraftId ?? 'unknown',
        result,
      )
      setLogs((prev) => [log, ...prev])
    } else {
      const log = createPlacementToleranceOperationLog(
        'continue_blocked',
        input.cargoPlacementDraftId ?? 'unknown',
        result,
      )
      setLogs((prev) => [log, ...prev])
    }
  }

  const handleView = () => {
    const log = createPlacementToleranceOperationLog(
      'view_placement_tolerance',
      input.cargoPlacementDraftId ?? 'unknown',
      result,
    )
    setLogs((prev) => [log, ...prev])
  }

  return (
    <div
      data-testid="placement-tolerance-page"
      style={pageStyle}
      onLoad={handleView}
    >
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>Correct Placement Tolerance</h1>
          <p style={mutedTextStyle}>
            Day81: correct placement judgement and tolerance checking. Teaching
            simplified rules only, not real engineering verification.
          </p>
        </div>
        <div
          data-testid="tolerance-status-badge"
          style={statusBadgeStyle(result.status)}
        >
          {statusText(result.status)}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={leftPanelStyle}>
          <h2 style={sectionTitleStyle}>Tolerance Visualization</h2>
          <div data-testid="tolerance-visualization" style={vizContainerStyle}>
            <svg width={SCENE_SCALE} height={SCENE_SCALE} viewBox="-1 -1 2 2">
              <circle
                cx={0}
                cy={0}
                r={1}
                fill="#e8f5e9"
                stroke="#4caf50"
                strokeWidth={0.005}
              />
              <circle
                cx={0}
                cy={0}
                r={baseInput.tolerance.maxAbsoluteOffsetM}
                fill="none"
                stroke="#2196f3"
                strokeWidth={0.005}
                strokeDasharray="0.02 0.01"
              />
              <line
                x1={-1}
                y1={0}
                x2={1}
                y2={0}
                stroke="#ccc"
                strokeWidth={0.002}
              />
              <line
                x1={0}
                y1={-1}
                x2={0}
                y2={1}
                stroke="#ccc"
                strokeWidth={0.002}
              />
              <circle cx={0} cy={0} r={0.02} fill="#1565c0" />
              <text x={0.03} y={-0.03} fontSize={0.04} fill="#1565c0">
                Vehicle
              </text>
              <circle
                cx={demoOffsetX}
                cy={demoOffsetZ}
                r={0.02}
                fill={result.canContinue ? '#4caf50' : '#f44336'}
              />
              <text
                x={demoOffsetX + 0.03}
                y={demoOffsetZ - 0.03}
                fontSize={0.04}
                fill={result.canContinue ? '#2e7d32' : '#c62828'}
              >
                Cargo
              </text>
            </svg>
          </div>
          <div style={vizLegendStyle}>
            <span style={{ ...legendDotStyle, background: '#1565c0' }} />
            Vehicle center
            <span
              style={{
                ...legendDotStyle,
                background: result.canContinue ? '#4caf50' : '#f44336',
              }}
            />
            Cargo center
            <span style={{ ...legendLineStyle, borderColor: '#2196f3' }} />
            Tolerance circle
          </div>

          <h2 style={sectionTitleStyle}>Offset Controls (Demo)</h2>
          <div style={controlsGridStyle}>
            <label style={labelStyle}>
              Offset X (m):
              <input
                type="range"
                min={-0.6}
                max={0.6}
                step={0.01}
                value={demoOffsetX}
                onChange={(e) => setDemoOffsetX(parseFloat(e.target.value))}
                data-testid="offset-x-slider"
                style={sliderStyle}
              />
              <span data-testid="offset-x-value">
                {demoOffsetX.toFixed(3)} m
              </span>
            </label>
            <label style={labelStyle}>
              Offset Z (m):
              <input
                type="range"
                min={-0.8}
                max={0.8}
                step={0.01}
                value={demoOffsetZ}
                onChange={(e) => setDemoOffsetZ(parseFloat(e.target.value))}
                data-testid="offset-z-slider"
                style={sliderStyle}
              />
              <span data-testid="offset-z-value">
                {demoOffsetZ.toFixed(3)} m
              </span>
            </label>
            <label style={labelStyle}>
              Imbalance (%):
              <input
                type="range"
                min={0}
                max={40}
                step={0.5}
                value={demoImbalance}
                onChange={(e) => setDemoImbalance(parseFloat(e.target.value))}
                data-testid="imbalance-slider"
                style={sliderStyle}
              />
              <span data-testid="imbalance-value">
                {demoImbalance.toFixed(1)}%
              </span>
            </label>
          </div>

          <button
            data-testid="evaluate-tolerance"
            onClick={handleEvaluate}
            style={buttonStyle}
          >
            Evaluate Tolerance
          </button>
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>Tolerance Configuration</h2>
          <div data-testid="tolerance-config" style={configListStyle}>
            <div style={configRowStyle}>
              <span style={configLabelStyle}>Lateral tolerance:</span>
              <span>
                {formatToleranceValue(baseInput.tolerance.maxOffsetXM, 'm')}
              </span>
            </div>
            <div style={configRowStyle}>
              <span style={configLabelStyle}>Longitudinal tolerance:</span>
              <span>
                {formatToleranceValue(baseInput.tolerance.maxOffsetZM, 'm')}
              </span>
            </div>
            <div style={configRowStyle}>
              <span style={configLabelStyle}>Total offset tolerance:</span>
              <span>
                {formatToleranceValue(
                  baseInput.tolerance.maxAbsoluteOffsetM,
                  'm',
                )}
              </span>
            </div>
            {baseInput.tolerance.maxLoadImbalancePercentage !== undefined && (
              <div style={configRowStyle}>
                <span style={configLabelStyle}>Load imbalance tolerance:</span>
                <span>
                  {formatToleranceValue(
                    baseInput.tolerance.maxLoadImbalancePercentage,
                    '%',
                  )}
                </span>
              </div>
            )}
            <div style={configRowStyle}>
              <span style={configLabelStyle}>Boundary policy:</span>
              <span>{baseInput.tolerance.boundaryPolicy}</span>
            </div>
          </div>

          <h2 style={sectionTitleStyle}>Check Results</h2>
          <div data-testid="check-results">
            {result.checks.map((check) => (
              <CheckCard key={check.checkId} check={check} />
            ))}
          </div>

          <div
            data-testid="overall-result"
            style={overallResultStyle(result.status)}
          >
            <strong>{statusText(result.status)}</strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px' }}>
              {result.summary}
            </p>
          </div>

          <button
            data-testid="continue-button"
            disabled={!result.canContinue}
            onClick={handleContinue}
            style={
              result.canContinue ? continueButtonStyle : disabledButtonStyle
            }
          >
            {result.canContinue ? 'Continue to Next Step' : 'Cannot Continue'}
          </button>

          {!result.canContinue && (
            <div
              data-testid="continue-blocked-reason"
              style={blockedReasonStyle}
            >
              <strong>Reason: </strong>
              {result.reasons.length > 0
                ? result.reasons.join('; ')
                : result.nextAction}
            </div>
          )}

          {result.status === 'pass_with_warning' && (
            <div data-testid="boundary-warning" style={warningStyle}>
              Warning: offset is at tolerance boundary. You may continue but
              please consider adjusting cargo position.
            </div>
          )}

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Teaching Scope</h3>
            <p style={infoTextStyle}>
              Day81 implements correct placement judgement and tolerance
              checking only. Day82 reset/undo recovery is not implemented. Day83
              step logging and scoring is not implemented.
            </p>
          </div>

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Teaching Note</h3>
            <p style={infoTextStyle}>{result.teachingNote}</p>
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Operation Log</h3>
            <ol data-testid="tolerance-operation-log" style={logListStyle}>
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

function CheckCard({ check }: { check: PlacementToleranceCheck }) {
  const passed = check.passed
  const isWarning = check.status === 'pass_with_warning'
  return (
    <div
      data-testid={`check-${check.checkId}`}
      style={{
        ...checkCardStyle,
        borderLeftColor: passed
          ? isWarning
            ? '#ff9800'
            : '#4caf50'
          : '#f44336',
      }}
    >
      <div style={checkHeaderStyle}>
        <span style={checkIdStyle}>{check.checkId}</span>
        <span
          style={{
            ...checkStatusBadgeStyle,
            background: passed
              ? isWarning
                ? '#fff3e0'
                : '#e8f5e9'
              : '#ffebee',
            color: passed ? (isWarning ? '#e65100' : '#2e7d32') : '#c62828',
          }}
        >
          {check.status}
        </span>
      </div>
      <div style={checkDetailStyle}>
        {check.actualValue !== null && (
          <span>
            Actual:{' '}
            {formatToleranceValue(check.actualValue, check.unit as 'm' | '%')}
          </span>
        )}
        {check.toleranceValue !== null && (
          <span>
            Limit:{' '}
            {formatToleranceValue(
              check.toleranceValue,
              check.unit as 'm' | '%',
            )}
          </span>
        )}
      </div>
      <p style={checkReasonStyle}>{check.reason}</p>
      {check.teachingNote && (
        <p style={checkTeachingNoteStyle}>{check.teachingNote}</p>
      )}
    </div>
  )
}

function statusText(status: string): string {
  switch (status) {
    case 'pass':
      return 'PASS'
    case 'pass_with_warning':
      return 'PASS (BOUNDARY)'
    case 'fail':
      return 'FAIL'
    case 'blocked':
      return 'BLOCKED'
    default:
      return status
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

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 360px',
  gap: '20px',
  alignItems: 'start',
}

const leftPanelStyle: CSSProperties = {
  minWidth: 0,
}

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

const vizContainerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  padding: '16px',
  background: '#fafafa',
  borderRadius: '8px',
  border: '1px solid #e0e0e0',
}

const vizLegendStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px 12px',
  alignItems: 'center',
  fontSize: '12px',
  color: '#53606a',
  marginTop: '8px',
}

const legendDotStyle: CSSProperties = {
  display: 'inline-block',
  width: '10px',
  height: '10px',
  borderRadius: '50%',
}

const legendLineStyle: CSSProperties = {
  display: 'inline-block',
  width: '18px',
  height: 0,
  borderTop: '2px dashed #2196f3',
}

const controlsGridStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  marginBottom: '16px',
}

const labelStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  fontSize: '13px',
  color: '#37474f',
}

const sliderStyle: CSSProperties = {
  flex: 1,
}

const buttonStyle: CSSProperties = {
  padding: '10px 16px',
  border: '1px solid #1565c0',
  borderRadius: '6px',
  background: '#1565c0',
  color: '#fff',
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: '14px',
}

const configListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  padding: '10px',
  background: '#f7faf9',
  borderRadius: '6px',
  border: '1px solid #e0e4e6',
}

const configRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '13px',
}

const configLabelStyle: CSSProperties = {
  color: '#5e6670',
}

const checkCardStyle: CSSProperties = {
  padding: '10px 12px',
  borderLeft: '4px solid #ccc',
  borderRadius: '4px',
  background: '#fafafa',
  marginBottom: '8px',
}

const checkHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '4px',
}

const checkIdStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#37474f',
}

const checkStatusBadgeStyle: CSSProperties = {
  fontSize: '11px',
  padding: '2px 8px',
  borderRadius: '10px',
  fontWeight: 600,
}

const checkDetailStyle: CSSProperties = {
  display: 'flex',
  gap: '16px',
  fontSize: '12px',
  color: '#5e6670',
}

const checkReasonStyle: CSSProperties = {
  fontSize: '12px',
  margin: '4px 0 0',
  color: '#37474f',
}

const checkTeachingNoteStyle: CSSProperties = {
  fontSize: '11px',
  margin: '2px 0 0',
  color: '#90a4ae',
  fontStyle: 'italic',
}

const overallResultStyle = (status: string): CSSProperties => ({
  padding: '12px',
  borderRadius: '6px',
  marginTop: '12px',
  background:
    status === 'pass'
      ? '#e8f5e9'
      : status === 'pass_with_warning'
        ? '#fff3e0'
        : status === 'fail'
          ? '#ffebee'
          : '#eceff1',
  border: `1px solid ${
    status === 'pass'
      ? '#4caf50'
      : status === 'pass_with_warning'
        ? '#ff9800'
        : status === 'fail'
          ? '#f44336'
          : '#90a4ae'
  }`,
  fontSize: '14px',
  color:
    status === 'pass'
      ? '#2e7d32'
      : status === 'pass_with_warning'
        ? '#e65100'
        : status === 'fail'
          ? '#c62828'
          : '#546e7a',
})

const continueButtonStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '12px',
  marginTop: '12px',
  border: '1px solid #4caf50',
  borderRadius: '6px',
  background: '#4caf50',
  color: '#fff',
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: '14px',
}

const disabledButtonStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '12px',
  marginTop: '12px',
  border: '1px solid #bdbdbd',
  borderRadius: '6px',
  background: '#e0e0e0',
  color: '#9e9e9e',
  cursor: 'not-allowed',
  fontWeight: 700,
  fontSize: '14px',
}

const blockedReasonStyle: CSSProperties = {
  marginTop: '8px',
  padding: '8px 10px',
  borderRadius: '4px',
  background: '#ffebee',
  border: '1px solid #ef9a9a',
  fontSize: '12px',
  color: '#c62828',
}

const warningStyle: CSSProperties = {
  marginTop: '8px',
  padding: '8px 10px',
  borderRadius: '4px',
  background: '#fff3e0',
  border: '1px solid #ffcc80',
  fontSize: '12px',
  color: '#e65100',
}

const statusBadgeStyle = (status: string): CSSProperties => ({
  padding: '8px 16px',
  borderRadius: '6px',
  fontWeight: 700,
  fontSize: '14px',
  background:
    status === 'pass'
      ? '#e8f5e9'
      : status === 'pass_with_warning'
        ? '#fff3e0'
        : status === 'fail'
          ? '#ffebee'
          : '#eceff1',
  color:
    status === 'pass'
      ? '#2e7d32'
      : status === 'pass_with_warning'
        ? '#e65100'
        : status === 'fail'
          ? '#c62828'
          : '#546e7a',
  border: `1px solid ${
    status === 'pass'
      ? '#4caf50'
      : status === 'pass_with_warning'
        ? '#ff9800'
        : status === 'fail'
          ? '#f44336'
          : '#90a4ae'
  }`,
})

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

const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '12px',
}
