import { useState, type CSSProperties } from 'react'
import {
  createTransportInputSummary,
  evaluateTransportReadiness,
  collectCompletedTransportKeyResults,
  createTransportSummaryOperationLog,
} from '../../rules/transport-summary/transportSummaryRules'
import type {
  TransportInputSummary,
  TransportKeyResultId,
  TransportSummaryOperationLog,
} from '../../types/transport-summary'

const statusLabels: Record<string, string> = {
  pass: '通过',
  fail: '未通过',
  missing: '缺失',
  blocked: '不可追溯',
  unknown: '未知',
}

const statusColors: Record<string, string> = {
  pass: '#16a34a',
  fail: '#dc2626',
  missing: '#dc2626',
  blocked: '#d97706',
  unknown: '#6b7280',
}

const stageIcons: Record<TransportKeyResultId, string> = {
  vehicle_selection: '🚛',
  route_selection: '🗺️',
  vehicle_group: '🔗',
  cargo_loading: '📦',
  lashing: '🔒',
}

export default function TransportSummaryPage() {
  const [summary, setSummary] = useState<TransportInputSummary>(() =>
    createTransportInputSummary(),
  )
  const [logs, setLogs] = useState<TransportSummaryOperationLog[]>(() => [
    createTransportSummaryOperationLog('view_transport_input_summary', {
      result: 'info',
      message: '查看运输前关键结果汇总页面',
    }),
  ])

  const appendLog = (log: TransportSummaryOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleRecheck = () => {
    const keyResults = collectCompletedTransportKeyResults()
    const { summary: newSummary, log } = evaluateTransportReadiness(keyResults)
    appendLog(
      createTransportSummaryOperationLog('collect_transport_key_results', {
        result: 'info',
        message: '重新收集已完成前序模块的关键结果。',
      }),
    )
    appendLog(log)
    setSummary(newSummary)
  }

  const handleTryEnter = () => {
    if (!summary.canEnterTransport) {
      appendLog(
        createTransportSummaryOperationLog('transport_entry_blocked', {
          result: 'blocked',
          message: `运输进入被阻止：${summary.blockedReasons.length} 项未满足。`,
        }),
      )
    } else {
      appendLog(
        createTransportSummaryOperationLog('transport_entry_allowed', {
          result: 'success',
          message: '可以进入运输阶段。',
        }),
      )
    }
  }

  const handleReturnToFix = (resultId: TransportKeyResultId) => {
    appendLog(
      createTransportSummaryOperationLog('return_to_fix_key_result', {
        resultId,
        result: 'info',
        message: `返回修改${summary.keyResults.find((r) => r.id === resultId)?.title ?? resultId}。`,
      }),
    )
  }

  const passedCount = summary.keyResults.filter(
    (r) => r.status === 'pass',
  ).length

  return (
    <div data-testid="transport-summary-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>运输前关键结果汇总</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — Day92
            汇总前序五类关键结果并执行运输入口门控。
          </p>
        </div>
        <div style={headerActionsStyle}>
          <button
            data-testid="recheck-button"
            onClick={handleRecheck}
            style={recheckButtonStyle}
          >
            重新检查
          </button>
          <span
            data-testid="readiness-badge"
            style={{
              ...badgeStyle,
              background: summary.canEnterTransport ? '#dcfce7' : '#fef2f2',
              color: summary.canEnterTransport ? '#16a34a' : '#dc2626',
            }}
          >
            {summary.canEnterTransport ? '可以进入运输' : '无法进入运输'}
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>五类关键结果</h2>
          <p style={teachingNoteStyle}>
            以下五类结果是进入运输阶段的前置条件。任何一项缺失或失败，都不能进入运输。
          </p>

          <div data-testid="key-results-list" style={resultsGridStyle}>
            {summary.keyResults.map((result) => (
              <div
                key={result.id}
                data-testid={`key-result-${result.id}`}
                style={{
                  ...resultCardStyle,
                  borderColor: statusColors[result.status],
                }}
              >
                <div style={resultHeaderStyle}>
                  <span style={resultIconStyle}>{stageIcons[result.id]}</span>
                  <div style={resultTitleBlockStyle}>
                    <span style={resultTitleStyle}>{result.title}</span>
                    <span style={resultStageStyle}>{result.stageName}</span>
                  </div>
                  <span
                    data-testid={`result-status-${result.id}`}
                    style={{
                      ...resultStatusBadgeStyle,
                      background: `${statusColors[result.status]}20`,
                      color: statusColors[result.status],
                    }}
                  >
                    {statusLabels[result.status]}
                  </span>
                </div>
                <p style={resultSummaryStyle}>{result.summary}</p>
                <div style={resultMetaStyle}>
                  <span style={resultMetaItemStyle}>
                    来源：{result.sourceModule}
                  </span>
                  {result.sourceRecordId && (
                    <span style={resultMetaItemStyle}>
                      记录：{result.sourceRecordId}
                    </span>
                  )}
                  <span style={resultMetaItemStyle}>
                    可追溯：{result.traceable ? '是' : '否'}
                  </span>
                </div>
                {result.missingReason && (
                  <p
                    data-testid={`missing-reason-${result.id}`}
                    style={missingReasonStyle}
                  >
                    {result.missingReason}
                  </p>
                )}
                {result.failedReason && (
                  <p
                    data-testid={`failed-reason-${result.id}`}
                    style={failedReasonStyle}
                  >
                    {result.failedReason}
                  </p>
                )}
                <p style={teachingResultNoteStyle}>{result.teachingNote}</p>
                {result.returnPath && result.status !== 'pass' && (
                  <a
                    data-testid={`return-link-${result.id}`}
                    href={result.returnPath}
                    onClick={() => handleReturnToFix(result.id)}
                    style={returnLinkStyle}
                  >
                    返回{result.stageName}修改
                  </a>
                )}
              </div>
            ))}
          </div>

          {summary.blockedReasons.length > 0 && (
            <div data-testid="blocked-reasons" style={blockedSectionStyle}>
              <h3 style={smallTitleStyle}>
                阻止进入运输的原因（{summary.blockedReasons.length} 项）
              </h3>
              <ul style={blockedListStyle}>
                {summary.blockedReasons.map((reason, i) => (
                  <li key={i} style={blockedItemStyle}>
                    <strong>{reason.message}</strong>
                    {reason.returnPath && (
                      <span style={blockedReturnStyle}>
                        （返回路径：{reason.returnPath}）
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section style={continueSectionStyle}>
            <button
              data-testid="enter-transport-button"
              onClick={handleTryEnter}
              disabled={!summary.canEnterTransport}
              style={
                summary.canEnterTransport
                  ? continueButtonStyle
                  : continueButtonDisabledStyle
              }
            >
              进入运输阶段
            </button>
            {!summary.canEnterTransport && (
              <p
                data-testid="enter-transport-disabled-reason"
                style={disabledReasonStyle}
              >
                {summary.nextAction}
              </p>
            )}
          </section>

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day92 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day92 汇总配车、路线、车组、装车和绑扎五类关键结果。</li>
              <li>缺少、失败或不可追溯的关键结果会阻止进入运输。</li>
              <li>
                Day93 运输前复验页面已由 /student/transport-precheck 承接。
              </li>
              <li>Day94 才做正确路线运输动画。</li>
              <li>Day95 才做错误路线障碍失败动画。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>汇总状态</h2>
            <div style={statusBlockStyle}>
              <p style={statusItemStyle}>
                关键结果：{passedCount} / {summary.keyResults.length} 通过
              </p>
              <p style={statusItemStyle}>
                阻断项：{summary.blockedReasons.length} 项
              </p>
              <p data-testid="readiness-status" style={statusItemStyle}>
                运输准备：{summary.canEnterTransport ? '就绪' : '未就绪'}
              </p>
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>查看五类关键结果状态。</li>
              <li>如有缺失或失败项，返回对应阶段修改。</li>
              <li>所有结果通过后，点击"进入运输阶段"。</li>
              <li>可点击"重新检查"刷新状态。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统运输前汇总检查为教学简化门控，不替代真实运输前安全检查或工程验收。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol
              data-testid="transport-summary-operation-log"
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

const recheckButtonStyle: CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #2563eb',
  borderRadius: '4px',
  background: '#fff',
  color: '#2563eb',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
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
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const panelStyle: CSSProperties = {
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

const resultsGridStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
}

const resultCardStyle: CSSProperties = {
  border: '2px solid',
  borderRadius: '8px',
  padding: '14px',
  background: '#fff',
}

const resultHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  marginBottom: '8px',
}

const resultIconStyle: CSSProperties = {
  fontSize: '24px',
}

const resultTitleBlockStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
}

const resultTitleStyle: CSSProperties = {
  fontSize: '16px',
  fontWeight: 700,
  color: '#1f2937',
}

const resultStageStyle: CSSProperties = {
  fontSize: '12px',
  color: '#6b7280',
}

const resultStatusBadgeStyle: CSSProperties = {
  padding: '3px 10px',
  borderRadius: '4px',
  fontSize: '13px',
  fontWeight: 700,
}

const resultSummaryStyle: CSSProperties = {
  margin: '0 0 6px',
  fontSize: '14px',
  color: '#374151',
}

const resultMetaStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  marginBottom: '6px',
}

const resultMetaItemStyle: CSSProperties = {
  fontSize: '12px',
  color: '#9ca3af',
}

const missingReasonStyle: CSSProperties = {
  margin: '4px 0',
  padding: '6px 10px',
  background: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#dc2626',
}

const failedReasonStyle: CSSProperties = {
  margin: '4px 0',
  padding: '6px 10px',
  background: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#dc2626',
}

const teachingResultNoteStyle: CSSProperties = {
  margin: '4px 0 0',
  fontSize: '12px',
  color: '#9ca3af',
  fontStyle: 'italic',
}

const returnLinkStyle: CSSProperties = {
  display: 'inline-block',
  marginTop: '6px',
  fontSize: '13px',
  color: '#2563eb',
  textDecoration: 'underline',
  cursor: 'pointer',
}

const blockedSectionStyle: CSSProperties = {
  marginTop: '20px',
  padding: '14px',
  border: '2px solid #dc2626',
  borderRadius: '8px',
  background: '#fef2f2',
}

const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#263238',
  fontWeight: 600,
}

const blockedListStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '20px',
}

const blockedItemStyle: CSSProperties = {
  fontSize: '13px',
  color: '#991b1b',
  marginBottom: '4px',
}

const blockedReturnStyle: CSSProperties = {
  fontSize: '12px',
  color: '#6b7280',
}

const continueSectionStyle: CSSProperties = {
  marginTop: '24px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
}

const continueButtonStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #16a34a',
  borderRadius: '6px',
  background: '#16a34a',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '16px',
  fontWeight: 700,
}

const continueButtonDisabledStyle: CSSProperties = {
  padding: '12px 24px',
  border: '1px solid #9ca3af',
  borderRadius: '6px',
  background: '#e5e7eb',
  color: '#9ca3af',
  cursor: 'not-allowed',
  fontSize: '16px',
  fontWeight: 700,
}

const disabledReasonStyle: CSSProperties = {
  fontSize: '13px',
  color: '#dc2626',
  margin: 0,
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
