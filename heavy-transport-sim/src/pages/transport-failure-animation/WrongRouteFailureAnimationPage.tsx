import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import {
  createTransportFailureAnimationState,
  startFailureAnimation,
  pauseFailureAnimation,
  resumeFailureAnimation,
  skipFailureAnimation,
  completeFailureAnimation,
  updateFailureAnimationProgress,
  calculateFailurePositionAtProgress,
  createTransportFailureOperationLog,
} from '../../rules/transport-failure/transportFailureRules'
import {
  defaultFailureScenarios,
  mapFailureReasonToScenario,
} from '../../data/transport-failure/defaultFailureScenarios'
import type {
  TransportFailureAnimationState,
  TransportFailureScenario,
  TransportFailureOperationLog,
  TransportFailureReasonCode,
} from '../../types/transport-failure'

const statusLabels: Record<string, string> = {
  idle: '空闲',
  ready: '就绪',
  playing: '播放中',
  paused: '已暂停',
  failure_triggered: '失败已触发',
  skipped: '已跳过',
  completed: '已完成',
  blocked: '已阻止',
  error: '异常',
}

const statusColors: Record<string, string> = {
  idle: '#6b7280',
  ready: '#2563eb',
  playing: '#16a34a',
  paused: '#d97706',
  failure_triggered: '#dc2626',
  skipped: '#7c3aed',
  completed: '#dc2626',
  blocked: '#dc2626',
  error: '#dc2626',
}

const reasonLabels: Record<string, string> = {
  height_clearance_failed: '限高不足',
  circular_curve_failed: '圆弧弯道无法通过',
  right_angle_curve_failed: '直交弯道出口宽度不足',
  slope_traction_failed: '坡道牵引力不足',
  bridge_capacity_failed: '桥梁承载不满足',
  axle_load_failed: '轴载超限',
  precheck_blocked: '运输前复验阻断',
  unknown_failure: '未知失败原因',
}

const obstacleIcons: Record<string, string> = {
  height_limit: '🚧',
  circular_curve: '↩️',
  right_angle_curve: '↩️',
  slope: '⛰️',
  bridge: '🌉',
  axle_load: '⚖️',
  precheck: '🔒',
  unknown: '❓',
}

// 2D SVG failure route visualization
function FailureRouteVisualization({
  scenario,
  progress,
  failureTriggered,
}: {
  scenario: TransportFailureScenario
  progress: number
  failureTriggered: boolean
}) {
  const width = 800
  const height = 400
  const padding = 50

  const startPos = { x: 0, y: 0, z: 0 }
  const obstaclePos = scenario.position
  const farPos = { x: obstaclePos.x + 30, y: 0, z: obstaclePos.z + 20 }

  const allX = [startPos.x, obstaclePos.x, farPos.x]
  const allZ = [startPos.z, obstaclePos.z, farPos.z]
  const minX = Math.min(...allX) - 5
  const maxX = Math.max(...allX) + 5
  const minZ = Math.min(...allZ) - 5
  const maxZ = Math.max(...allZ) + 5
  const rangeX = maxX - minX || 1
  const rangeZ = maxZ - minZ || 1

  const sx = (x: number) =>
    padding + ((x - minX) / rangeX) * (width - 2 * padding)
  const sz = (z: number) =>
    height - padding - ((z - minZ) / rangeZ) * (height - 2 * padding)

  const vehiclePos = calculateFailurePositionAtProgress(progress, scenario)
  const vx = sx(vehiclePos.x)
  const vy = sz(vehiclePos.z)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={routeSvgStyle}
      data-testid="failure-route-visualization"
    >
      {/* Full route path (dimmed) */}
      <path
        d={`M ${sx(startPos.x)} ${sz(startPos.z)} L ${sx(obstaclePos.x)} ${sz(obstaclePos.z)} L ${sx(farPos.x)} ${sz(farPos.z)}`}
        fill="none"
        stroke="#e5e7eb"
        strokeWidth="3"
        strokeDasharray="8 4"
      />
      {/* Traveled path */}
      <path
        d={`M ${sx(startPos.x)} ${sz(startPos.z)} L ${vx} ${vy}`}
        fill="none"
        stroke={failureTriggered ? '#dc2626' : '#3b82f6'}
        strokeWidth="2"
      />

      {/* Start marker */}
      <circle
        cx={sx(startPos.x)}
        cy={sz(startPos.z)}
        r="8"
        fill="#16a34a"
        stroke="#fff"
        strokeWidth="2"
      />
      <text
        x={sx(startPos.x)}
        y={sz(startPos.z) - 14}
        textAnchor="middle"
        fontSize="12"
        fill="#16a34a"
        fontWeight="bold"
      >
        起点
      </text>

      {/* Obstacle marker */}
      <g>
        <rect
          x={sx(obstaclePos.x) - 20}
          y={sz(obstaclePos.z) - 25}
          width="40"
          height="50"
          rx="4"
          fill={failureTriggered ? '#fef2f2' : '#fff7ed'}
          stroke={failureTriggered ? '#dc2626' : '#f59e0b'}
          strokeWidth="2"
        />
        <text
          x={sx(obstaclePos.x)}
          y={sz(obstaclePos.z) - 8}
          textAnchor="middle"
          fontSize="20"
        >
          {obstacleIcons[scenario.obstacleType] || '❓'}
        </text>
        <text
          x={sx(obstaclePos.x)}
          y={sz(obstaclePos.z) + 14}
          textAnchor="middle"
          fontSize="10"
          fill={failureTriggered ? '#dc2626' : '#f59e0b'}
          fontWeight="bold"
        >
          {scenario.obstacleTitle}
        </text>
      </g>

      {/* Vehicle */}
      <g transform={`translate(${vx}, ${vy})`}>
        <rect
          x="-10"
          y="-6"
          width="20"
          height="12"
          rx="3"
          fill={failureTriggered ? '#dc2626' : '#1e40af'}
          stroke={failureTriggered ? '#991b1b' : '#1e3a8a'}
          strokeWidth="1"
        />
        <rect
          x="-12"
          y="-3"
          width="6"
          height="6"
          rx="1"
          fill={failureTriggered ? '#fca5a5' : '#60a5fa'}
        />
        <rect
          x="6"
          y="-3"
          width="6"
          height="6"
          rx="1"
          fill={failureTriggered ? '#fca5a5' : '#60a5fa'}
        />
      </g>

      {/* Failure X mark */}
      {failureTriggered && (
        <g
          transform={`translate(${sx(obstaclePos.x)}, ${sz(obstaclePos.z) - 35})`}
        >
          <line
            x1="-8"
            y1="-8"
            x2="8"
            y2="8"
            stroke="#dc2626"
            strokeWidth="3"
          />
          <line
            x1="8"
            y1="-8"
            x2="-8"
            y2="8"
            stroke="#dc2626"
            strokeWidth="3"
          />
        </g>
      )}
    </svg>
  )
}

// Scenario selector component
function ScenarioSelector({
  selectedId,
  onSelect,
}: {
  selectedId: string
  onSelect: (code: TransportFailureReasonCode) => void
}) {
  return (
    <div data-testid="scenario-selector" style={selectorStyle}>
      <h3 style={selectorTitleStyle}>选择失败场景</h3>
      <div style={selectorGridStyle}>
        {defaultFailureScenarios.map((s) => (
          <button
            key={s.id}
            data-testid={`scenario-btn-${s.reasonCode}`}
            onClick={() => onSelect(s.reasonCode)}
            style={{
              ...selectorBtnStyle,
              borderColor: s.id === selectedId ? '#dc2626' : '#d1d5db',
              background: s.id === selectedId ? '#fef2f2' : '#fff',
            }}
          >
            <span style={{ fontSize: '18px' }}>
              {obstacleIcons[s.obstacleType]}
            </span>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>
              {s.failureTitle}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function WrongRouteFailureAnimationPage() {
  const [selectedReason, setSelectedReason] =
    useState<TransportFailureReasonCode>('height_clearance_failed')
  const scenario = mapFailureReasonToScenario(selectedReason)

  const [animState, setAnimState] = useState<TransportFailureAnimationState>(
    () => createTransportFailureAnimationState(scenario),
  )
  const [logs, setLogs] = useState<TransportFailureOperationLog[]>([])

  const animFrameRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)

  const appendLog = useCallback((log: TransportFailureOperationLog) => {
    setLogs((current) => [log, ...current])
  }, [])

  // Track scenario changes and reset state
  const [prevScenarioId, setPrevScenarioId] = useState(scenario.id)
  if (prevScenarioId !== scenario.id) {
    setPrevScenarioId(scenario.id)
    setAnimState(createTransportFailureAnimationState(scenario))
    setLogs([
      createTransportFailureOperationLog('view_wrong_route_failure_animation', {
        routeId: scenario.routeId,
        failureScenarioId: scenario.id,
        reasonCode: scenario.reasonCode,
        result: 'info',
        message: `查看失败场景：${scenario.failureTitle}`,
        statusAfter: 'ready',
      }),
    ])
  }

  // Animation loop
  useEffect(() => {
    if (animState.status !== 'playing') {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = 0
      }
      return
    }

    lastTimeRef.current = performance.now()

    const animate = (timestamp: number) => {
      const delta = (timestamp - lastTimeRef.current) / 1000
      lastTimeRef.current = timestamp

      setAnimState((prev) => {
        if (prev.status !== 'playing') return prev
        const updated = updateFailureAnimationProgress(prev, delta, scenario)

        if (updated.status === 'failure_triggered' && !prev.failureTriggered) {
          setTimeout(() => {
            appendLog(
              createTransportFailureOperationLog(
                'transport_failure_triggered',
                {
                  routeId: scenario.routeId,
                  failureScenarioId: scenario.id,
                  reasonCode: scenario.reasonCode,
                  result: 'failed',
                  message: `到达障碍位置，触发失败：${scenario.failureTitle}`,
                  statusBefore: 'playing',
                  statusAfter: 'failure_triggered',
                  progress: updated.progress,
                },
              ),
            )
          }, 0)
          return updated
        }

        return updated
      })

      animFrameRef.current = requestAnimationFrame(animate)
    }

    animFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = 0
      }
    }
  }, [animState.status, scenario, appendLog])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  const handleStart = () => {
    const { state, log } = startFailureAnimation(animState)
    setAnimState(state)
    appendLog(log)
  }

  const handlePause = () => {
    const { state, log } = pauseFailureAnimation(animState)
    setAnimState(state)
    appendLog(log)
  }

  const handleResume = () => {
    const { state, log } = resumeFailureAnimation(animState)
    setAnimState(state)
    appendLog(log)
  }

  const handleSkip = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = 0
    }
    const { state, log } = skipFailureAnimation(animState)
    setAnimState(state)
    appendLog(log)
  }

  const handleComplete = useCallback(() => {
    const { state, log } = completeFailureAnimation(animState)
    setAnimState(state)
    appendLog(log)
  }, [animState, appendLog])

  // Auto-complete after failure triggered with a delay
  useEffect(() => {
    if (animState.status === 'failure_triggered') {
      const timer = setTimeout(() => {
        handleComplete()
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [animState.status, handleComplete])

  const handleScenarioSelect = (code: TransportFailureReasonCode) => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = 0
    }
    setSelectedReason(code)
  }

  const navigateInsideApp = (
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => {
    event.preventDefault()
    window.history.pushState({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  const progressPercent = Math.round(animState.progress * 100)
  const isReady = animState.status === 'ready'
  const isPlaying = animState.status === 'playing'
  const isPaused = animState.status === 'paused'
  const isFailureTriggered = animState.status === 'failure_triggered'
  const isFinished =
    animState.status === 'completed' || animState.status === 'skipped'
  const isBlocked = animState.status === 'blocked'

  return (
    <div data-testid="failure-animation-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>错误路线障碍失败动画</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — Day95 只做错误路线障碍失败动画。
          </p>
        </div>
        <div style={headerActionsStyle}>
          <span
            data-testid="failure-status-badge"
            style={{
              ...badgeStyle,
              background: `${statusColors[animState.status]}20`,
              color: statusColors[animState.status],
            }}
          >
            {statusLabels[animState.status]}
          </span>
        </div>
      </header>

      <ScenarioSelector
        selectedId={scenario.id}
        onSelect={handleScenarioSelect}
      />

      <main style={mainGridStyle}>
        <section style={panelStyle}>
          {/* Blocked message */}
          {isBlocked && (
            <div data-testid="blocked-message" style={blockedSectionStyle}>
              <h3 style={{ margin: '0 0 8px', color: '#dc2626' }}>
                动画入口被阻止
              </h3>
              <p style={{ margin: 0 }}>{animState.blockedReason}</p>
            </div>
          )}

          {/* Route visualization */}
          {!isBlocked && (
            <div style={routeContainerStyle}>
              <FailureRouteVisualization
                scenario={scenario}
                progress={animState.progress}
                failureTriggered={
                  animState.failureTriggered || isFailureTriggered || isFinished
                }
              />
            </div>
          )}

          {/* Progress */}
          {!isBlocked && (
            <div
              data-testid="failure-progress-section"
              style={progressSectionStyle}
            >
              <div style={progressBarOuterStyle}>
                <div
                  data-testid="failure-progress-bar"
                  style={{
                    ...progressBarInnerStyle,
                    width: `${progressPercent}%`,
                    background: animState.failureTriggered
                      ? '#dc2626'
                      : '#3b82f6',
                  }}
                />
              </div>
              <span
                data-testid="failure-progress-text"
                style={progressTextStyle}
              >
                {progressPercent}%
              </span>
            </div>
          )}

          {/* Failure info */}
          {!isBlocked && (
            <div data-testid="failure-info" style={failureInfoStyle}>
              <div style={failureInfoHeaderStyle}>
                <span style={{ fontSize: '24px' }}>
                  {obstacleIcons[scenario.obstacleType]}
                </span>
                <div>
                  <h3
                    data-testid="failure-title"
                    style={{
                      margin: '0 0 4px',
                      fontSize: '16px',
                      color: '#dc2626',
                    }}
                  >
                    {scenario.failureTitle}
                  </h3>
                  <p
                    data-testid="failure-obstacle-type"
                    style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}
                  >
                    障碍类型：{reasonLabels[scenario.reasonCode]}
                  </p>
                </div>
              </div>
              <p
                data-testid="failure-description"
                style={{ margin: '10px 0', fontSize: '14px', color: '#374151' }}
              >
                {scenario.failureDescription}
              </p>

              {/* Rule summary */}
              {scenario.ruleSummary.actualValue !== undefined && (
                <div data-testid="rule-summary" style={ruleSummaryStyle}>
                  <div style={ruleRowStyle}>
                    <span style={ruleLabelStyle}>实际值</span>
                    <span data-testid="actual-value" style={ruleValueStyle}>
                      {scenario.ruleSummary.actualValue}{' '}
                      {scenario.ruleSummary.unit}
                    </span>
                  </div>
                  {scenario.ruleSummary.limitValue !== undefined && (
                    <div style={ruleRowStyle}>
                      <span style={ruleLabelStyle}>限值/要求值</span>
                      <span data-testid="limit-value" style={ruleValueStyle}>
                        {scenario.ruleSummary.limitValue}{' '}
                        {scenario.ruleSummary.unit}
                      </span>
                    </div>
                  )}
                  {scenario.ruleSummary.requiredValue !== undefined && (
                    <div style={ruleRowStyle}>
                      <span style={ruleLabelStyle}>所需值</span>
                      <span data-testid="required-value" style={ruleValueStyle}>
                        {scenario.ruleSummary.requiredValue}{' '}
                        {scenario.ruleSummary.unit}
                      </span>
                    </div>
                  )}
                  {scenario.ruleSummary.formulaSummary && (
                    <p
                      data-testid="formula-summary"
                      style={{
                        margin: '6px 0 0',
                        fontSize: '12px',
                        color: '#6b7280',
                        fontStyle: 'italic',
                      }}
                    >
                      {scenario.ruleSummary.formulaSummary}
                    </p>
                  )}
                </div>
              )}

              {/* Return link */}
              {(isFailureTriggered || isFinished) && (
                <div style={{ marginTop: '12px' }}>
                  <a
                    data-testid="return-modify-link"
                    href={scenario.returnPath}
                    onClick={(event) => {
                      navigateInsideApp(event, scenario.returnPath)
                      appendLog(
                        createTransportFailureOperationLog(
                          'return_to_modify_route',
                          {
                            routeId: scenario.routeId,
                            failureScenarioId: scenario.id,
                            reasonCode: scenario.reasonCode,
                            result: 'info',
                            message: `返回修改：${scenario.returnLabel}`,
                          },
                        ),
                      )
                    }}
                    style={returnLinkStyle}
                  >
                    {scenario.returnLabel}
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Controls */}
          <div data-testid="failure-controls" style={controlsStyle}>
            {isReady && (
              <button
                data-testid="start-failure-button"
                onClick={handleStart}
                style={startBtnStyle}
              >
                开始失败演示
              </button>
            )}
            {isPlaying && (
              <>
                <button
                  data-testid="pause-failure-button"
                  onClick={handlePause}
                  style={pauseBtnStyle}
                >
                  暂停
                </button>
                <button
                  data-testid="skip-failure-button"
                  onClick={handleSkip}
                  style={skipBtnStyle}
                >
                  跳过动画
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button
                  data-testid="resume-failure-button"
                  onClick={handleResume}
                  style={startBtnStyle}
                >
                  继续播放
                </button>
                <button
                  data-testid="skip-failure-button"
                  onClick={handleSkip}
                  style={skipBtnStyle}
                >
                  跳过动画
                </button>
              </>
            )}
            {isFailureTriggered && (
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  color: '#dc2626',
                  fontWeight: 600,
                }}
              >
                失败已触发，动画即将完成...
              </p>
            )}
            {isFinished && (
              <a
                data-testid="failure-result-link"
                href="/student/transport-failure-result"
                onClick={(event) => {
                  navigateInsideApp(event, '/student/transport-failure-result')
                  appendLog(
                    createTransportFailureOperationLog(
                      'enter_failure_result_page',
                      {
                        routeId: scenario.routeId,
                        failureScenarioId: scenario.id,
                        reasonCode: scenario.reasonCode,
                        result: 'info',
                        message: '进入失败结果页面。',
                      },
                    ),
                  )
                }}
                style={resultLinkBtnStyle}
              >
                查看失败结果
              </a>
            )}
          </div>

          {/* Teaching scope */}
          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day95 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>
                Day95 只做错误路线障碍失败动画，展示不同障碍导致运输失败的过程。
              </li>
              <li>
                失败动画为教学简化表达，不替代真实车辆碰撞或桥梁破坏模拟。
              </li>
              <li>Day96 才做实验结束、重做和只读回放。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>场景信息</h2>
            <div style={infoBlockStyle}>
              <p style={infoItemStyle}>
                <strong>失败原因：</strong>
                {reasonLabels[scenario.reasonCode]}
              </p>
              <p style={infoItemStyle}>
                <strong>路线：</strong>
                {scenario.routeTitle || scenario.routeId}
              </p>
              <p style={infoItemStyle}>
                <strong>障碍：</strong>
                {scenario.obstacleTitle}
              </p>
              <p data-testid="failure-trigger-progress" style={infoItemStyle}>
                <strong>触发进度：</strong>
                {Math.round(scenario.triggerProgress * 100)}%
              </p>
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>失败场景列表</h3>
            <ol style={stagesListStyle}>
              {defaultFailureScenarios.map((s) => (
                <li
                  key={s.id}
                  data-testid={`failure-scenario-item-${s.reasonCode}`}
                  style={{
                    ...stageItemStyle,
                    fontWeight: s.reasonCode === selectedReason ? 700 : 400,
                    color:
                      s.reasonCode === selectedReason ? '#dc2626' : '#374151',
                  }}
                >
                  {obstacleIcons[s.obstacleType]} {s.failureTitle}
                </li>
              ))}
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本动画为教学简化失败过程演示。失败场景基于路线勘测规则判断，
              不替代真实车辆动力学、桥梁受力分析或道路交通仿真。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="failure-operation-log" style={logListStyle}>
              {logs.map((log) => (
                <li key={log.id} style={logItemStyle}>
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

// Styles
const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '1200px',
  margin: '0 auto',
}
const headerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '16px',
}
const mutedTextStyle: CSSProperties = {
  color: '#5e6670',
  fontSize: '14px',
  marginTop: '8px',
}
const headerActionsStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  alignItems: 'center',
}
const badgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '6px 14px',
  borderRadius: '4px',
  fontSize: '14px',
  fontWeight: 700,
}
const selectorStyle: CSSProperties = {
  marginBottom: '16px',
  padding: '14px',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  background: '#f9fafb',
}
const selectorTitleStyle: CSSProperties = {
  margin: '0 0 10px',
  fontSize: '14px',
  color: '#374151',
}
const selectorGridStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  flexWrap: 'wrap',
}
const selectorBtnStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '4px',
  padding: '10px 14px',
  border: '2px solid',
  borderRadius: '8px',
  cursor: 'pointer',
  minWidth: '100px',
}
const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 280px',
  gap: '20px',
}
const panelStyle: CSSProperties = { minWidth: 0 }
const routeContainerStyle: CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  overflow: 'hidden',
  background: '#f8fafc',
  marginBottom: '16px',
}
const routeSvgStyle: CSSProperties = {
  width: '100%',
  height: 'auto',
  display: 'block',
}
const progressSectionStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '16px',
}
const progressBarOuterStyle: CSSProperties = {
  flex: 1,
  height: '12px',
  background: '#e5e7eb',
  borderRadius: '6px',
  overflow: 'hidden',
}
const progressBarInnerStyle: CSSProperties = {
  height: '100%',
  borderRadius: '6px',
  transition: 'width 0.3s ease',
}
const progressTextStyle: CSSProperties = {
  fontSize: '14px',
  fontWeight: 700,
  color: '#374151',
  minWidth: '40px',
  textAlign: 'right',
}
const failureInfoStyle: CSSProperties = {
  padding: '14px',
  border: '1px solid #fecaca',
  borderRadius: '8px',
  background: '#fef2f2',
  marginBottom: '16px',
}
const failureInfoHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  marginBottom: '8px',
}
const ruleSummaryStyle: CSSProperties = {
  padding: '10px',
  background: '#fff',
  borderRadius: '6px',
  border: '1px solid #fecaca',
}
const ruleRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '4px 0',
  borderBottom: '1px solid #fef2f2',
}
const ruleLabelStyle: CSSProperties = { fontSize: '13px', color: '#6b7280' }
const ruleValueStyle: CSSProperties = {
  fontSize: '13px',
  color: '#1f2937',
  fontWeight: 600,
}
const returnLinkStyle: CSSProperties = {
  display: 'inline-block',
  padding: '8px 16px',
  border: '1px solid #2563eb',
  borderRadius: '4px',
  background: '#eff6ff',
  color: '#2563eb',
  fontSize: '13px',
  fontWeight: 600,
  textDecoration: 'none',
}
const controlsStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  marginBottom: '20px',
  flexWrap: 'wrap',
  alignItems: 'center',
}
const startBtnStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #16a34a',
  borderRadius: '6px',
  background: '#16a34a',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 700,
}
const pauseBtnStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #d97706',
  borderRadius: '6px',
  background: '#fef3c7',
  color: '#92400e',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 700,
}
const skipBtnStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #6b7280',
  borderRadius: '6px',
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 600,
}
const resultLinkBtnStyle: CSSProperties = {
  display: 'inline-block',
  padding: '12px 24px',
  border: '1px solid #dc2626',
  borderRadius: '6px',
  background: '#dc2626',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 700,
  textDecoration: 'none',
}
const blockedSectionStyle: CSSProperties = {
  padding: '20px',
  border: '2px solid #dc2626',
  borderRadius: '8px',
  background: '#fef2f2',
  marginBottom: '16px',
}
const scopeBlockStyle: CSSProperties = {
  marginTop: '16px',
  padding: '16px',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  background: '#f9fafb',
}
const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
  fontWeight: 600,
}
const scopeListStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '20px',
  fontSize: '13px',
  color: '#4c5962',
  lineHeight: 1.8,
}
const sidebarStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
}
const sidebarSectionStyle: CSSProperties = {
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  padding: '16px',
  background: '#fff',
}
const sectionTitleStyle: CSSProperties = {
  fontSize: '16px',
  margin: '0 0 12px',
}
const infoBlockStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}
const infoItemStyle: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: '#374151',
}
const stagesListStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '20px',
  fontSize: '13px',
  color: '#374151',
  lineHeight: 1.8,
}
const stageItemStyle: CSSProperties = { marginBottom: '4px' }
const teachingDisclaimerStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
  lineHeight: 1.6,
  margin: 0,
}
const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  maxHeight: '300px',
  overflowY: 'auto',
}
const logItemStyle: CSSProperties = { fontSize: '12px', color: '#4c5962' }
