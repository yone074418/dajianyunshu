import { useState, type CSSProperties } from 'react'
import {
  createLashingFinishState,
  completeLashingFinishStep,
  resetLashingFinishState,
  getResolvedFinishSteps,
  createLashingFinishOperationLog,
} from '../../rules/lashing-finish/lashingFinishRules'
import type {
  LashingFinishStepId,
  LashingFinishState,
  LashingFinishOperationLog,
} from '../../types/lashing-finish'

const stepIcons: Record<LashingFinishStepId, string> = {
  tighten_chain_hoist: '🔗',
  place_anti_wear_liner: '🛡️',
}

const prerequisiteLabels: Record<string, string> = {
  tools_available: '绑扎工具可用',
  preparation_sequence_completed: 'Day86 准备顺序完成',
  four_lashing_points_selected: 'Day87 四个绑扎点已选择',
  wire_rope_connections_completed: 'Day88 钢丝绳连接完成',
  lashing_rules_passed: 'Day89 绑扎规则通过',
}

export default function LashingFinishPage() {
  const [finishState, setFinishState] = useState<LashingFinishState>(
    createLashingFinishState,
  )
  const [logs, setLogs] = useState<LashingFinishOperationLog[]>(() => [
    createLashingFinishOperationLog('view_lashing_finish', {
      result: 'info',
      message: '查看紧固葫芦和防磨衬垫收尾操作页面',
    }),
  ])
  const [feedback, setFeedback] = useState<{
    message: string
    type: 'success' | 'warning' | 'error' | 'blocked'
  } | null>(null)

  const allPrereqsPassed = finishState.prerequisiteChecks.every((c) => c.passed)
  const resolvedSteps = getResolvedFinishSteps(
    finishState.completedStepIds,
    allPrereqsPassed,
  )

  const appendLog = (log: LashingFinishOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleCompleteStep = (stepId: LashingFinishStepId) => {
    const { state, result, log } = completeLashingFinishStep(
      finishState,
      stepId,
    )
    appendLog(log)
    setFeedback({ message: result.reason, type: result.feedbackType })
    setFinishState(state)
  }

  const handleReset = () => {
    const { state, log } = resetLashingFinishState(finishState)
    appendLog(log)
    setFinishState(state)
    setFeedback({ message: '收尾操作已重置。', type: 'warning' })
  }

  const getStepActionButton = (stepId: LashingFinishStepId, status: string) => {
    if (status === 'completed') {
      return (
        <button
          data-testid={`step-done-${stepId}`}
          style={doneButtonStyle}
          disabled
        >
          已完成
        </button>
      )
    }
    if (status === 'locked') {
      return (
        <button
          data-testid={`step-locked-${stepId}`}
          style={lockedButtonStyle}
          onClick={() => handleCompleteStep(stepId)}
        >
          {resolvedSteps.find((s) => s.id === stepId)?.title ?? stepId}
        </button>
      )
    }
    return (
      <button
        data-testid={`step-action-${stepId}`}
        style={actionButtonStyle}
        onClick={() => handleCompleteStep(stepId)}
      >
        {resolvedSteps.find((s) => s.id === stepId)?.title ?? stepId}
      </button>
    )
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return '✅ 已完成'
      case 'available':
        return '👉 当前步骤'
      case 'locked':
        return '🔒 未解锁'
      default:
        return ''
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#16a34a'
      case 'available':
        return '#2563eb'
      case 'locked':
        return '#9ca3af'
      default:
        return '#6b7280'
    }
  }

  return (
    <div data-testid="lashing-finish-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>紧固葫芦和防磨衬垫收尾操作</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day90 只做收尾操作，不做 Day91 周模块验收。
          </p>
        </div>
        <div style={headerBadgeStyle}>
          <span
            data-testid="finish-status-badge"
            style={{
              ...badgeStyle,
              background:
                finishState.status === 'completed' ? '#dcfce7' : '#e5e7eb',
              color: finishState.status === 'completed' ? '#16a34a' : '#374151',
            }}
          >
            {finishState.status === 'not_started' && '未开始'}
            {finishState.status === 'prerequisite_blocked' && '前置条件未满足'}
            {finishState.status === 'in_progress' && '进行中'}
            {finishState.status === 'completed' && '已完成'}
            {finishState.status === 'blocked' && '被阻止'}
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>前置条件检查</h2>
          <div data-testid="prerequisite-checks" style={prereqGridStyle}>
            {finishState.prerequisiteChecks.map((check) => (
              <div
                key={check.checkId}
                data-testid={`prereq-${check.checkId}`}
                style={{
                  ...prereqCardStyle,
                  borderColor: check.passed ? '#16a34a' : '#dc2626',
                  background: check.passed ? '#f0fdf4' : '#fef2f2',
                }}
              >
                <div style={prereqHeaderStyle}>
                  <span style={prereqLabelStyle}>
                    {prerequisiteLabels[check.checkId] ?? check.checkId}
                  </span>
                  <span
                    style={{
                      ...prereqStatusStyle,
                      color: check.passed ? '#16a34a' : '#dc2626',
                    }}
                  >
                    {check.passed ? '通过' : '未通过'}
                  </span>
                </div>
                <p style={prereqReasonStyle}>{check.reason}</p>
              </div>
            ))}
          </div>

          <h2 style={{ ...sectionTitleStyle, marginTop: '24px' }}>收尾步骤</h2>
          <div data-testid="finish-steps-list" style={stepsListStyle}>
            {resolvedSteps.map((step, index) => (
              <div
                key={step.id}
                data-testid={`finish-step-${step.id}`}
                style={{
                  ...stepCardStyle,
                  borderColor: getStatusColor(step.status),
                  background:
                    step.status === 'completed'
                      ? '#f0fdf4'
                      : step.status === 'available'
                        ? '#eff6ff'
                        : '#f9fafb',
                }}
              >
                <div style={stepHeaderStyle}>
                  <span style={stepNumberStyle}>{index + 1}</span>
                  <span style={stepIconStyle}>{stepIcons[step.id]}</span>
                  <div style={stepTitleBlockStyle}>
                    <span style={stepTitleStyle}>{step.title}</span>
                    <span
                      data-testid={`step-status-${step.id}`}
                      style={{
                        ...stepStatusStyle,
                        color: getStatusColor(step.status),
                      }}
                    >
                      {getStatusLabel(step.status)}
                    </span>
                  </div>
                </div>
                <p style={stepDescStyle}>{step.description}</p>
                {step.prerequisiteLabels.length > 0 && (
                  <p style={prereqStepStyle}>
                    前置条件：{step.prerequisiteLabels.join(' → ')}
                  </p>
                )}
                <p style={teachingStepNoteStyle}>
                  教学说明：{step.teachingNote}
                </p>
                <div style={stepActionsStyle}>
                  {getStepActionButton(step.id, step.status)}
                </div>
              </div>
            ))}
          </div>

          {feedback && (
            <div
              data-testid="finish-feedback"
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

          {finishState.status === 'completed' && (
            <div
              data-testid="finish-completed-banner"
              style={completedBannerStyle}
            >
              <h3 style={{ margin: '0 0 8px' }}>🎉 绑扎加固收尾操作全部完成</h3>
              <p style={{ margin: 0 }}>
                紧固葫芦收紧和防磨衬垫放置已完成。可以进入绑扎加固周模块验收（Day91）。
              </p>
            </div>
          )}

          <section style={continueSectionStyle}>
            <button
              data-testid="continue-button"
              disabled={!finishState.canContinueToWeeklyAcceptance}
              style={
                finishState.canContinueToWeeklyAcceptance
                  ? continueButtonStyle
                  : continueButtonDisabledStyle
              }
            >
              进入绑扎加固周模块验收
            </button>
            {!finishState.canContinueToWeeklyAcceptance && (
              <p
                data-testid="continue-disabled-reason"
                style={disabledReasonStyle}
              >
                {!allPrereqsPassed && '请先完成所有前置步骤。'}
                {allPrereqsPassed &&
                  finishState.completedStepIds.length < 2 &&
                  `请完成所有收尾步骤（当前 ${finishState.completedStepIds.length}/2）。`}
              </p>
            )}
          </section>

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day90 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day90 只做紧固葫芦和防磨衬垫收尾操作。</li>
              <li>Day91 才做绑扎加固周模块验收。</li>
              <li>
                所有收尾操作均为教学演示，不替代真实紧固力或材料工程校核。
              </li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>收尾进度</h2>
            <div style={progressStyle}>
              <div style={progressBarOuterStyle}>
                <div
                  style={{
                    ...progressBarInnerStyle,
                    width: `${(finishState.completedStepIds.length / 2) * 100}%`,
                  }}
                />
              </div>
              <span style={progressTextStyle}>
                {finishState.completedStepIds.length} / 2 步骤完成
              </span>
            </div>
            {finishState.lastBlockedReason && (
              <div data-testid="blocked-reason" style={blockedReasonStyle}>
                阻止原因：{finishState.lastBlockedReason}
              </div>
            )}
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>确认所有前置条件已通过。</li>
              <li>执行紧固葫芦收紧。</li>
              <li>执行防磨衬垫放置。</li>
              <li>两个步骤完成后进入 Day91 验收。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有收尾操作均为教学简化规则，不宣称可替代真实紧固力计算或防磨材料工程校核。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <button
              data-testid="reset-finish"
              onClick={handleReset}
              style={resetButtonStyle}
            >
              重置收尾操作
            </button>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="lashing-finish-operation-log" style={logListStyle}>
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
  fontSize: '13px',
  fontWeight: 600,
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

const prereqGridStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
}

const prereqCardStyle: CSSProperties = {
  border: '2px solid',
  borderRadius: '8px',
  padding: '10px 14px',
}

const prereqHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '4px',
}

const prereqLabelStyle: CSSProperties = {
  fontSize: '14px',
  fontWeight: 600,
  color: '#374151',
}

const prereqStatusStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 700,
}

const prereqReasonStyle: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: '#6b7280',
}

const stepsListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
}

const stepCardStyle: CSSProperties = {
  border: '2px solid',
  borderRadius: '8px',
  padding: '16px',
  transition: 'border-color 0.2s, background 0.2s',
}

const stepHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '8px',
}

const stepNumberStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '28px',
  height: '28px',
  borderRadius: '50%',
  background: '#e5e7eb',
  fontSize: '14px',
  fontWeight: 700,
  color: '#374151',
}

const stepIconStyle: CSSProperties = {
  fontSize: '24px',
}

const stepTitleBlockStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
}

const stepTitleStyle: CSSProperties = {
  fontSize: '18px',
  fontWeight: 700,
  color: '#1f2937',
}

const stepStatusStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
}

const stepDescStyle: CSSProperties = {
  fontSize: '14px',
  color: '#4c5962',
  margin: '0 0 8px',
  lineHeight: 1.5,
}

const prereqStepStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
  margin: '0 0 8px',
  fontStyle: 'italic',
}

const teachingStepNoteStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
  margin: '0 0 12px',
}

const stepActionsStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
}

const actionButtonStyle: CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #2563eb',
  borderRadius: '4px',
  background: '#2563eb',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
}

const doneButtonStyle: CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #16a34a',
  borderRadius: '4px',
  background: '#f0fdf4',
  color: '#16a34a',
  cursor: 'default',
  fontSize: '14px',
  fontWeight: 600,
}

const lockedButtonStyle: CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #9ca3af',
  borderRadius: '4px',
  background: '#f3f4f6',
  color: '#6b7280',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
}

const feedbackStyle: CSSProperties = {
  marginTop: '16px',
  padding: '12px 16px',
  border: '2px solid',
  borderRadius: '8px',
  fontSize: '14px',
}

const completedBannerStyle: CSSProperties = {
  marginTop: '16px',
  padding: '16px',
  border: '2px solid #16a34a',
  borderRadius: '8px',
  background: '#f0fdf4',
  color: '#16a34a',
  textAlign: 'center',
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

const progressStyle: CSSProperties = {
  marginBottom: '12px',
}

const progressBarOuterStyle: CSSProperties = {
  width: '100%',
  height: '8px',
  background: '#e5e7eb',
  borderRadius: '4px',
  overflow: 'hidden',
  marginBottom: '8px',
}

const progressBarInnerStyle: CSSProperties = {
  height: '100%',
  background: '#2563eb',
  borderRadius: '4px',
  transition: 'width 0.3s',
}

const progressTextStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
}

const blockedReasonStyle: CSSProperties = {
  marginTop: '8px',
  padding: '8px 12px',
  background: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#dc2626',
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

const resetButtonStyle: CSSProperties = {
  width: '100%',
  padding: '8px 16px',
  border: '1px solid #dc2626',
  borderRadius: '4px',
  background: '#fff',
  color: '#dc2626',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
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
