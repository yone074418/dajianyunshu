import { useState, type CSSProperties } from 'react'
import {
  createTransportPrecheckReview,
  evaluateTransportPrecheckReadiness,
  confirmTransportPrecheck,
  createTransportPrecheckOperationLog,
  collectPrecheckItems,
  classifyPrecheckItems,
} from '../../rules/transport-precheck/transportPrecheckRules'
import type {
  TransportPrecheckReview,
  TransportPrecheckOperationLog,
  TransportPrecheckItemId,
} from '../../types/transport-precheck'
import type { TransportKeyResult } from '../../types/transport-summary'

const statusLabels: Record<string, string> = {
  passed: '通过',
  risk: '风险',
  blocked: '阻断',
  missing: '缺失',
}

const statusColors: Record<string, string> = {
  passed: '#16a34a',
  risk: '#d97706',
  blocked: '#dc2626',
  missing: '#dc2626',
}

const severityLabels: Record<string, string> = {
  info: '信息',
  warning: '警告',
  blocking: '阻断',
}

const stageIcons: Record<TransportPrecheckItemId, string> = {
  vehicle_selection: '🚛',
  route_selection: '🗺️',
  vehicle_group: '🔗',
  cargo_loading: '📦',
  lashing: '🔒',
}

// Mock function to simulate fetching key results from Day92
// In a real implementation, this would come from a store or API
function mockFetchKeyResults(): TransportKeyResult[] {
  return [
    {
      id: 'vehicle_selection',
      title: '配车结果',
      stageName: '配车阶段',
      sourceModule: 'vehicle-combinations',
      exists: true,
      passed: true,
      traceable: true,
      status: 'pass',
      summary: '配车结果已通过，车辆配置符合要求。',
      teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
    },
    {
      id: 'route_selection',
      title: '路线结果',
      stageName: '路线勘测阶段',
      sourceModule: 'route-survey',
      exists: true,
      passed: true,
      traceable: true,
      status: 'pass',
      summary: '路线结果已通过，路线勘测完成。',
      teachingNote: '路线勘测阶段确定运输路线、检查障碍和获取路线建议。',
    },
    {
      id: 'vehicle_group',
      title: '车组结果',
      stageName: '车组配置阶段',
      sourceModule: 'trailer-selection',
      exists: true,
      passed: true,
      traceable: true,
      status: 'pass',
      summary: '车组结果已通过，车组配置完成。',
      teachingNote: '车组配置阶段确定挂车轴线、液压支撑和最终车组方案。',
    },
    {
      id: 'cargo_loading',
      title: '装车结果',
      stageName: '货物装车阶段',
      sourceModule: 'cargo-placement',
      exists: true,
      passed: true,
      traceable: true,
      status: 'pass',
      summary: '装车结果已通过，货物放置正确。',
      teachingNote: '货物装车阶段完成货物放置、重心检查、载荷反馈和装车评分。',
    },
    {
      id: 'lashing',
      title: '绑扎结果',
      stageName: '绑扎加固阶段',
      sourceModule: 'lashing-finish',
      exists: true,
      passed: true,
      traceable: true,
      status: 'pass',
      summary: '绑扎结果已通过，绑扎加固完成。',
      teachingNote:
        '绑扎加固阶段完成工具选择、准备顺序、绑扎点选择、钢丝绳连接、规则检查和收尾操作。',
    },
  ]
}

export default function TransportPrecheckPage() {
  const [review, setReview] = useState<TransportPrecheckReview>(() => {
    const keyResults = mockFetchKeyResults()
    return createTransportPrecheckReview(keyResults)
  })
  const [logs, setLogs] = useState<TransportPrecheckOperationLog[]>(() => [
    createTransportPrecheckOperationLog('view_transport_precheck', {
      result: 'info',
      message: '查看运输前复验页面',
    }),
  ])

  const appendLog = (log: TransportPrecheckOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleRecheck = () => {
    const keyResults = mockFetchKeyResults()
    const items = collectPrecheckItems(keyResults)
    const { review: newReview, log } = evaluateTransportPrecheckReadiness(items)
    appendLog(
      createTransportPrecheckOperationLog('collect_transport_precheck_items', {
        result: 'info',
        message: '重新收集复验项。',
      }),
    )
    appendLog(log)
    setReview(newReview)
  }

  const handleConfirm = () => {
    if (review.status === 'ready_with_risk') {
      const confirmedReview = confirmTransportPrecheck(review)
      appendLog(
        createTransportPrecheckOperationLog('precheck_risk_acknowledged', {
          result: 'success',
          message: '风险项已确认，可以进入运输动画准备状态。',
        }),
      )
      setReview(confirmedReview)
    }
  }

  const handleTryEnter = () => {
    if (!review.canStartTransportAnimation) {
      appendLog(
        createTransportPrecheckOperationLog('transport_precheck_blocked', {
          result: 'blocked',
          message: `运输动画准备被阻止：${review.blockedReasons.length} 项阻断。`,
        }),
      )
    } else {
      appendLog(
        createTransportPrecheckOperationLog('confirm_transport_precheck', {
          result: 'success',
          message: '运输前复验通过，可以进入运输动画准备状态。',
        }),
      )
    }
  }

  const handleReturnToModify = (itemId: TransportPrecheckItemId) => {
    appendLog(
      createTransportPrecheckOperationLog('return_to_modify_precheck_item', {
        itemId,
        result: 'info',
        message: `返回修改${review.items.find((i) => i.id === itemId)?.title ?? itemId}。`,
      }),
    )
  }

  const { passedItems, riskItems, blockedItems } = classifyPrecheckItems(
    review.items,
  )

  return (
    <div data-testid="transport-precheck-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>运输前复验</h1>
          <p style={mutedTextStyle}>
            第14周：货物运输与六阶段闭环 — Day93
            只做运输前复验页面，不做运输动画。
          </p>
        </div>
        <div style={headerActionsStyle}>
          <button
            data-testid="recheck-button"
            onClick={handleRecheck}
            style={recheckButtonStyle}
          >
            重新复验
          </button>
          {review.status === 'ready_with_risk' && (
            <button
              data-testid="confirm-risk-button"
              onClick={handleConfirm}
              style={confirmRiskButtonStyle}
            >
              确认风险
            </button>
          )}
          <span
            data-testid="readiness-badge"
            style={{
              ...badgeStyle,
              background:
                review.status === 'ready'
                  ? '#dcfce7'
                  : review.status === 'ready_with_risk'
                    ? '#fef3c7'
                    : '#fef2f2',
              color:
                review.status === 'ready'
                  ? '#16a34a'
                  : review.status === 'ready_with_risk'
                    ? '#d97706'
                    : '#dc2626',
            }}
          >
            {review.status === 'ready'
              ? '可以进入运输动画'
              : review.status === 'ready_with_risk'
                ? '存在风险，需确认'
                : '无法进入运输动画'}
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>复验项状态</h2>
          <p style={teachingNoteStyle}>
            以下五类复验项是进入运输动画的前置条件。任何一项缺失或失败，都不能进入运输动画。
            风险项需要确认后才能继续。
          </p>

          {/* Passed Items Section */}
          {passedItems.length > 0 && (
            <div data-testid="passed-items-section" style={passedSectionStyle}>
              <h3 style={passedTitleStyle}>
                通过项（{passedItems.length} 项）
              </h3>
              <div style={itemsGridStyle}>
                {passedItems.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`passed-item-${item.id}`}
                    style={{
                      ...itemCardStyle,
                      borderColor: statusColors.passed,
                    }}
                  >
                    <div style={itemHeaderStyle}>
                      <span style={itemIconStyle}>{stageIcons[item.id]}</span>
                      <div style={itemTitleBlockStyle}>
                        <span style={itemTitleStyle}>{item.title}</span>
                        <span style={itemStageStyle}>{item.stageName}</span>
                      </div>
                      <span
                        data-testid={`item-status-${item.id}`}
                        style={{
                          ...itemStatusBadgeStyle,
                          background: `${statusColors.passed}20`,
                          color: statusColors.passed,
                        }}
                      >
                        {statusLabels.passed}
                      </span>
                    </div>
                    <p style={itemSummaryStyle}>{item.summary}</p>
                    <div style={itemMetaStyle}>
                      <span style={itemMetaItemStyle}>
                        来源：{item.sourceModule}
                      </span>
                      {item.sourceRecordId && (
                        <span style={itemMetaItemStyle}>
                          记录：{item.sourceRecordId}
                        </span>
                      )}
                      <span style={itemMetaItemStyle}>
                        严重性：{severityLabels[item.severity]}
                      </span>
                    </div>
                    <p style={teachingItemNoteStyle}>{item.teachingNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Risk Items Section */}
          {riskItems.length > 0 && (
            <div data-testid="risk-items-section" style={riskSectionStyle}>
              <h3 style={riskTitleStyle}>风险项（{riskItems.length} 项）</h3>
              <div style={itemsGridStyle}>
                {riskItems.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`risk-item-${item.id}`}
                    style={{
                      ...itemCardStyle,
                      borderColor: statusColors.risk,
                    }}
                  >
                    <div style={itemHeaderStyle}>
                      <span style={itemIconStyle}>{stageIcons[item.id]}</span>
                      <div style={itemTitleBlockStyle}>
                        <span style={itemTitleStyle}>{item.title}</span>
                        <span style={itemStageStyle}>{item.stageName}</span>
                      </div>
                      <span
                        data-testid={`item-status-${item.id}`}
                        style={{
                          ...itemStatusBadgeStyle,
                          background: `${statusColors.risk}20`,
                          color: statusColors.risk,
                        }}
                      >
                        {statusLabels.risk}
                      </span>
                    </div>
                    <p style={itemSummaryStyle}>{item.summary}</p>
                    <div style={itemMetaStyle}>
                      <span style={itemMetaItemStyle}>
                        来源：{item.sourceModule}
                      </span>
                      {item.sourceRecordId && (
                        <span style={itemMetaItemStyle}>
                          记录：{item.sourceRecordId}
                        </span>
                      )}
                      <span style={itemMetaItemStyle}>
                        严重性：{severityLabels[item.severity]}
                      </span>
                    </div>
                    {item.riskReasons.length > 0 && (
                      <div
                        data-testid={`risk-reasons-${item.id}`}
                        style={riskReasonsStyle}
                      >
                        <strong>风险原因：</strong>
                        <ul style={riskReasonsListStyle}>
                          {item.riskReasons.map((reason, i) => (
                            <li key={i} style={riskReasonItemStyle}>
                              {reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p style={teachingItemNoteStyle}>{item.teachingNote}</p>
                    {item.returnPath && (
                      <a
                        data-testid={`return-link-${item.id}`}
                        href={item.returnPath}
                        onClick={() => handleReturnToModify(item.id)}
                        style={returnLinkStyle}
                      >
                        {item.returnLabel}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Blocked Items Section */}
          {blockedItems.length > 0 && (
            <div
              data-testid="blocked-items-section"
              style={blockedSectionStyle}
            >
              <h3 style={blockedTitleStyle}>
                阻断项（{blockedItems.length} 项）
              </h3>
              <div style={itemsGridStyle}>
                {blockedItems.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`blocked-item-${item.id}`}
                    style={{
                      ...itemCardStyle,
                      borderColor: statusColors.blocked,
                    }}
                  >
                    <div style={itemHeaderStyle}>
                      <span style={itemIconStyle}>{stageIcons[item.id]}</span>
                      <div style={itemTitleBlockStyle}>
                        <span style={itemTitleStyle}>{item.title}</span>
                        <span style={itemStageStyle}>{item.stageName}</span>
                      </div>
                      <span
                        data-testid={`item-status-${item.id}`}
                        style={{
                          ...itemStatusBadgeStyle,
                          background: `${statusColors.blocked}20`,
                          color: statusColors.blocked,
                        }}
                      >
                        {statusLabels[item.status]}
                      </span>
                    </div>
                    <p style={itemSummaryStyle}>{item.summary}</p>
                    <div style={itemMetaStyle}>
                      <span style={itemMetaItemStyle}>
                        来源：{item.sourceModule}
                      </span>
                      {item.sourceRecordId && (
                        <span style={itemMetaItemStyle}>
                          记录：{item.sourceRecordId}
                        </span>
                      )}
                      <span style={itemMetaItemStyle}>
                        严重性：{severityLabels[item.severity]}
                      </span>
                    </div>
                    {item.blockedReasons.length > 0 && (
                      <div
                        data-testid={`blocked-reasons-${item.id}`}
                        style={blockedReasonsStyle}
                      >
                        <strong>阻断原因：</strong>
                        <ul style={blockedReasonsListStyle}>
                          {item.blockedReasons.map((reason, i) => (
                            <li key={i} style={blockedReasonItemStyle}>
                              {reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p style={teachingItemNoteStyle}>{item.teachingNote}</p>
                    {item.returnPath && (
                      <a
                        data-testid={`return-link-${item.id}`}
                        href={item.returnPath}
                        onClick={() => handleReturnToModify(item.id)}
                        style={returnLinkStyle}
                      >
                        {item.returnLabel}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <section style={continueSectionStyle}>
            <button
              data-testid="enter-transport-animation-button"
              onClick={handleTryEnter}
              disabled={!review.canStartTransportAnimation}
              style={
                review.canStartTransportAnimation
                  ? continueButtonStyle
                  : continueButtonDisabledStyle
              }
            >
              进入运输动画准备状态
            </button>
            {!review.canStartTransportAnimation && (
              <p
                data-testid="enter-transport-animation-disabled-reason"
                style={disabledReasonStyle}
              >
                {review.nextAction}
              </p>
            )}
            {review.status === 'ready_with_risk' &&
              !review.canStartTransportAnimation && (
                <p style={riskConfirmationHintStyle}>
                  存在风险项，请点击“确认风险”按钮后再尝试进入。
                </p>
              )}
          </section>

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day93 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day93 只做运输前复验页面，展示通过项、风险项和阻断项。</li>
              <li>Day94 才做正确路线运输动画。</li>
              <li>Day95 才做错误路线障碍失败动画。</li>
              <li>Day96 才做实验结束、重做和只读回放。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>复验状态</h2>
            <div style={statusBlockStyle}>
              <p style={statusItemStyle}>通过项：{passedItems.length} 项</p>
              <p style={statusItemStyle}>风险项：{riskItems.length} 项</p>
              <p style={statusItemStyle}>阻断项：{blockedItems.length} 项</p>
              <p data-testid="readiness-status" style={statusItemStyle}>
                运输动画准备：
                {review.canStartTransportAnimation ? '就绪' : '未就绪'}
              </p>
              {review.status === 'ready_with_risk' && (
                <p style={riskStatusItemStyle}>需要学生确认：是</p>
              )}
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>查看五类复验项状态。</li>
              <li>如有风险项，请确认风险后继续。</li>
              <li>如有阻断项，请返回对应阶段修改。</li>
              <li>所有复验项通过后，点击“进入运输动画准备状态”。</li>
              <li>可点击“重新复验”刷新状态。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统运输前复验检查为教学简化门控，不替代真实运输前安全检查或工程验收。
              复验规则基于教学简化判断，实际运输需要更严格的 engineering
              review。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol
              data-testid="transport-precheck-operation-log"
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

const confirmRiskButtonStyle: CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #d97706',
  borderRadius: '4px',
  background: '#fef3c7',
  color: '#92400e',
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

const passedSectionStyle: CSSProperties = {
  marginBottom: '20px',
}

const passedTitleStyle: CSSProperties = {
  fontSize: '16px',
  color: '#16a34a',
  margin: '0 0 12px',
}

const riskSectionStyle: CSSProperties = {
  marginBottom: '20px',
}

const riskTitleStyle: CSSProperties = {
  fontSize: '16px',
  color: '#d97706',
  margin: '0 0 12px',
}

const blockedSectionStyle: CSSProperties = {
  marginBottom: '20px',
}

const blockedTitleStyle: CSSProperties = {
  fontSize: '16px',
  color: '#dc2626',
  margin: '0 0 12px',
}

const itemsGridStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
}

const itemCardStyle: CSSProperties = {
  border: '2px solid',
  borderRadius: '8px',
  padding: '14px',
  background: '#fff',
}

const itemHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  marginBottom: '8px',
}

const itemIconStyle: CSSProperties = {
  fontSize: '24px',
}

const itemTitleBlockStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
}

const itemTitleStyle: CSSProperties = {
  fontSize: '16px',
  fontWeight: 700,
  color: '#1f2937',
}

const itemStageStyle: CSSProperties = {
  fontSize: '12px',
  color: '#6b7280',
}

const itemStatusBadgeStyle: CSSProperties = {
  padding: '3px 10px',
  borderRadius: '4px',
  fontSize: '13px',
  fontWeight: 700,
}

const itemSummaryStyle: CSSProperties = {
  margin: '0 0 6px',
  fontSize: '14px',
  color: '#374151',
}

const itemMetaStyle: CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  marginBottom: '6px',
}

const itemMetaItemStyle: CSSProperties = {
  fontSize: '12px',
  color: '#9ca3af',
}

const riskReasonsStyle: CSSProperties = {
  margin: '8px 0',
  padding: '8px 12px',
  background: '#fef3c7',
  border: '1px solid #fde68a',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#92400e',
}

const riskReasonsListStyle: CSSProperties = {
  margin: '4px 0 0',
  paddingLeft: '16px',
}

const riskReasonItemStyle: CSSProperties = {
  marginBottom: '2px',
}

const blockedReasonsStyle: CSSProperties = {
  margin: '8px 0',
  padding: '8px 12px',
  background: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#dc2626',
}

const blockedReasonsListStyle: CSSProperties = {
  margin: '4px 0 0',
  paddingLeft: '16px',
}

const blockedReasonItemStyle: CSSProperties = {
  marginBottom: '2px',
}

const teachingItemNoteStyle: CSSProperties = {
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

const riskConfirmationHintStyle: CSSProperties = {
  fontSize: '13px',
  color: '#d97706',
  margin: '4px 0 0',
}

const scopeBlockStyle: CSSProperties = {
  marginTop: '24px',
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

const riskStatusItemStyle: CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: '#d97706',
  fontWeight: 600,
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
