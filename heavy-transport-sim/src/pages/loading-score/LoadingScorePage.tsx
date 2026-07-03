import { useMemo, useState, type CSSProperties } from 'react'
import { defaultScoringConfig } from '../../data/loading-score/defaultLoadingScoreConfig'
import {
  calculateDuration,
  calculateLoadingStepScore,
  countEventsByType,
  createLoadingScoreOperationLog,
  formatDuration,
} from '../../rules/loading-score/loadingScoreRules'
import type {
  LoadingScoreOperationLog,
  LoadingScoreTraceItem,
  LoadingStepLogEvent,
  LoadingStepScoreResult,
} from '../../types/loading-score'

const config = defaultScoringConfig

function makeDemoLogs(): LoadingStepLogEvent[] {
  const t0 = new Date()
  const logs: LoadingStepLogEvent[] = [
    {
      id: 'demo-start',
      eventType: 'loading_step_started',
      eventTime: t0.toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '开始装车',
      result: 'info',
      message: '装车步骤开始',
      cargoPosition: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'demo-move-1',
      eventType: 'cargo_move_success',
      eventTime: new Date(t0.getTime() + 5000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '移动货物',
      result: 'success',
      cargoPosition: { x: 1, y: 0, z: 0 },
      message: '货物移动到 (1, 0)',
    },
    {
      id: 'demo-oob-1',
      eventType: 'cargo_move_blocked_out_of_bounds',
      eventTime: new Date(t0.getTime() + 10000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '越界移动',
      result: 'blocked',
      cargoPosition: { x: 8, y: 0, z: 0 },
      message: '货物越界',
    },
    {
      id: 'demo-undo-1',
      eventType: 'undo_last_action',
      eventTime: new Date(t0.getTime() + 15000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '撤销',
      result: 'info',
      cargoPosition: { x: 0, y: 0, z: 0 },
      message: '撤销到上一步',
    },
    {
      id: 'demo-move-2',
      eventType: 'cargo_move_success',
      eventTime: new Date(t0.getTime() + 20000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '移动货物',
      result: 'success',
      cargoPosition: { x: 0.2, y: 0, z: 0.1 },
      message: '货物移动到 (0.2, 0.1)',
    },
    {
      id: 'demo-tolerance',
      eventType: 'placement_tolerance_evaluated',
      eventTime: new Date(t0.getTime() + 25000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '容差判定',
      result: 'success',
      toleranceResult: { status: 'pass', canContinue: true },
      message: '容差判定通过',
    },
    {
      id: 'demo-confirm',
      eventType: 'final_position_confirmed',
      eventTime: new Date(t0.getTime() + 30000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '确认最终位置',
      result: 'success',
      cargoPosition: { x: 0.2, y: 0, z: 0.1 },
      centerOffset: { offsetXM: 0.2, offsetZM: 0.1, absoluteOffsetM: 0.224 },
      message: '最终位置确认',
    },
    {
      id: 'demo-end',
      eventType: 'loading_step_completed',
      eventTime: new Date(t0.getTime() + 35000).toISOString(),
      stepId: 'cargo_loading',
      actionLabel: '装车完成',
      result: 'success',
      message: '装车步骤完成',
    },
  ]
  return logs
}

export default function LoadingScorePage() {
  const [logs] = useState<LoadingStepLogEvent[]>(() => makeDemoLogs())
  const [showTrace, setShowTrace] = useState<string | null>(null)
  const [operationLogs, setOperationLogs] = useState<
    LoadingScoreOperationLog[]
  >([])

  const scoreResult: LoadingStepScoreResult = useMemo(() => {
    const lastPos = logs.filter(
      (l) => l.eventType === 'final_position_confirmed' && l.cargoPosition,
    )
    const finalPos =
      lastPos.length > 0 ? lastPos[lastPos.length - 1].cargoPosition : undefined
    const lastTolerance = logs.filter(
      (l) =>
        l.eventType === 'placement_tolerance_evaluated' && l.toleranceResult,
    )
    const toleranceStatus =
      lastTolerance.length > 0
        ? lastTolerance[lastTolerance.length - 1].toleranceResult!.status
        : undefined

    return calculateLoadingStepScore({
      attemptId: 'demo-attempt',
      logs,
      finalState: {
        finalCargoPosition: finalPos,
        toleranceStatus,
        canContinue: true,
      },
      scoringConfig: config,
      source: 'loading_step_logs',
    })
  }, [logs])

  const durationInfo = useMemo(() => calculateDuration(logs), [logs])

  const resetCount = countEventsByType(logs, 'reset_loading_step')
  const undoCount = countEventsByType(logs, 'undo_last_action')
  const oobCount = countEventsByType(logs, 'cargo_move_blocked_out_of_bounds')
  const collisionCount = countEventsByType(logs, 'cargo_move_blocked_collision')
  const toleranceFailCount = countEventsByType(
    logs,
    'placement_tolerance_failed',
  )
  const recoveryCount = countEventsByType(logs, 'recover_from_error')

  const handleViewScore = () => {
    const log = createLoadingScoreOperationLog(
      'view_loading_score',
      'demo-attempt',
      scoreResult.status,
      'Viewed loading score',
    )
    setOperationLogs((prev) => [log, ...prev])
  }

  const handleTraceOpen = (traceId: string) => {
    setShowTrace(showTrace === traceId ? null : traceId)
    const log = createLoadingScoreOperationLog(
      'trace_item_opened',
      'demo-attempt',
      scoreResult.status,
      `Opened trace item: ${traceId}`,
      scoreResult.id,
    )
    setOperationLogs((prev) => [log, ...prev])
  }

  return (
    <div
      data-testid="loading-score-page"
      style={pageStyle}
      onLoad={handleViewScore}
    >
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>Loading Step Log & Score</h1>
          <p style={mutedTextStyle}>
            Day83: loading step timeline, duration, error stats, final position
            traceability, and teaching simplified scoring.
          </p>
        </div>
        <div
          data-testid="score-badge"
          style={scoreBadgeStyle(scoreResult.status)}
        >
          {scoreResult.totalScore} / {scoreResult.maxScore}
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={leftPanelStyle}>
          <h2 style={sectionTitleStyle}>Time & Duration</h2>
          <div data-testid="duration-card" style={cardStyle}>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Duration:</span>
              <span data-testid="duration-value">
                {durationInfo.durationSeconds !== null
                  ? formatDuration(durationInfo.durationSeconds)
                  : '--:--'}
              </span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Status:</span>
              <span>
                {durationInfo.isInProgress ? 'In Progress' : 'Completed'}
              </span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Time Limit:</span>
              <span>{formatDuration(config.timeLimitSeconds)}</span>
            </div>
          </div>

          <h2 style={sectionTitleStyle}>Error & Action Statistics</h2>
          <div data-testid="stats-card" style={cardStyle}>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Resets:</span>
              <span data-testid="reset-count">{resetCount}</span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Undos:</span>
              <span data-testid="undo-count">{undoCount}</span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Out of Bounds:</span>
              <span data-testid="oob-count">{oobCount}</span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Collisions:</span>
              <span data-testid="collision-count">{collisionCount}</span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Tolerance Fails:</span>
              <span data-testid="tolerance-fail-count">
                {toleranceFailCount}
              </span>
            </div>
            <div style={statRowStyle}>
              <span style={statLabelStyle}>Recoveries:</span>
              <span data-testid="recovery-count">{recoveryCount}</span>
            </div>
          </div>

          <h2 style={sectionTitleStyle}>Final Position</h2>
          <div data-testid="final-position-card" style={cardStyle}>
            {scoreResult.finalCargoPosition ? (
              <div style={statRowStyle}>
                <span style={statLabelStyle}>Position:</span>
                <span data-testid="final-position-value">
                  x: {scoreResult.finalCargoPosition.x.toFixed(2)}, y:{' '}
                  {scoreResult.finalCargoPosition.y.toFixed(2)}, z:{' '}
                  {scoreResult.finalCargoPosition.z.toFixed(2)}
                </span>
              </div>
            ) : (
              <span data-testid="no-final-position">No final position</span>
            )}
            {scoreResult.finalToleranceStatus && (
              <div style={statRowStyle}>
                <span style={statLabelStyle}>Tolerance:</span>
                <span data-testid="final-tolerance-status">
                  {scoreResult.finalToleranceStatus}
                </span>
              </div>
            )}
          </div>

          <h2 style={sectionTitleStyle}>Step Timeline</h2>
          <div data-testid="timeline" style={timelineStyle}>
            {logs.map((log) => (
              <div
                key={log.id}
                data-testid={`timeline-${log.id}`}
                style={timelineItemStyle(log.result)}
              >
                <span style={timelineTimeStyle}>
                  {new Date(log.eventTime).toLocaleTimeString()}
                </span>
                <span style={timelineLabelStyle}>{log.actionLabel}</span>
                <span style={timelineMsgStyle}>{log.message}</span>
              </div>
            ))}
          </div>
        </section>

        <aside style={panelStyle}>
          <h2 style={panelTitleStyle}>Score Breakdown</h2>
          <div data-testid="score-breakdown">
            {scoreResult.traceItems.map((item) => (
              <TraceItemCard
                key={item.id}
                item={item}
                isOpen={showTrace === item.id}
                onToggle={() => handleTraceOpen(item.id)}
              />
            ))}
          </div>

          <div data-testid="score-total" style={totalScoreStyle}>
            <strong>
              Total: {scoreResult.totalScore} / {scoreResult.maxScore}
            </strong>
          </div>

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Teaching Scope</h3>
            <p style={infoTextStyle}>
              Day83 implements loading step log and score only. Day84 weekly
              module acceptance is not implemented. Lashing, transport
              animation, and teacher scoring are not implemented. Week 15 will
              unify the full scoring system.
            </p>
          </div>

          <div style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Scoring Config</h3>
            <div data-testid="scoring-config" style={configListStyle}>
              <div style={configRowStyle}>
                <span>Base:</span>
                <span>{config.baseScore}</span>
              </div>
              <div style={configRowStyle}>
                <span>Time limit:</span>
                <span>{formatDuration(config.timeLimitSeconds)}</span>
              </div>
              <div style={configRowStyle}>
                <span>Reset penalty:</span>
                <span>-{config.resetPenalty}</span>
              </div>
              <div style={configRowStyle}>
                <span>Undo penalty:</span>
                <span>-{config.undoPenalty}</span>
              </div>
              <div style={configRowStyle}>
                <span>OOB penalty:</span>
                <span>-{config.outOfBoundsPenalty}</span>
              </div>
              <div style={configRowStyle}>
                <span>Collision penalty:</span>
                <span>-{config.collisionPenalty}</span>
              </div>
              <div style={configRowStyle}>
                <span>Tolerance fail:</span>
                <span>-{config.toleranceFailPenalty}</span>
              </div>
              <div style={configRowStyle}>
                <span>Recovery penalty:</span>
                <span>-{config.recoveryPenalty}</span>
              </div>
            </div>
          </div>

          <section style={infoBlockStyle}>
            <h3 style={smallTitleStyle}>Operation Log</h3>
            <ol data-testid="operation-log" style={logListStyle}>
              {operationLogs.map((log) => (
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

function TraceItemCard({
  item,
  isOpen,
  onToggle,
}: {
  item: LoadingScoreTraceItem
  isOpen: boolean
  onToggle: () => void
}) {
  return (
    <div data-testid={`trace-${item.id}`} style={traceCardStyle}>
      <button onClick={onToggle} style={traceHeaderStyle}>
        <span style={traceLabelStyle}>{item.label}</span>
        <span
          style={{
            ...traceDeltaStyle,
            color: item.scoreDelta < 0 ? '#c62828' : '#2e7d32',
          }}
        >
          {item.scoreDelta > 0 ? '+' : ''}
          {item.scoreDelta}
        </span>
      </button>
      {isOpen && (
        <div
          data-testid={`trace-evidence-${item.id}`}
          style={traceEvidenceStyle}
        >
          <p style={{ margin: 0 }}>{item.evidenceText}</p>
          {item.evidenceLogIds.length > 0 && (
            <p
              style={{ margin: '4px 0 0', fontSize: '11px', color: '#90a4ae' }}
            >
              Evidence: {item.evidenceLogIds.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function scoreBadgeStyle(status: string): CSSProperties {
  const bg =
    status === 'scored'
      ? '#e8f5e9'
      : status === 'incomplete'
        ? '#fff3e0'
        : '#ffebee'
  const color =
    status === 'scored'
      ? '#2e7d32'
      : status === 'incomplete'
        ? '#e65100'
        : '#c62828'
  return {
    padding: '12px 20px',
    borderRadius: '8px',
    fontWeight: 700,
    fontSize: '24px',
    background: bg,
    color,
    border: `1px solid ${color}`,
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

const cardStyle: CSSProperties = {
  padding: '12px',
  background: '#f7faf9',
  border: '1px solid #e0e4e6',
  borderRadius: '6px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
}

const statRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '14px',
}

const statLabelStyle: CSSProperties = {
  color: '#5e6670',
}

const timelineStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}

const timelineItemStyle = (result: string): CSSProperties => ({
  display: 'flex',
  gap: '12px',
  alignItems: 'center',
  padding: '6px 10px',
  borderRadius: '4px',
  fontSize: '13px',
  background:
    result === 'success'
      ? '#e8f5e9'
      : result === 'blocked' || result === 'failed'
        ? '#ffebee'
        : '#f5f5f5',
})

const timelineTimeStyle: CSSProperties = {
  fontSize: '12px',
  color: '#90a4ae',
  minWidth: '80px',
}

const timelineLabelStyle: CSSProperties = {
  fontWeight: 600,
  minWidth: '120px',
}

const timelineMsgStyle: CSSProperties = {
  color: '#546e7a',
  flex: 1,
}

const totalScoreStyle: CSSProperties = {
  padding: '12px',
  background: '#e8f5e9',
  border: '1px solid #4caf50',
  borderRadius: '6px',
  textAlign: 'center',
  fontSize: '18px',
  marginTop: '12px',
}

const traceCardStyle: CSSProperties = {
  marginBottom: '6px',
  borderRadius: '4px',
  border: '1px solid #e0e0e0',
  overflow: 'hidden',
}

const traceHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  width: '100%',
  padding: '8px 12px',
  border: 'none',
  background: '#fafafa',
  cursor: 'pointer',
  fontSize: '13px',
}

const traceLabelStyle: CSSProperties = {
  textAlign: 'left',
}

const traceDeltaStyle: CSSProperties = {
  fontWeight: 700,
}

const traceEvidenceStyle: CSSProperties = {
  padding: '8px 12px',
  background: '#fff',
  fontSize: '12px',
  color: '#546e7a',
  borderTop: '1px solid #e0e0e0',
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

const configListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  fontSize: '13px',
}

const configRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
}

const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '12px',
}
