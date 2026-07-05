import { useState, type CSSProperties } from 'react'
import {
  evaluateLashingArrangementRules,
  createDefaultLashingRuleConfig,
  createLashingRuleOperationLog,
  formatLashingRuleFailureReason,
} from '../../rules/lashing-rules/lashingArrangementRules'
import type {
  LashingArrangementRuleResult,
  LashingArrangementRuleInputConnection,
  LashingRuleOperationLog,
} from '../../types/lashing-rules'

const demoConnections: LashingArrangementRuleInputConnection[] = [
  {
    id: 'demo-1',
    startPointId: 'front_left',
    endPointId: 'vehicle_rear_right_anchor',
    startPosition: { x: -1.5, y: 0.3, z: 3.0 },
    endPosition: { x: 2.0, y: 0.0, z: -4.0 },
    angleDeg: 28.5,
    labels: { startLabel: '前左绑扎点', endLabel: '车辆后右固定点' },
  },
  {
    id: 'demo-2',
    startPointId: 'rear_right',
    endPointId: 'vehicle_front_left_anchor',
    startPosition: { x: 1.5, y: 0.3, z: -3.0 },
    endPosition: { x: -2.0, y: 0.0, z: 4.0 },
    angleDeg: 28.5,
    labels: { startLabel: '后右绑扎点', endLabel: '车辆前左固定点' },
  },
  {
    id: 'demo-3',
    startPointId: 'front_right',
    endPointId: 'vehicle_rear_left_anchor',
    startPosition: { x: 1.5, y: 0.3, z: 3.0 },
    endPosition: { x: -2.0, y: 0.0, z: -4.0 },
    angleDeg: 28.5,
    labels: { startLabel: '前右绑扎点', endLabel: '车辆后左固定点' },
  },
  {
    id: 'demo-4',
    startPointId: 'rear_left',
    endPointId: 'vehicle_front_right_anchor',
    startPosition: { x: -1.5, y: 0.3, z: -3.0 },
    endPosition: { x: 2.0, y: 0.0, z: 4.0 },
    angleDeg: 28.5,
    labels: { startLabel: '后左绑扎点', endLabel: '车辆前右固定点' },
  },
]

const statusLabels: Record<string, string> = {
  pass: '通过',
  pass_with_warning: '通过（警告）',
  fail: '失败',
  blocked: '阻断',
}

const statusColors: Record<string, string> = {
  pass: '#16a34a',
  pass_with_warning: '#d97706',
  fail: '#dc2626',
  blocked: '#6b7280',
}

export default function LashingRuleCheckPage() {
  const [connections] =
    useState<LashingArrangementRuleInputConnection[]>(demoConnections)
  const [ruleResult, setRuleResult] =
    useState<LashingArrangementRuleResult | null>(null)
  const [logs, setLogs] = useState<LashingRuleOperationLog[]>(() => [
    createLashingRuleOperationLog('view_lashing_rules', {
      result: 'info',
      message: '查看绑扎布置规则检查页面',
    }),
  ])

  const appendLog = (log: LashingRuleOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleEvaluate = () => {
    const config = createDefaultLashingRuleConfig()
    const result = evaluateLashingArrangementRules({
      selectedPointIds: [
        'front_left',
        'front_right',
        'rear_left',
        'rear_right',
      ],
      connections,
      config,
      source: 'teaching_config',
    })
    setRuleResult(result)

    const action = result.passed
      ? 'lashing_rules_passed'
      : result.canContinue
        ? 'continue_allowed'
        : 'continue_blocked'
    appendLog(
      createLashingRuleOperationLog(action, {
        ruleResultId: result.ruleId,
        result: result.passed ? 'success' : 'blocked',
        message: result.passed
          ? '所有绑扎布置规则通过。'
          : `规则检查未通过：${result.failureReasons.join('；')}`,
      }),
    )

    if (!result.passed) {
      const hasAngleFail = result.checks.some(
        (c) => c.checkId === 'angle_limit' && c.status === 'fail',
      )
      const hasInvVFail = result.checks.some(
        (c) => c.checkId === 'inverted_v_arrangement' && c.status === 'fail',
      )
      const hasSymFail = result.checks.some(
        (c) =>
          (c.checkId === 'left_right_symmetry' ||
            c.checkId === 'front_rear_symmetry') &&
          c.status === 'fail',
      )

      if (hasAngleFail) {
        appendLog(
          createLashingRuleOperationLog('angle_rule_failed', {
            result: 'failed',
            message: '夹角规则检查失败。',
          }),
        )
      }
      if (hasInvVFail) {
        appendLog(
          createLashingRuleOperationLog('inverted_v_rule_failed', {
            result: 'failed',
            message: '倒八字规则检查失败。',
          }),
        )
      }
      if (hasSymFail) {
        appendLog(
          createLashingRuleOperationLog('symmetry_rule_failed', {
            result: 'failed',
            message: '对称性规则检查失败。',
          }),
        )
      }
    }
  }

  return (
    <div data-testid="lashing-rule-check-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>夹角、倒八字和对称性规则</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day89
            只做规则判定，不做紧固葫芦和防磨衬垫收尾。
          </p>
        </div>
        <button
          data-testid="evaluate-rules-button"
          onClick={handleEvaluate}
          style={evaluateButtonStyle}
        >
          执行规则检查
        </button>
      </header>

      <main style={mainGridStyle}>
        <section style={rulesPanelStyle}>
          <h2 style={sectionTitleStyle}>规则检查结果</h2>

          <section style={configBlockStyle}>
            <h3 style={smallTitleStyle}>规则配置</h3>
            <div style={configGridStyle}>
              <div style={configItemStyle}>
                <span style={configLabelStyle}>夹角上限</span>
                <span style={configValueStyle}>60°</span>
              </div>
              <div style={configItemStyle}>
                <span style={configLabelStyle}>左右夹角差阈值</span>
                <span style={configValueStyle}>10°</span>
              </div>
              <div style={configItemStyle}>
                <span style={configLabelStyle}>前后夹角差阈值</span>
                <span style={configValueStyle}>10°</span>
              </div>
              <div style={configItemStyle}>
                <span style={configLabelStyle}>最少连接数</span>
                <span style={configValueStyle}>2</span>
              </div>
              <div style={configItemStyle}>
                <span style={configLabelStyle}>边界策略</span>
                <span style={configValueStyle}>包含（≤60°通过）</span>
              </div>
            </div>
          </section>

          <section style={connectionsBlockStyle}>
            <h3 style={smallTitleStyle}>当前钢丝绳连接</h3>
            <div data-testid="connections-summary" style={connectionsGridStyle}>
              {connections.map((conn) => (
                <div key={conn.id} style={connectionItemStyle}>
                  <span style={connectionLabelStyle}>
                    {conn.labels?.startLabel ?? conn.startPointId} →{' '}
                    {conn.labels?.endLabel ?? conn.endPointId}
                  </span>
                  <span style={connectionAngleStyle}>
                    {conn.angleDeg.toFixed(1)}°
                  </span>
                </div>
              ))}
            </div>
          </section>

          {!ruleResult && (
            <div data-testid="no-rule-result" style={emptyStateStyle}>
              点击"执行规则检查"按钮开始检查绑扎布置规则。
            </div>
          )}

          {ruleResult && (
            <>
              <div
                data-testid="rule-result-summary"
                style={{
                  ...summaryBlockStyle,
                  borderColor: statusColors[ruleResult.status],
                  background:
                    ruleResult.status === 'pass'
                      ? '#f0fdf4'
                      : ruleResult.status === 'fail'
                        ? '#fef2f2'
                        : '#fffbeb',
                }}
              >
                <h3 style={summaryTitleStyle}>
                  总体结果：
                  <span
                    data-testid="overall-status"
                    style={{ color: statusColors[ruleResult.status] }}
                  >
                    {statusLabels[ruleResult.status]}
                  </span>
                </h3>
                <p data-testid="next-action" style={nextActionStyle}>
                  {ruleResult.nextAction}
                </p>
                {ruleResult.failureReasons.length > 0 && (
                  <div data-testid="failure-reasons" style={failureBlockStyle}>
                    <strong>失败原因：</strong>
                    <ul style={failureListStyle}>
                      {ruleResult.failureReasons.map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <section style={checksSectionStyle}>
                <h3 style={smallTitleStyle}>各项规则检查详情</h3>
                <div data-testid="rule-checks-list" style={checksGridStyle}>
                  {ruleResult.checks.map((check) => (
                    <div
                      key={check.checkId}
                      data-testid={`rule-check-${check.checkId}`}
                      style={{
                        ...checkCardStyle,
                        borderColor: statusColors[check.status],
                      }}
                    >
                      <div style={checkHeaderStyle}>
                        <span style={checkIdStyle}>{check.checkId}</span>
                        <span
                          style={{
                            ...checkStatusStyle,
                            color: statusColors[check.status],
                          }}
                        >
                          {statusLabels[check.status]}
                        </span>
                      </div>
                      <p
                        data-testid={`check-reason-${check.checkId}`}
                        style={checkReasonStyle}
                      >
                        {check.reason}
                      </p>
                      {check.actualValue !== undefined &&
                        check.actualValue !== null && (
                          <p style={checkValueStyle}>
                            实际值：{String(check.actualValue)}
                            {check.unit === 'deg' ? '°' : ''}
                            {check.unit === 'count' ? ' 根' : ''}
                          </p>
                        )}
                      <p style={checkTeachingStyle}>{check.teachingNote}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section style={continueSectionStyle}>
                <button
                  data-testid="continue-button"
                  disabled={!ruleResult.canContinue}
                  style={
                    ruleResult.canContinue
                      ? continueButtonStyle
                      : continueButtonDisabledStyle
                  }
                >
                  进入紧固葫芦和防磨衬垫收尾
                </button>
                {!ruleResult.canContinue && (
                  <p
                    data-testid="continue-disabled-reason"
                    style={disabledReasonStyle}
                  >
                    {formatLashingRuleFailureReason(ruleResult)}
                  </p>
                )}
              </section>
            </>
          )}

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day89 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day89 只做夹角、倒八字和对称性规则判定。</li>
              <li>Day90 才做紧固葫芦和防磨衬垫收尾操作。</li>
              <li>Day91 才做绑扎加固周模块验收。</li>
              <li>所有规则判定均为教学简化，不替代真实工程校核。</li>
            </ul>
          </section>
        </section>

        <aside style={sidebarStyle}>
          <section style={sidebarSectionStyle}>
            <h2 style={sectionTitleStyle}>连接概况</h2>
            <div style={statusBlockStyle}>
              <p style={statusItemStyle}>已选绑扎点：4 个</p>
              <p style={statusItemStyle}>已创建连接：{connections.length} 根</p>
              <p style={statusItemStyle}>
                夹角范围：
                {connections.length > 0
                  ? `${Math.min(...connections.map((c) => c.angleDeg)).toFixed(1)}° — ${Math.max(...connections.map((c) => c.angleDeg)).toFixed(1)}°`
                  : '无'}
              </p>
            </div>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作说明</h3>
            <ol style={instructionsListStyle}>
              <li>点击"执行规则检查"按钮。</li>
              <li>系统自动检查夹角、倒八字和对称性。</li>
              <li>所有规则通过才能进入下一步。</li>
              <li>失败时请返回调整钢丝绳连接。</li>
            </ol>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有绑扎规则判定均为教学简化规则，不宣称可替代真实钢丝绳受力校核或安全工程判定。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="lashing-rule-operation-log" style={logListStyle}>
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

const evaluateButtonStyle: CSSProperties = {
  padding: '10px 20px',
  border: '1px solid #2563eb',
  borderRadius: '6px',
  background: '#2563eb',
  color: '#fff',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const rulesPanelStyle: CSSProperties = {
  minWidth: 0,
}

const sectionTitleStyle: CSSProperties = {
  fontSize: '20px',
  margin: '0 0 12px',
}

const smallTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '16px',
  color: '#263238',
  fontWeight: 600,
}

const configBlockStyle: CSSProperties = {
  marginBottom: '20px',
  padding: '12px',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  background: '#f9fafb',
}

const configGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
  gap: '8px',
}

const configItemStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '4px 0',
}

const configLabelStyle: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
}

const configValueStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
}

const connectionsBlockStyle: CSSProperties = {
  marginBottom: '20px',
}

const connectionsGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
  gap: '8px',
}

const connectionItemStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '8px 12px',
  border: '1px solid #e5e7eb',
  borderRadius: '6px',
  background: '#fff',
}

const connectionLabelStyle: CSSProperties = {
  fontSize: '13px',
  color: '#374151',
}

const connectionAngleStyle: CSSProperties = {
  fontSize: '14px',
  fontWeight: 700,
  color: '#2563eb',
}

const emptyStateStyle: CSSProperties = {
  padding: '24px',
  textAlign: 'center',
  color: '#9ca3af',
  fontSize: '14px',
  fontStyle: 'italic',
  border: '1px dashed #d1d5db',
  borderRadius: '8px',
}

const summaryBlockStyle: CSSProperties = {
  padding: '16px',
  border: '2px solid',
  borderRadius: '8px',
  marginBottom: '20px',
}

const summaryTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '18px',
}

const nextActionStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '14px',
  color: '#374151',
}

const failureBlockStyle: CSSProperties = {
  marginTop: '8px',
  padding: '8px 12px',
  background: 'rgba(220, 38, 38, 0.1)',
  borderRadius: '4px',
  fontSize: '13px',
  color: '#991b1b',
}

const failureListStyle: CSSProperties = {
  margin: '4px 0 0',
  paddingLeft: '20px',
}

const checksSectionStyle: CSSProperties = {
  marginBottom: '20px',
}

const checksGridStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
}

const checkCardStyle: CSSProperties = {
  border: '2px solid',
  borderRadius: '8px',
  padding: '12px',
  background: '#fff',
}

const checkHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '8px',
}

const checkIdStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
  fontFamily: 'monospace',
}

const checkStatusStyle: CSSProperties = {
  fontSize: '14px',
  fontWeight: 700,
}

const checkReasonStyle: CSSProperties = {
  margin: '0 0 4px',
  fontSize: '14px',
  color: '#374151',
}

const checkValueStyle: CSSProperties = {
  margin: '0 0 4px',
  fontSize: '13px',
  color: '#6b7280',
}

const checkTeachingStyle: CSSProperties = {
  margin: 0,
  fontSize: '12px',
  color: '#9ca3af',
  fontStyle: 'italic',
}

const continueSectionStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  marginBottom: '24px',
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
  whiteSpace: 'pre-line',
}

const scopeBlockStyle: CSSProperties = {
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
