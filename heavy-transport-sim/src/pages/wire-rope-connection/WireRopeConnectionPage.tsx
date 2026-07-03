import { useState, type CSSProperties } from 'react'
import {
  createWireRopeConnection,
  removeWireRopeConnection,
  formatWireRopeAngle,
  getAllAvailableEndpoints,
  createWireRopeConnectionOperationLog,
} from '../../rules/wire-rope-connection/wireRopeConnectionRules'
import type {
  WireRopeEndpoint,
  WireRopeConnection,
  WireRopeConnectionOperationLog,
} from '../../types/wire-rope-connection'
import type { LashingPointId } from '../../types/lashing-points'

const demoSelectedPoints: LashingPointId[] = [
  'front_left',
  'front_right',
  'rear_left',
  'rear_right',
]

export default function WireRopeConnectionPage() {
  const [connections, setConnections] = useState<WireRopeConnection[]>([])
  const [startEndpoint, setStartEndpoint] = useState<WireRopeEndpoint | null>(
    null,
  )
  const [endEndpoint, setEndEndpoint] = useState<WireRopeEndpoint | null>(null)
  const [logs, setLogs] = useState<WireRopeConnectionOperationLog[]>(() => [
    createWireRopeConnectionOperationLog('view_wire_rope_connection', {
      result: 'info',
      message: '查看钢丝绳连接页面',
    }),
  ])
  const [feedback, setFeedback] = useState<{
    message: string
    type: 'success' | 'blocked' | 'error'
  } | null>(null)

  const endpoints = getAllAvailableEndpoints(demoSelectedPoints)
  const cargoEndpoints = endpoints.filter(
    (ep) => ep.type === 'cargo_lashing_point',
  )
  const anchorEndpoints = endpoints.filter(
    (ep) => ep.type === 'vehicle_anchor_point',
  )

  const appendLog = (log: WireRopeConnectionOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleCreateConnection = () => {
    if (!startEndpoint || !endEndpoint) {
      setFeedback({
        message: '请先选择起点和终点。',
        type: 'blocked',
      })
      return
    }

    const { connection, error, log } = createWireRopeConnection(
      startEndpoint,
      endEndpoint,
    )
    appendLog(log)

    if (connection) {
      setConnections((prev) => [...prev, connection])
      setStartEndpoint(null)
      setEndEndpoint(null)
      setFeedback({
        message: `已创建连接：${connection.startEndpoint.label} → ${connection.endEndpoint.label}，夹角 ${formatWireRopeAngle(connection.angleDeg)}`,
        type: 'success',
      })
    } else {
      setFeedback({
        message: error?.message ?? '创建连接失败。',
        type: 'blocked',
      })
    }
  }

  const handleRemoveConnection = (connectionId: string) => {
    const {
      connections: remaining,
      removed,
      log,
    } = removeWireRopeConnection(connections, connectionId)
    appendLog(log)
    if (removed) {
      setConnections(remaining)
      setFeedback({ message: '已取消连接。', type: 'success' })
    }
  }

  return (
    <div data-testid="wire-rope-connection-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>钢丝绳连接和夹角显示</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day88 只做连接和夹角显示，不做夹角规则判定。
          </p>
        </div>
        <div style={headerBadgeStyle}>
          <span data-testid="connection-count" style={badgeStyle}>
            已连接 {connections.length} 根
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={connectionPanelStyle}>
          <h2 style={sectionTitleStyle}>创建钢丝绳连接</h2>
          <p style={teachingNoteStyle}>
            从货物绑扎点连接到车辆固定点，系统将自动计算钢丝绳与车板水平面的夹角。
          </p>

          <div style={endpointSelectionStyle}>
            <div style={selectGroupStyle}>
              <label style={selectLabelStyle}>
                起点（货物绑扎点）
                <select
                  data-testid="start-endpoint-select"
                  value={startEndpoint?.id ?? ''}
                  onChange={(e) => {
                    const ep = cargoEndpoints.find(
                      (p) => p.id === e.target.value,
                    )
                    setStartEndpoint(ep ?? null)
                  }}
                  style={selectStyle}
                >
                  <option value="">请选择起点</option>
                  {cargoEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={selectGroupStyle}>
              <label style={selectLabelStyle}>
                终点（车辆固定点）
                <select
                  data-testid="end-endpoint-select"
                  value={endEndpoint?.id ?? ''}
                  onChange={(e) => {
                    const ep = anchorEndpoints.find(
                      (p) => p.id === e.target.value,
                    )
                    setEndEndpoint(ep ?? null)
                  }}
                  style={selectStyle}
                >
                  <option value="">请选择终点</option>
                  {anchorEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              data-testid="create-connection-button"
              onClick={handleCreateConnection}
              disabled={!startEndpoint || !endEndpoint}
              style={
                startEndpoint && endEndpoint
                  ? createButtonStyle
                  : createButtonDisabledStyle
              }
            >
              创建连接
            </button>
          </div>

          {feedback && (
            <div
              data-testid="wire-rope-feedback"
              style={{
                ...feedbackStyle,
                background: feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
                borderColor:
                  feedback.type === 'success' ? '#16a34a' : '#dc2626',
              }}
            >
              <strong data-testid="feedback-message">{feedback.message}</strong>
            </div>
          )}

          <section style={connectionsSectionStyle}>
            <h3 style={smallTitleStyle}>已创建钢丝绳连接</h3>
            {connections.length === 0 ? (
              <p data-testid="no-connections" style={emptyStateStyle}>
                尚未创建任何钢丝绳连接。
              </p>
            ) : (
              <div data-testid="connections-list" style={connectionsListStyle}>
                {connections.map((conn) => (
                  <div key={conn.id} style={connectionCardStyle}>
                    <div style={connectionHeaderStyle}>
                      <span style={connectionLabelStyle}>
                        {conn.startEndpoint.label} → {conn.endEndpoint.label}
                      </span>
                      <button
                        data-testid={`remove-connection-${conn.id}`}
                        onClick={() => handleRemoveConnection(conn.id)}
                        style={removeButtonStyle}
                      >
                        取消连接
                      </button>
                    </div>
                    <div style={connectionDetailsStyle}>
                      <div style={connectionLineStyle}>
                        <span style={lineLabelStyle}>连线：</span>
                        <span
                          data-testid={`connection-line-${conn.id}`}
                          style={lineValueStyle}
                        >
                          ({conn.startEndpoint.position.x},{' '}
                          {conn.startEndpoint.position.y},{' '}
                          {conn.startEndpoint.position.z}) → (
                          {conn.endEndpoint.position.x},{' '}
                          {conn.endEndpoint.position.y},{' '}
                          {conn.endEndpoint.position.z})
                        </span>
                      </div>
                      <div style={angleRowStyle}>
                        <span style={angleLabelStyle}>夹角：</span>
                        <span
                          data-testid={`connection-angle-${conn.id}`}
                          style={angleValueStyle}
                        >
                          {formatWireRopeAngle(conn.angleDeg)}
                        </span>
                      </div>
                      <div style={angleRefStyle}>参考：车板水平面</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {connections.length > 0 && (
            <div style={svgSectionStyle}>
              <h3 style={smallTitleStyle}>钢丝绳连线示意图（俯视图）</h3>
              <svg
                data-testid="wire-rope-svg"
                viewBox="-3 -5 6 10"
                style={svgStyle}
              >
                <rect
                  x={-2.5}
                  y={-4.5}
                  width={5}
                  height={9}
                  fill="#f3f4f6"
                  stroke="#d1d5db"
                  strokeWidth={0.05}
                  rx={0.1}
                />
                <text
                  x={0}
                  y={-4}
                  textAnchor="middle"
                  fontSize={0.3}
                  fill="#6b7280"
                >
                  车板
                </text>
                {cargoEndpoints.map((ep) => (
                  <circle
                    key={ep.id}
                    cx={ep.position.x}
                    cy={-ep.position.z}
                    r={0.15}
                    fill="#2563eb"
                  />
                ))}
                {anchorEndpoints.map((ep) => (
                  <circle
                    key={ep.id}
                    cx={ep.position.x}
                    cy={-ep.position.z}
                    r={0.1}
                    fill="#dc2626"
                  />
                ))}
                {connections.map((conn) => (
                  <line
                    key={conn.id}
                    x1={conn.startEndpoint.position.x}
                    y1={-conn.startEndpoint.position.z}
                    x2={conn.endEndpoint.position.x}
                    y2={-conn.endEndpoint.position.z}
                    stroke="#16a34a"
                    strokeWidth={0.08}
                    strokeDasharray="0.15,0.1"
                  />
                ))}
              </svg>
              <div style={svgLegendStyle}>
                <span style={legendItemStyle}>
                  <span
                    style={{
                      ...legendDotStyle,
                      background: '#2563eb',
                    }}
                  />
                  货物绑扎点
                </span>
                <span style={legendItemStyle}>
                  <span
                    style={{
                      ...legendDotStyle,
                      background: '#dc2626',
                    }}
                  />
                  车辆固定点
                </span>
                <span style={legendItemStyle}>
                  <span
                    style={{
                      ...legendLineStyle,
                      borderColor: '#16a34a',
                    }}
                  />
                  钢丝绳连接
                </span>
              </div>
            </div>
          )}

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day88 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day88 只做钢丝绳连接和夹角显示，不做夹角规则判定。</li>
              <li>
                Day89
                才做夹角、倒八字和对称性规则（大于60°或不满足布置规则时不可通过）。
              </li>
              <li>Day90 实现紧固葫芦和防磨衬垫收尾操作。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>连接状态</h2>
            <div style={statusBlockStyle}>
              <p style={statusItemStyle}>
                已选绑扎点：{demoSelectedPoints.length} 个
              </p>
              <p style={statusItemStyle}>
                可用起点：{cargoEndpoints.length} 个
              </p>
              <p style={statusItemStyle}>
                可用终点：{anchorEndpoints.length} 个
              </p>
              <p style={statusItemStyle}>已创建连接：{connections.length} 根</p>
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>选择钢丝绳起点（货物绑扎点）。</li>
              <li>选择钢丝绳终点（车辆固定点）。</li>
              <li>点击"创建连接"。</li>
              <li>系统自动计算并显示夹角。</li>
              <li>可取消已创建的连接。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有钢丝绳连接和夹角计算均为教学简化规则，不宣称可替代真实绑扎力计算或钢丝绳受力校核。Day88
              只做连接和夹角显示，不做夹角合格判定。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="wire-rope-operation-log" style={logListStyle}>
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

const headerBadgeStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
}

const badgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '4px 12px',
  borderRadius: '4px',
  background: '#e5e7eb',
  fontSize: '14px',
  fontWeight: 600,
  color: '#374151',
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const connectionPanelStyle: CSSProperties = {
  minWidth: 0,
}

const sectionTitleStyle: CSSProperties = {
  fontSize: '20px',
  margin: '0 0 12px',
}

const teachingNoteStyle: CSSProperties = {
  color: '#4c5962',
  fontSize: '14px',
  marginBottom: '16px',
}

const endpointSelectionStyle: CSSProperties = {
  display: 'flex',
  gap: '16px',
  alignItems: 'flex-end',
  flexWrap: 'wrap',
  marginBottom: '16px',
}

const selectGroupStyle: CSSProperties = {
  flex: '1 1 200px',
}

const selectLabelStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  fontSize: '14px',
  fontWeight: 600,
  color: '#374151',
}

const selectStyle: CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  fontSize: '14px',
  background: '#fff',
}

const createButtonStyle: CSSProperties = {
  padding: '8px 20px',
  border: '1px solid #16a34a',
  borderRadius: '4px',
  background: '#16a34a',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
}

const createButtonDisabledStyle: CSSProperties = {
  padding: '8px 20px',
  border: '1px solid #9ca3af',
  borderRadius: '4px',
  background: '#e5e7eb',
  color: '#9ca3af',
  cursor: 'not-allowed',
  fontSize: '14px',
  fontWeight: 600,
}

const feedbackStyle: CSSProperties = {
  marginBottom: '16px',
  padding: '12px 16px',
  border: '2px solid',
  borderRadius: '8px',
  fontSize: '14px',
}

const connectionsSectionStyle: CSSProperties = {
  marginTop: '24px',
}

const smallTitleStyle: CSSProperties = {
  margin: '0 0 12px',
  fontSize: '16px',
  color: '#263238',
  fontWeight: 600,
}

const emptyStateStyle: CSSProperties = {
  color: '#9ca3af',
  fontSize: '14px',
  fontStyle: 'italic',
}

const connectionsListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
}

const connectionCardStyle: CSSProperties = {
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  padding: '12px',
  background: '#fff',
}

const connectionHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '8px',
}

const connectionLabelStyle: CSSProperties = {
  fontWeight: 600,
  fontSize: '14px',
  color: '#1f2937',
}

const removeButtonStyle: CSSProperties = {
  padding: '4px 12px',
  border: '1px solid #dc2626',
  borderRadius: '4px',
  background: '#fff',
  color: '#dc2626',
  cursor: 'pointer',
  fontSize: '12px',
}

const connectionDetailsStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}

const connectionLineStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  fontSize: '13px',
  color: '#6b7280',
}

const lineLabelStyle: CSSProperties = {
  fontWeight: 600,
}

const lineValueStyle: CSSProperties = {
  fontFamily: 'monospace',
}

const angleRowStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  fontSize: '14px',
}

const angleLabelStyle: CSSProperties = {
  fontWeight: 600,
  color: '#374151',
}

const angleValueStyle: CSSProperties = {
  fontWeight: 700,
  color: '#2563eb',
  fontSize: '16px',
}

const angleRefStyle: CSSProperties = {
  fontSize: '12px',
  color: '#9ca3af',
}

const svgSectionStyle: CSSProperties = {
  marginTop: '24px',
}

const svgStyle: CSSProperties = {
  width: '100%',
  maxWidth: '400px',
  height: 'auto',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  background: '#fff',
}

const svgLegendStyle: CSSProperties = {
  display: 'flex',
  gap: '16px',
  marginTop: '8px',
  fontSize: '12px',
  color: '#6b7280',
}

const legendItemStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
}

const legendDotStyle: CSSProperties = {
  width: '10px',
  height: '10px',
  borderRadius: '50%',
  display: 'inline-block',
}

const legendLineStyle: CSSProperties = {
  width: '20px',
  height: '0',
  borderTop: '2px dashed',
  display: 'inline-block',
}

const scopeBlockStyle: CSSProperties = {
  marginTop: '24px',
  padding: '16px',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  background: '#f9fafb',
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

const statusBlockStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}

const statusItemStyle: CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: '#374151',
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
