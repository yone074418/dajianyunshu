import type { CSSProperties } from 'react'
import type { CorrectRouteTransportResult } from '../../types/transport-result'
import type { TransportResultOperationLog } from '../../types/transport-result'

const outcomeLabels: Record<string, string> = {
  completed: '自然播放完成',
  skipped: '已跳过动画',
}

// Mock result - in real app this would come from state/store
function mockGetTransportResult(): CorrectRouteTransportResult {
  return {
    id: `transport-result-${Date.now()}`,
    routeId: 'route_a',
    status: 'success',
    animationOutcome: 'completed',
    reachedDestination: true,
    progress: 1,
    startedAt: new Date(Date.now() - 30000).toISOString(),
    finishedAt: new Date().toISOString(),
    elapsedSeconds: 30,
    summary: '正确路线运输动画自然播放完成，车辆安全到达目的地。',
    teachingNote:
      '本动画为教学简化运输过程演示，不替代真实车辆动力学或道路交通仿真。',
  }
}

function mockGetOperationLogs(): TransportResultOperationLog[] {
  return [
    {
      id: 'log-1',
      routeId: 'route_a',
      action: 'enter_transport_result_page',
      result: 'success',
      message: '进入运输结果页面。',
      createdAt: new Date().toISOString(),
    },
  ]
}

export default function TransportResultPage() {
  const result = mockGetTransportResult()
  const logs = mockGetOperationLogs()

  const isSkipped = result.animationOutcome === 'skipped'
  const startedDate = result.startedAt ? new Date(result.startedAt) : null
  const finishedDate = new Date(result.finishedAt)
  const elapsed = result.elapsedSeconds ?? 0

  return (
    <div data-testid="transport-result-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>运输结果</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — 正确路线运输结果。
          </p>
        </div>
      </header>

      <main style={mainStyle}>
        <section style={resultCardStyle}>
          <div style={resultHeaderStyle}>
            <span style={successIconStyle}>&#10003;</span>
            <h2 style={resultTitleStyle}>正确路线运输成功</h2>
          </div>

          <div style={resultDetailsStyle}>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>运输状态</span>
              <span data-testid="result-status" style={successBadgeStyle}>
                成功
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>路线 ID</span>
              <span data-testid="result-route-id" style={detailValueStyle}>
                {result.routeId}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>动画结果</span>
              <span
                data-testid="result-animation-outcome"
                style={{
                  ...detailValueStyle,
                  color: isSkipped ? '#7c3aed' : '#16a34a',
                  fontWeight: 700,
                }}
              >
                {outcomeLabels[result.animationOutcome]}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>到达目的地</span>
              <span data-testid="result-destination" style={detailValueStyle}>
                {result.reachedDestination ? '是' : '否'}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>完成进度</span>
              <span data-testid="result-progress" style={detailValueStyle}>
                {Math.round(result.progress * 100)}%
              </span>
            </div>
            {startedDate && (
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>开始时间</span>
                <span style={detailValueStyle}>
                  {startedDate.toLocaleString('zh-CN')}
                </span>
              </div>
            )}
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>完成时间</span>
              <span style={detailValueStyle}>
                {finishedDate.toLocaleString('zh-CN')}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>运输耗时</span>
              <span data-testid="result-elapsed" style={detailValueStyle}>
                {Math.round(elapsed)} 秒
              </span>
            </div>
          </div>

          <div style={summarySectionStyle}>
            <h3 style={summaryTitleStyle}>运输摘要</h3>
            <p data-testid="result-summary" style={summaryTextStyle}>
              {result.summary}
            </p>
          </div>

          <div style={teachingNoteSectionStyle}>
            <h3 style={teachingNoteTitleStyle}>教学说明</h3>
            <p style={teachingNoteTextStyle}>{result.teachingNote}</p>
          </div>
        </section>

        <div style={actionsStyle}>
          <a href="/student/transport-precheck" style={linkButtonStyle}>
            返回运输前复验
          </a>
          <a href="/student" style={linkButtonSecondaryStyle}>
            返回学生主页
          </a>
        </div>

        <section style={scopeBlockStyle}>
          <h3 style={smallTitleStyle}>教学范围说明</h3>
          <ul style={scopeListStyle}>
            <li>Day94 只做正确路线运输动画和最小结果承接页。</li>
            <li>Day95 才做错误路线障碍失败动画。</li>
            <li>Day96 才做实验结束、重做和只读回放。</li>
            <li>本结果页不提前实现完整实验提交或评分功能。</li>
          </ul>
        </section>

        <section style={logSectionStyle}>
          <h3 style={smallTitleStyle}>操作日志</h3>
          <ol data-testid="transport-result-operation-log" style={logListStyle}>
            {logs.map((log) => (
              <li key={log.id} style={logItemStyle}>
                <strong>{log.action}</strong>: {log.message}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  )
}

const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '800px',
  margin: '0 auto',
}

const headerStyle: CSSProperties = {
  marginBottom: '24px',
}

const mutedTextStyle: CSSProperties = {
  color: '#5e6670',
  fontSize: '14px',
  marginTop: '8px',
}

const mainStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
}

const resultCardStyle: CSSProperties = {
  border: '2px solid #16a34a',
  borderRadius: '12px',
  padding: '24px',
  background: '#fff',
}

const resultHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '20px',
}

const successIconStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  background: '#dcfce7',
  color: '#16a34a',
  fontSize: '20px',
  fontWeight: 700,
}

const resultTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: '22px',
  color: '#16a34a',
}

const resultDetailsStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  marginBottom: '20px',
}

const detailRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '6px 0',
  borderBottom: '1px solid #f3f4f6',
}

const detailLabelStyle: CSSProperties = {
  fontSize: '14px',
  color: '#6b7280',
}

const detailValueStyle: CSSProperties = {
  fontSize: '14px',
  color: '#1f2937',
  fontWeight: 500,
}

const successBadgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: '4px',
  background: '#dcfce7',
  color: '#16a34a',
  fontSize: '13px',
  fontWeight: 700,
}

const summarySectionStyle: CSSProperties = {
  marginBottom: '16px',
}

const summaryTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '15px',
  color: '#374151',
}

const summaryTextStyle: CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: '#4c5962',
  lineHeight: 1.6,
}

const teachingNoteSectionStyle: CSSProperties = {
  padding: '12px',
  background: '#f9fafb',
  borderRadius: '6px',
  border: '1px solid #e5e7eb',
}

const teachingNoteTitleStyle: CSSProperties = {
  margin: '0 0 6px',
  fontSize: '14px',
  color: '#374151',
}

const teachingNoteTextStyle: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: '#6b7280',
  fontStyle: 'italic',
  lineHeight: 1.6,
}

const actionsStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
}

const linkButtonStyle: CSSProperties = {
  display: 'inline-block',
  padding: '10px 20px',
  border: '1px solid #2563eb',
  borderRadius: '6px',
  background: '#2563eb',
  color: '#fff',
  fontSize: '14px',
  fontWeight: 600,
  textDecoration: 'none',
  textAlign: 'center',
}

const linkButtonSecondaryStyle: CSSProperties = {
  display: 'inline-block',
  padding: '10px 20px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  background: '#fff',
  color: '#374151',
  fontSize: '14px',
  fontWeight: 600,
  textDecoration: 'none',
  textAlign: 'center',
}

const scopeBlockStyle: CSSProperties = {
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

const logSectionStyle: CSSProperties = {
  padding: '16px',
  border: '1px solid #d3dcdf',
  borderRadius: '8px',
  background: '#fff',
}

const logListStyle: CSSProperties = {
  paddingLeft: '18px',
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  maxHeight: '200px',
  overflowY: 'auto',
}

const logItemStyle: CSSProperties = {
  fontSize: '12px',
  color: '#4c5962',
}
