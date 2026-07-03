import { useState, type CSSProperties } from 'react'
import {
  createLashingPreparationSequence,
  completeLashingPreparationStep,
  resetLashingPreparationSequence,
  getResolvedSteps,
  createLashingSequenceOperationLog,
} from '../../rules/lashing-sequence/lashingPreparationRules'
import type {
  LashingPreparationStepId,
  LashingPreparationSequenceState,
  LashingPreparationStep,
  LashingSequenceOperationLog,
} from '../../types/lashing-sequence'
import { defaultLashingPreparationSteps } from '../../data/lashing-sequence/defaultLashingPreparationSteps'

const stepIcons: Record<LashingPreparationStepId, string> = {
  place_rubber_pad: '🟫',
  setup_ladder: '🪜',
  wear_safety_belt: '🔒',
}

export default function LashingPreparationSequencePage() {
  const [sequenceState, setSequenceState] =
    useState<LashingPreparationSequenceState>(createLashingPreparationSequence)
  const [logs, setLogs] = useState<LashingSequenceOperationLog[]>(() => [
    createLashingSequenceOperationLog('view_lashing_preparation_sequence', {
      result: 'info',
      message: '查看绑扎准备操作顺序页面',
    }),
  ])
  const [feedback, setFeedback] = useState<{
    message: string
    type: 'success' | 'warning' | 'error' | 'blocked'
  } | null>(null)

  const resolvedSteps = getResolvedSteps(sequenceState.completedStepIds)

  const appendLog = (log: LashingSequenceOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleCompleteStep = (stepId: LashingPreparationStepId) => {
    const { state, result, log } = completeLashingPreparationStep(
      sequenceState,
      stepId,
    )
    appendLog(log)
    setFeedback({ message: result.reason, type: result.feedbackType })
    if (result.accepted) {
      setSequenceState(state)
    } else if (result.feedbackType === 'blocked') {
      setSequenceState(state)
    }
  }

  const handleReset = () => {
    const { state, log } = resetLashingPreparationSequence(sequenceState)
    appendLog(log)
    setSequenceState(state)
    setFeedback({ message: '操作顺序已重置。', type: 'warning' })
  }

  const getStepActionButton = (step: LashingPreparationStep) => {
    if (step.status === 'completed') {
      return (
        <button
          data-testid={`step-done-${step.id}`}
          style={doneButtonStyle}
          disabled
        >
          已完成
        </button>
      )
    }
    if (step.status === 'locked') {
      return (
        <button
          data-testid={`step-locked-${step.id}`}
          style={lockedButtonStyle}
          onClick={() => handleCompleteStep(step.id)}
        >
          {step.title}
        </button>
      )
    }
    return (
      <button
        data-testid={`step-action-${step.id}`}
        style={actionButtonStyle}
        onClick={() => handleCompleteStep(step.id)}
      >
        {step.title}
      </button>
    )
  }

  const getStatusLabel = (step: LashingPreparationStep) => {
    switch (step.status) {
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

  const getStatusColor = (step: LashingPreparationStep) => {
    switch (step.status) {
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
    <div data-testid="lashing-preparation-sequence-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>橡胶垫、梯子、安全带操作顺序</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day86 只做准备工具顺序，不做绑扎点选择。
          </p>
        </div>
        <div style={headerBadgeStyle}>
          <span style={badgeStyle}>
            状态：{sequenceState.status === 'not_started' && '未开始'}
            {sequenceState.status === 'in_progress' && '进行中'}
            {sequenceState.status === 'blocked' && '被阻止'}
            {sequenceState.status === 'completed' && '已完成'}
          </span>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={stepsPanelStyle}>
          <h2 style={sectionTitleStyle}>操作顺序步骤</h2>
          <p style={teachingNoteStyle}>
            绑扎加固前必须按顺序完成三项准备工作：先放置橡胶垫防滑缓冲，再架设梯子提供登高通道，最后佩戴安全带进行高处作业防护。
          </p>

          <div data-testid="sequence-steps-list" style={stepsListStyle}>
            {resolvedSteps.map((step, index) => (
              <div
                key={step.id}
                data-testid={`sequence-step-${step.id}`}
                style={{
                  ...stepCardStyle,
                  borderColor: getStatusColor(step),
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
                        color: getStatusColor(step),
                      }}
                    >
                      {getStatusLabel(step)}
                    </span>
                  </div>
                </div>
                <p style={stepDescStyle}>{step.description}</p>
                {step.prerequisiteStepIds.length > 0 && (
                  <p style={prereqStyle}>
                    前置条件：
                    {step.prerequisiteStepIds
                      .map(
                        (prereqId) =>
                          defaultLashingPreparationSteps.find(
                            (s) => s.id === prereqId,
                          )?.title ?? prereqId,
                      )
                      .join(' → ')}
                  </p>
                )}
                <p style={teachingStepNoteStyle}>
                  教学说明：{step.teachingNote}
                </p>
                <div style={stepActionsStyle}>{getStepActionButton(step)}</div>
              </div>
            ))}
          </div>

          {feedback && (
            <div
              data-testid="sequence-feedback"
              style={{
                ...feedbackStyle,
                background:
                  feedback.type === 'success'
                    ? '#f0fdf4'
                    : feedback.type === 'blocked'
                      ? '#fef2f2'
                      : feedback.type === 'warning'
                        ? '#fffbeb'
                        : '#eff6ff',
                borderColor:
                  feedback.type === 'success'
                    ? '#16a34a'
                    : feedback.type === 'blocked'
                      ? '#dc2626'
                      : feedback.type === 'warning'
                        ? '#d97706'
                        : '#2563eb',
              }}
            >
              <strong data-testid="feedback-message">{feedback.message}</strong>
            </div>
          )}

          {sequenceState.status === 'completed' && (
            <div
              data-testid="sequence-completed-banner"
              style={completedBannerStyle}
            >
              <h3 style={{ margin: '0 0 8px' }}>🎉 绑扎准备顺序全部完成</h3>
              <p style={{ margin: 0 }}>
                橡胶垫、梯子、安全带三步操作已按顺序完成。可以进入绑扎点选择阶段（Day87）。
              </p>
            </div>
          )}

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day86 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day86 只做橡胶垫、梯子、安全带准备顺序，不做绑扎点选择。</li>
              <li>
                Day87
                才做四个绑扎点选择与高亮（点位命中准确，可撤销和重新选择）。
              </li>
              <li>
                Day88 才做钢丝绳连接和夹角显示（连接两端正确，夹角随点位变化）。
              </li>
              <li>
                Day89
                实现夹角、倒八字和对称性规则（大于60°或不满足布置规则时不可通过）。
              </li>
              <li>
                Day90
                实现紧固葫芦和防磨衬垫收尾操作（仅在前置步骤完成后可操作）。
              </li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>当前进度</h2>
            <div data-testid="sequence-progress" style={progressStyle}>
              <div style={progressBarOuterStyle}>
                <div
                  style={{
                    ...progressBarInnerStyle,
                    width: `${(sequenceState.completedStepIds.length / defaultLashingPreparationSteps.length) * 100}%`,
                  }}
                />
              </div>
              <span style={progressTextStyle}>
                {sequenceState.completedStepIds.length} /{' '}
                {defaultLashingPreparationSteps.length} 步骤完成
              </span>
            </div>
            <div style={currentStepInfoStyle}>
              <span style={currentStepLabelStyle}>当前步骤：</span>
              <span
                data-testid="current-step-label"
                style={currentStepValueStyle}
              >
                {sequenceState.status === 'completed'
                  ? '全部完成'
                  : (defaultLashingPreparationSteps.find(
                      (s) => s.id === sequenceState.currentStepId,
                    )?.title ?? sequenceState.currentStepId)}
              </span>
            </div>
            {sequenceState.lastBlockedReason && (
              <div data-testid="blocked-reason" style={blockedReasonStyle}>
                阻止原因：{sequenceState.lastBlockedReason}
              </div>
            )}
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>点击步骤卡片上的按钮完成对应步骤。</li>
              <li>必须按顺序完成：橡胶垫 → 梯子 → 安全带。</li>
              <li>跳步操作将被阻止，并显示原因。</li>
              <li>重复点击已完成步骤不会重复写入。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有绑扎判断均为教学规则，不宣称可替代真实高处作业安全校核。Day86
              只做准备工具顺序，不做绑扎点选择、钢丝绳连接或角度规则。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <button
              data-testid="reset-sequence"
              onClick={handleReset}
              style={resetButtonStyle}
            >
              重置操作顺序
            </button>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol
              data-testid="lashing-sequence-operation-log"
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

const headerBadgeStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
}

const badgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '4px 12px',
  borderRadius: '4px',
  background: '#e5e7eb',
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const stepsPanelStyle: CSSProperties = {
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

const stepsListStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
}

const stepCardStyle: CSSProperties = {
  border: '2px solid #d1d5db',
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

const prereqStyle: CSSProperties = {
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

const currentStepInfoStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  alignItems: 'center',
}

const currentStepLabelStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
}

const currentStepValueStyle: CSSProperties = {
  fontSize: '14px',
  fontWeight: 600,
  color: '#1f2937',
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
