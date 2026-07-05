import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type CSSProperties,
} from 'react'
import {
  createTransportAnimationState,
  startTransportAnimation,
  pauseTransportAnimation,
  resumeTransportAnimation,
  skipTransportAnimation,
  completeTransportAnimation,
  updateAnimationProgress,
  calculatePositionAtProgress,
  createTransportAnimationOperationLog,
} from '../../rules/transport-animation/transportAnimationRules'
import { defaultCorrectRouteAnimation } from '../../data/transport-animation/defaultRouteAnimation'
import type {
  TransportAnimationPlaybackState,
  TransportAnimationOperationLog,
} from '../../types/transport-animation'

const statusLabels: Record<string, string> = {
  idle: '空闲',
  ready: '就绪',
  playing: '播放中',
  paused: '已暂停',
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
  skipped: '#7c3aed',
  completed: '#16a34a',
  blocked: '#dc2626',
  error: '#dc2626',
}

// Mock precheck review - in real app this would come from store/API
function mockGetPrecheckReview() {
  return {
    id: 'mock-review',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'ready' as const,
    canStartTransportAnimation: true,
    requiresStudentConfirmation: false,
    blockedReasons: [],
    nextAction: '可以进入运输动画准备状态。',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

// 2D SVG route visualization
function RouteVisualization({
  points,
  progress,
  currentStageId,
}: {
  points: typeof defaultCorrectRouteAnimation.points
  progress: number
  currentStageId?: string
}) {
  const padding = 40
  const width = 800
  const height = 400

  // Normalize points to fit SVG
  const minX = Math.min(...points.map((p) => p.position.x))
  const maxX = Math.max(...points.map((p) => p.position.x))
  const minZ = Math.min(...points.map((p) => p.position.z))
  const maxZ = Math.max(...points.map((p) => p.position.z))

  const rangeX = maxX - minX || 1
  const rangeZ = maxZ - minZ || 1

  const scaleX = (x: number) =>
    padding + ((x - minX) / rangeX) * (width - 2 * padding)
  const scaleZ = (z: number) =>
    height - padding - ((z - minZ) / rangeZ) * (height - 2 * padding)

  const pathD = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${scaleX(p.position.x)} ${scaleZ(p.position.z)}`,
    )
    .join(' ')

  const vehiclePos = calculatePositionAtProgress(progress, points)
  const vx = scaleX(vehiclePos.x)
  const vy = scaleZ(vehiclePos.z)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={routeSvgStyle}
      data-testid="route-visualization"
    >
      {/* Route path */}
      <path
        d={pathD}
        fill="none"
        stroke="#94a3b8"
        strokeWidth="3"
        strokeDasharray="8 4"
      />
      <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth="2" />

      {/* Start marker */}
      <circle
        cx={scaleX(points[0].position.x)}
        cy={scaleZ(points[0].position.z)}
        r="8"
        fill="#16a34a"
        stroke="#fff"
        strokeWidth="2"
      />
      <text
        x={scaleX(points[0].position.x)}
        y={scaleZ(points[0].position.z) - 14}
        textAnchor="middle"
        fontSize="12"
        fill="#16a34a"
        fontWeight="bold"
      >
        起点
      </text>

      {/* End marker */}
      <circle
        cx={scaleX(points[points.length - 1].position.x)}
        cy={scaleZ(points[points.length - 1].position.z)}
        r="8"
        fill="#dc2626"
        stroke="#fff"
        strokeWidth="2"
      />
      <text
        x={scaleX(points[points.length - 1].position.x)}
        y={scaleZ(points[points.length - 1].position.z) - 14}
        textAnchor="middle"
        fontSize="12"
        fill="#dc2626"
        fontWeight="bold"
      >
        终点
      </text>

      {/* Stage markers */}
      {points
        .filter((p) => p.teachingMessage)
        .map((p) => (
          <circle
            key={p.id}
            cx={scaleX(p.position.x)}
            cy={scaleZ(p.position.z)}
            r="4"
            fill={p.stageId === currentStageId ? '#d97706' : '#94a3b8'}
            stroke="#fff"
            strokeWidth="1"
          />
        ))}

      {/* Vehicle */}
      <g transform={`translate(${vx}, ${vy})`}>
        <rect
          x="-10"
          y="-6"
          width="20"
          height="12"
          rx="3"
          fill="#1e40af"
          stroke="#1e3a8a"
          strokeWidth="1"
        />
        <rect x="-12" y="-3" width="6" height="6" rx="1" fill="#60a5fa" />
        <rect x="6" y="-3" width="6" height="6" rx="1" fill="#60a5fa" />
      </g>
    </svg>
  )
}

export default function TransportAnimationPage() {
  const config = defaultCorrectRouteAnimation
  const precheckReview = mockGetPrecheckReview()

  const [playbackState, setPlaybackState] =
    useState<TransportAnimationPlaybackState>(() => {
      const { state } = createTransportAnimationState(config, precheckReview)
      return state
    })
  const [logs, setLogs] = useState<TransportAnimationOperationLog[]>(() => [
    createTransportAnimationOperationLog('view_correct_route_animation', {
      routeId: config.routeId,
      result: 'info',
      message: '查看正确路线运输动画页面。',
    }),
  ])

  const animFrameRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)

  const appendLog = useCallback((log: TransportAnimationOperationLog) => {
    setLogs((current) => [log, ...current])
  }, [])

  // Animation loop
  useEffect(() => {
    if (playbackState.status !== 'playing') {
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

      setPlaybackState((prev) => {
        if (prev.status !== 'playing') return prev

        const updated = updateAnimationProgress(prev, delta, config)

        // Check if animation completed
        if (updated.progress >= 1) {
          const { state: completed, log } = completeTransportAnimation(updated)
          // Log will be appended via separate effect
          setTimeout(() => appendLog(log), 0)
          return completed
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
  }, [playbackState.status, config, appendLog])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }
    }
  }, [])

  const handleStart = () => {
    const { state, log } = startTransportAnimation(playbackState)
    setPlaybackState(state)
    appendLog(log)
  }

  const handlePause = () => {
    const { state, log } = pauseTransportAnimation(playbackState)
    setPlaybackState(state)
    appendLog(log)
  }

  const handleResume = () => {
    const { state, log } = resumeTransportAnimation(playbackState)
    setPlaybackState(state)
    appendLog(log)
  }

  const handleSkip = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = 0
    }
    const { state, log } = skipTransportAnimation(playbackState)
    setPlaybackState(state)
    appendLog(log)
  }

  const currentStage = config.stages.find(
    (s) => s.id === playbackState.currentStageId,
  )
  const progressPercent = Math.round(playbackState.progress * 100)

  const isBlocked = playbackState.status === 'blocked'
  const isReady = playbackState.status === 'ready'
  const isPlaying = playbackState.status === 'playing'
  const isPaused = playbackState.status === 'paused'
  const isFinished =
    playbackState.status === 'completed' || playbackState.status === 'skipped'
  const isError = playbackState.status === 'error'

  return (
    <div data-testid="transport-animation-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>正确路线运输动画</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — Day94 只做正确路线运输动画。
          </p>
        </div>
        <div style={headerActionsStyle}>
          <span
            data-testid="animation-status-badge"
            style={{
              ...badgeStyle,
              background: `${statusColors[playbackState.status]}20`,
              color: statusColors[playbackState.status],
            }}
          >
            {statusLabels[playbackState.status]}
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={panelStyle}>
          {/* Blocked message */}
          {isBlocked && (
            <div data-testid="blocked-message" style={blockedSectionStyle}>
              <h3 style={blockedTitleStyle}>运输动画入口被阻止</h3>
              <p style={blockedReasonStyle}>{playbackState.blockedReason}</p>
              <a href="/student/transport-precheck" style={returnLinkStyle}>
                返回运输前复验页面
              </a>
            </div>
          )}

          {/* Route visualization */}
          {!isBlocked && (
            <div style={routeContainerStyle}>
              <RouteVisualization
                points={config.points}
                progress={playbackState.progress}
                currentStageId={playbackState.currentStageId}
              />
            </div>
          )}

          {/* Progress bar */}
          {!isBlocked && (
            <div data-testid="progress-section" style={progressSectionStyle}>
              <div style={progressBarOuterStyle}>
                <div
                  data-testid="progress-bar"
                  style={{
                    ...progressBarInnerStyle,
                    width: `${progressPercent}%`,
                    background: isFinished ? '#16a34a' : '#3b82f6',
                  }}
                />
              </div>
              <span data-testid="progress-text" style={progressTextStyle}>
                {progressPercent}%
              </span>
            </div>
          )}

          {/* Current stage */}
          {!isBlocked && currentStage && (
            <div data-testid="current-stage" style={stageSectionStyle}>
              <h3 style={stageTitleStyle}>当前阶段：{currentStage.title}</h3>
              <p style={stageDescStyle}>{currentStage.description}</p>
              <p data-testid="teaching-message" style={teachingMsgStyle}>
                {currentStage.teachingMessage}
              </p>
            </div>
          )}

          {/* Controls */}
          <div data-testid="animation-controls" style={controlsStyle}>
            {isReady && (
              <button
                data-testid="start-button"
                onClick={handleStart}
                style={startButtonStyle}
              >
                开始运输
              </button>
            )}
            {isPlaying && (
              <>
                <button
                  data-testid="pause-button"
                  onClick={handlePause}
                  style={pauseButtonStyle}
                >
                  暂停
                </button>
                <button
                  data-testid="skip-button"
                  onClick={handleSkip}
                  style={skipButtonStyle}
                >
                  跳过动画
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button
                  data-testid="resume-button"
                  onClick={handleResume}
                  style={startButtonStyle}
                >
                  继续播放
                </button>
                <button
                  data-testid="skip-button"
                  onClick={handleSkip}
                  style={skipButtonStyle}
                >
                  跳过动画
                </button>
              </>
            )}
            {isFinished && (
              <a
                data-testid="result-link"
                href={config.resultPath}
                onClick={() => {
                  appendLog(
                    createTransportAnimationOperationLog(
                      'enter_transport_result_page',
                      {
                        routeId: config.routeId,
                        result: 'success',
                        message: `进入运输结果页面（${playbackState.status === 'skipped' ? '已跳过' : '已完成'}）。`,
                        statusBefore: playbackState.status,
                      },
                    ),
                  )
                }}
                style={resultLinkButtonStyle}
              >
                进入运输结果页
              </a>
            )}
            {isError && (
              <p data-testid="error-message" style={errorTextStyle}>
                {playbackState.errorMessage}
              </p>
            )}
          </div>

          {/* Scope block */}
          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day94 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day94 只做正确路线运输动画，展示车辆沿推荐路线行驶。</li>
              <li>动画为教学简化表达，不替代真实车辆动力学或道路交通仿真。</li>
              <li>Day95 才做错误路线障碍失败动画。</li>
              <li>Day96 才做实验结束、重做和只读回放。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>动画信息</h2>
            <div style={infoBlockStyle}>
              <p style={infoItemStyle}>
                <strong>路线：</strong>
                {config.title}
              </p>
              <p style={infoItemStyle}>
                <strong>路线 ID：</strong>
                {config.routeId}
              </p>
              <p style={infoItemStyle}>
                <strong>总时长：</strong>
                {config.durationSeconds} 秒
              </p>
              <p data-testid="elapsed-time" style={infoItemStyle}>
                <strong>已用时：</strong>
                {Math.round(playbackState.elapsedSeconds)} 秒
              </p>
              <p style={infoItemStyle}>
                <strong>总阶段数：</strong>
                {config.stages.length}
              </p>
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>路线阶段</h3>
            <ol style={stagesListStyle}>
              {config.stages.map((stage) => (
                <li
                  key={stage.id}
                  data-testid={`stage-item-${stage.id}`}
                  style={{
                    ...stageItemStyle,
                    fontWeight:
                      stage.id === playbackState.currentStageId ? 700 : 400,
                    color:
                      stage.id === playbackState.currentStageId
                        ? '#1e40af'
                        : '#374151',
                  }}
                >
                  {stage.title}
                  {stage.id === playbackState.currentStageId && (
                    <span style={currentStageBadgeStyle}>当前</span>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>确认运输前复验通过后，点击"开始运输"。</li>
              <li>动画播放中可暂停或跳过。</li>
              <li>暂停后可从原位置继续播放。</li>
              <li>跳过动画不等于运输失败。</li>
              <li>动画完成后进入运输结果页。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本动画为教学简化运输过程演示，路线轨迹为教学简化折线，
              不替代真实车辆动力学或道路交通仿真。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol
              data-testid="transport-animation-operation-log"
              style={logListStyle}
            >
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

const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '1200px',
  margin: '0 auto',
}

const headerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '20px',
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

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 300px',
  gap: '20px',
}

const panelStyle: CSSProperties = {
  minWidth: 0,
}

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

const stageSectionStyle: CSSProperties = {
  padding: '14px',
  border: '1px solid #dbeafe',
  borderRadius: '8px',
  background: '#eff6ff',
  marginBottom: '16px',
}

const stageTitleStyle: CSSProperties = {
  margin: '0 0 6px',
  fontSize: '16px',
  color: '#1e40af',
}

const stageDescStyle: CSSProperties = {
  margin: '0 0 6px',
  fontSize: '14px',
  color: '#374151',
}

const teachingMsgStyle: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: '#6b7280',
  fontStyle: 'italic',
}

const controlsStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  marginBottom: '20px',
  flexWrap: 'wrap',
}

const startButtonStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #16a34a',
  borderRadius: '6px',
  background: '#16a34a',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 700,
}

const pauseButtonStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #d97706',
  borderRadius: '6px',
  background: '#fef3c7',
  color: '#92400e',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 700,
}

const skipButtonStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #6b7280',
  borderRadius: '6px',
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: '15px',
  fontWeight: 600,
}

const resultLinkButtonStyle: CSSProperties = {
  display: 'inline-block',
  padding: '12px 24px',
  border: '1px solid #2563eb',
  borderRadius: '6px',
  background: '#2563eb',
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

const blockedTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '16px',
  color: '#dc2626',
}

const blockedReasonStyle: CSSProperties = {
  margin: '0 0 12px',
  fontSize: '14px',
  color: '#991b1b',
}

const returnLinkStyle: CSSProperties = {
  color: '#2563eb',
  fontSize: '14px',
  textDecoration: 'underline',
}

const errorTextStyle: CSSProperties = {
  color: '#dc2626',
  fontSize: '14px',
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

const stageItemStyle: CSSProperties = {
  marginBottom: '2px',
}

const currentStageBadgeStyle: CSSProperties = {
  marginLeft: '8px',
  padding: '1px 6px',
  borderRadius: '3px',
  background: '#dbeafe',
  color: '#1e40af',
  fontSize: '11px',
  fontWeight: 700,
}

const instructionsListStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '20px',
  fontSize: '13px',
  color: '#4c5962',
  lineHeight: 1.8,
}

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

const logItemStyle: CSSProperties = {
  fontSize: '12px',
  color: '#4c5962',
}
