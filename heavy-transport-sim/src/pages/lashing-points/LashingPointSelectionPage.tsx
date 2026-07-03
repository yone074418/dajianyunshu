import { useState, type CSSProperties } from 'react'
import {
  createLashingPointSelection,
  toggleLashingPointSelection,
  evaluateLashingPointContinueGate,
  getResolvedLashingPoints,
  createLashingPointOperationLog,
} from '../../rules/lashing-points/lashingPointRules'
import type {
  LashingPointId,
  LashingPointSelectionState,
  LashingPointOperationLog,
} from '../../types/lashing-points'

export default function LashingPointSelectionPage() {
  const [selectionState, setSelectionState] =
    useState<LashingPointSelectionState>(createLashingPointSelection)
  const [logs, setLogs] = useState<LashingPointOperationLog[]>(() => [
    createLashingPointOperationLog('view_lashing_point_selection', {
      result: 'info',
      message: '查看绑扎点选择页面',
    }),
  ])
  const [feedback, setFeedback] = useState<{
    message: string
    type: 'success' | 'blocked' | 'error'
  } | null>(null)

  const resolvedPoints = getResolvedLashingPoints(
    selectionState.selectedPointIds,
  )

  const appendLog = (log: LashingPointOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleTogglePoint = (pointId: LashingPointId) => {
    const { state, log, accepted, reason } = toggleLashingPointSelection(
      selectionState,
      pointId,
    )
    appendLog(log)
    if (accepted) {
      setSelectionState(state)
      setFeedback({ message: reason, type: 'success' })
    } else {
      setFeedback({ message: reason, type: 'blocked' })
    }
  }

  const handleContinue = () => {
    const preparationComplete = true
    const { canContinue, log, error, reason } =
      evaluateLashingPointContinueGate(selectionState, preparationComplete)
    appendLog(log)
    if (canContinue) {
      setFeedback({ message: reason, type: 'success' })
    } else {
      setFeedback({ message: error?.message ?? reason, type: 'blocked' })
      setSelectionState((prev) => ({
        ...prev,
        status: 'blocked',
        canContinue: false,
        lastError: error,
        updatedAt: new Date().toISOString(),
      }))
    }
  }

  const selectedCount = selectionState.selectedPointIds.length

  return (
    <div data-testid="lashing-point-selection-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>四个绑扎点选择与高亮</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day87 只做点位选择和高亮，不做钢丝绳连接。
          </p>
        </div>
        <div style={headerBadgeStyle}>
          <span data-testid="selected-count" style={badgeStyle}>
            已选择 {selectedCount} / 4
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={pointsPanelStyle}>
          <h2 style={sectionTitleStyle}>可选绑扎点</h2>
          <p style={teachingNoteStyle}>
            以下四个绑扎点位于货物四角，用于连接钢丝绳约束货物位移。请依次选择四个不同点位。
          </p>

          <div data-testid="lashing-point-grid" style={pointGridStyle}>
            {resolvedPoints.map((point) => (
              <div
                key={point.id}
                data-testid={`lashing-point-card-${point.id}`}
                style={{
                  ...pointCardStyle,
                  borderColor: point.highlighted ? '#2563eb' : '#d1d5db',
                  background: point.highlighted ? '#eff6ff' : '#fff',
                }}
              >
                <div style={pointCardHeaderStyle}>
                  <span style={pointIdBadgeStyle}>{point.id}</span>
                  <span style={pointNameStyle}>{point.name}</span>
                </div>
                <p style={pointDescStyle}>{point.description}</p>
                <p style={pointPositionStyle}>
                  位置：({point.position.x}, {point.position.y},{' '}
                  {point.position.z})
                </p>
                <p style={pointTeachingStyle}>{point.teachingNote}</p>
                <div style={pointActionsStyle}>
                  <button
                    data-testid={`toggle-point-${point.id}`}
                    onClick={() => handleTogglePoint(point.id)}
                    style={
                      point.highlighted
                        ? unselectButtonStyle
                        : selectButtonStyle
                    }
                  >
                    {point.highlighted ? '取消选择' : '选择绑扎点'}
                  </button>
                </div>
                {point.highlighted && (
                  <span
                    data-testid={`highlight-indicator-${point.id}`}
                    style={highlightBadgeStyle}
                  >
                    ✓ 已选中高亮
                  </span>
                )}
              </div>
            ))}
          </div>

          {feedback && (
            <div
              data-testid="lashing-point-feedback"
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

          <section style={continueSectionStyle}>
            <button
              data-testid="continue-button"
              onClick={handleContinue}
              disabled={!selectionState.canContinue}
              style={
                selectionState.canContinue
                  ? continueButtonStyle
                  : continueButtonDisabledStyle
              }
            >
              进入钢丝绳连接
            </button>
            {!selectionState.canContinue && (
              <p
                data-testid="continue-disabled-reason"
                style={disabledReasonStyle}
              >
                {selectedCount === 0 && '请先选择绑扎点。'}
                {selectedCount > 0 &&
                  selectedCount < 4 &&
                  `还需要选择 ${4 - selectedCount} 个绑扎点，才能进入钢丝绳连接。`}
                {selectedCount === 4 &&
                  selectionState.status === 'duplicate' &&
                  '存在重复绑扎点，请取消重复的点位。'}
              </p>
            )}
          </section>

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day87 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day87 只做绑扎点选择和高亮，不做钢丝绳连接。</li>
              <li>
                Day88 才做钢丝绳连接和夹角显示（连接两端正确，夹角随点位变化）。
              </li>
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
            <h2 style={sectionTitleStyle}>已选绑扎点</h2>
            {selectedCount === 0 ? (
              <p data-testid="no-selected-points" style={emptyStateStyle}>
                尚未选择任何绑扎点。请点击绑扎点卡片上的"选择绑扎点"按钮。
              </p>
            ) : (
              <div data-testid="selected-points-list" style={selectedListStyle}>
                {selectionState.selectedPointIds.map((pointId) => {
                  const point = resolvedPoints.find((p) => p.id === pointId)
                  return (
                    <div key={pointId} style={selectedItemStyle}>
                      <span style={selectedPointNameStyle}>
                        {point?.name ?? pointId}
                      </span>
                      <span style={selectedPointIdStyle}>{pointId}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>点击绑扎点卡片选择该点。</li>
              <li>已选点会高亮显示。</li>
              <li>再次点击或点击"取消选择"可取消选择。</li>
              <li>不能重复选择同一个点。</li>
              <li>必须选择 4 个不同点才能进入下一步。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有绑扎判断均为教学规则，不宣称可替代真实绑扎力计算或钢丝绳受力校核。Day87
              只做点位选择和高亮，不做钢丝绳连接、夹角显示或绑扎评分。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="lashing-point-operation-log" style={logListStyle}>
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

const pointsPanelStyle: CSSProperties = {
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

const pointGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: '16px',
}

const pointCardStyle: CSSProperties = {
  border: '2px solid #d1d5db',
  borderRadius: '8px',
  padding: '16px',
  transition: 'border-color 0.2s, background 0.2s',
}

const pointCardHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  marginBottom: '8px',
}

const pointIdBadgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '4px',
  background: '#e5e7eb',
  fontSize: '12px',
  fontWeight: 600,
  color: '#374151',
}

const pointNameStyle: CSSProperties = {
  fontSize: '18px',
  fontWeight: 700,
  color: '#1f2937',
}

const pointDescStyle: CSSProperties = {
  fontSize: '14px',
  color: '#4c5962',
  margin: '0 0 8px',
  lineHeight: 1.5,
}

const pointPositionStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
  margin: '0 0 8px',
}

const pointTeachingStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
  margin: '0 0 12px',
  fontStyle: 'italic',
}

const pointActionsStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
}

const selectButtonStyle: CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #2563eb',
  borderRadius: '4px',
  background: '#2563eb',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
}

const unselectButtonStyle: CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #dc2626',
  borderRadius: '4px',
  background: '#fff',
  color: '#dc2626',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
}

const highlightBadgeStyle: CSSProperties = {
  display: 'inline-block',
  marginTop: '8px',
  padding: '2px 8px',
  borderRadius: '4px',
  background: '#dbeafe',
  color: '#2563eb',
  fontSize: '12px',
  fontWeight: 600,
}

const feedbackStyle: CSSProperties = {
  marginTop: '16px',
  padding: '12px 16px',
  border: '2px solid',
  borderRadius: '8px',
  fontSize: '14px',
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

const emptyStateStyle: CSSProperties = {
  color: '#9ca3af',
  fontSize: '14px',
  fontStyle: 'italic',
}

const selectedListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
}

const selectedItemStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 12px',
  background: '#eff6ff',
  borderRadius: '6px',
  border: '1px solid #bfdbfe',
}

const selectedPointNameStyle: CSSProperties = {
  fontWeight: 600,
  fontSize: '14px',
  color: '#1e40af',
}

const selectedPointIdStyle: CSSProperties = {
  fontSize: '12px',
  color: '#6b7280',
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
