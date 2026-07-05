import type { CSSProperties } from 'react'
import type { TransportFailureResult } from '../../types/transport-failure'
import type { TransportFailureOperationLog } from '../../types/transport-failure'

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

const outcomeLabels: Record<string, string> = {
  completed: '完整播放失败动画',
  skipped: '已跳过失败动画',
}

// Mock failure result - in real app this would come from state/store
function mockGetFailureResult(): TransportFailureResult {
  return {
    id: 'failure-result-mock',
    routeId: 'route_b',
    status: 'failed',
    failureReasonCode: 'height_clearance_failed',
    obstacleType: 'height_limit',
    obstacleTitle: '限高架',
    failureDescription:
      '车辆总高度超过道路限高架允许高度，无法安全通过。需要降低车辆高度或更换路线。',
    animationOutcome: 'completed',
    reachedDestination: false,
    failureProgress: 0.3,
    startedAt: new Date(Date.now() - 15000).toISOString(),
    finishedAt: new Date().toISOString(),
    elapsedSeconds: 6,
    returnPath: '/student/vehicle-combinations',
    correctionSuggestion:
      '返回配车调整高度：车辆总高度超过道路限高架允许高度，无法安全通过。需要降低车辆高度或更换路线。',
    teachingNote:
      '限高检查是路线勘测的重要环节。车辆总高必须小于道路限高才能安全通过。',
  }
}

function mockGetLogs(): TransportFailureOperationLog[] {
  return [
    {
      id: 'log-1',
      routeId: 'route_b',
      action: 'enter_failure_result_page',
      result: 'info',
      message: '进入失败结果页面。',
      createdAt: new Date().toISOString(),
    },
  ]
}

export default function TransportFailureResultPage() {
  const result = mockGetFailureResult()
  const logs = mockGetLogs()

  const isSkipped = result.animationOutcome === 'skipped'
  const startedDate = result.startedAt ? new Date(result.startedAt) : null
  const finishedDate = new Date(result.finishedAt)

  return (
    <div data-testid="failure-result-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>运输失败结果</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — 错误路线运输失败结果。
          </p>
        </div>
      </header>

      <main style={mainStyle}>
        <section style={resultCardStyle}>
          <div style={resultHeaderStyle}>
            <span style={failIconStyle}>&#10007;</span>
            <h2 style={resultTitleStyle}>运输失败</h2>
          </div>

          <div style={resultDetailsStyle}>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>运输状态</span>
              <span data-testid="failure-result-status" style={failBadgeStyle}>
                失败
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>路线 ID</span>
              <span
                data-testid="failure-result-route-id"
                style={detailValueStyle}
              >
                {result.routeId}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>失败原因</span>
              <span
                data-testid="failure-result-reason"
                style={{
                  ...detailValueStyle,
                  color: '#dc2626',
                  fontWeight: 700,
                }}
              >
                {reasonLabels[result.failureReasonCode]}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>障碍类型</span>
              <span
                data-testid="failure-result-obstacle"
                style={detailValueStyle}
              >
                {result.obstacleTitle}
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>到达目的地</span>
              <span
                data-testid="failure-result-destination"
                style={detailValueStyle}
              >
                否
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>失败进度</span>
              <span
                data-testid="failure-result-progress"
                style={detailValueStyle}
              >
                {Math.round(result.failureProgress * 100)}%
              </span>
            </div>
            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>动画结果</span>
              <span
                data-testid="failure-result-outcome"
                style={{
                  ...detailValueStyle,
                  color: isSkipped ? '#7c3aed' : '#dc2626',
                  fontWeight: 700,
                }}
              >
                {outcomeLabels[result.animationOutcome]}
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
              <span
                data-testid="failure-result-elapsed"
                style={detailValueStyle}
              >
                {Math.round(result.elapsedSeconds ?? 0)} 秒
              </span>
            </div>
          </div>

          <div style={descSectionStyle}>
            <h3 style={descTitleStyle}>失败说明</h3>
            <p data-testid="failure-result-description" style={descTextStyle}>
              {result.failureDescription}
            </p>
          </div>

          <div style={correctionSectionStyle}>
            <h3 style={correctionTitleStyle}>建议修改</h3>
            <p
              data-testid="failure-result-suggestion"
              style={correctionTextStyle}
            >
              {result.correctionSuggestion}
            </p>
            <a
              data-testid="failure-result-return-link"
              href={result.returnPath}
              style={returnLinkStyle}
            >
              {result.returnPath}
            </a>
          </div>

          <div style={teachingNoteSectionStyle}>
            <h3 style={teachingNoteTitleStyle}>教学说明</h3>
            <p style={teachingNoteTextStyle}>{result.teachingNote}</p>
          </div>
        </section>

        <div style={actionsStyle}>
          <a href={result.returnPath} style={linkButtonStyle}>
            返回修改
          </a>
          <a
            href="/student/transport-failure-animation"
            style={linkButtonSecondaryStyle}
          >
            重新查看失败动画
          </a>
          <a href="/student" style={linkButtonSecondaryStyle}>
            返回学生主页
          </a>
        </div>

        <section style={scopeBlockStyle}>
          <h3 style={smallTitleStyle}>教学范围说明</h3>
          <ul style={scopeListStyle}>
            <li>Day95 只做错误路线障碍失败动画和最小失败结果承接页。</li>
            <li>Day96 才做实验结束、重做和只读回放。</li>
            <li>本结果页不实现完整实验锁定、重做流程或最终评分。</li>
          </ul>
        </section>

        <section style={logSectionStyle}>
          <h3 style={smallTitleStyle}>操作日志</h3>
          <ol data-testid="failure-result-operation-log" style={logListStyle}>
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
const headerStyle: CSSProperties = { marginBottom: '24px' }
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
  border: '2px solid #dc2626',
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
const failIconStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  background: '#fef2f2',
  color: '#dc2626',
  fontSize: '20px',
  fontWeight: 700,
}
const resultTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: '22px',
  color: '#dc2626',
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
const detailLabelStyle: CSSProperties = { fontSize: '14px', color: '#6b7280' }
const detailValueStyle: CSSProperties = {
  fontSize: '14px',
  color: '#1f2937',
  fontWeight: 500,
}
const failBadgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: '4px',
  background: '#fef2f2',
  color: '#dc2626',
  fontSize: '13px',
  fontWeight: 700,
}
const descSectionStyle: CSSProperties = { marginBottom: '16px' }
const descTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '15px',
  color: '#374151',
}
const descTextStyle: CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: '#4c5962',
  lineHeight: 1.6,
}
const correctionSectionStyle: CSSProperties = {
  padding: '14px',
  background: '#eff6ff',
  borderRadius: '8px',
  border: '1px solid #bfdbfe',
  marginBottom: '16px',
}
const correctionTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '15px',
  color: '#1e40af',
}
const correctionTextStyle: CSSProperties = {
  margin: '0 0 10px',
  fontSize: '14px',
  color: '#374151',
  lineHeight: 1.6,
}
const returnLinkStyle: CSSProperties = {
  display: 'inline-block',
  fontSize: '13px',
  color: '#2563eb',
  textDecoration: 'underline',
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
  border: '1px solid #dc2626',
  borderRadius: '6px',
  background: '#dc2626',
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
const logItemStyle: CSSProperties = { fontSize: '12px', color: '#4c5962' }
