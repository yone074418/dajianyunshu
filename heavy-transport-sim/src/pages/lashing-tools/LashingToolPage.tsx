import { useState, type CSSProperties } from 'react'
import { defaultLashingToolCatalog } from '../../data/lashing-tools/defaultLashingToolCatalog'
import {
  createLashingToolSelection,
  selectLashingTool,
  unselectLashingTool,
  clearLashingToolSelection,
  createLashingToolOperationLog,
  getLashingToolById,
} from '../../rules/lashing-tools/lashingToolRules'
import type {
  LashingTool,
  LashingToolId,
  LashingToolOperationLog,
  LashingToolSelectionState,
} from '../../types/lashing-tools'

const catalog = defaultLashingToolCatalog

const categoryLabels: Record<LashingTool['category'], string> = {
  support: '支撑',
  access: '辅助',
  safety: '安全',
  connection: '连接',
  tensioning: '紧固',
  protection: '防护',
}

export default function LashingToolPage() {
  const [selection, setSelection] = useState<LashingToolSelectionState>(
    createLashingToolSelection,
  )
  const [activeDetailId, setActiveDetailId] = useState<LashingToolId | null>(
    null,
  )
  const [logs, setLogs] = useState<LashingToolOperationLog[]>(() => [
    createLashingToolOperationLog('view_lashing_toolbar', {
      message: 'Viewed lashing toolbar page',
    }),
  ])

  const activeTool = activeDetailId ? getLashingToolById(activeDetailId) : null

  const appendLog = (log: LashingToolOperationLog) => {
    setLogs((current) => [log, ...current])
  }

  const handleViewDetail = (toolId: LashingToolId) => {
    setActiveDetailId(toolId)
    const tool = getLashingToolById(toolId)
    appendLog(
      createLashingToolOperationLog('view_lashing_tool_detail', {
        message: `Viewed tool detail: ${tool?.name ?? toolId}`,
        toolId,
      }),
    )
  }

  const handleCloseDetail = () => {
    setActiveDetailId(null)
  }

  const handleSelect = (toolId: LashingToolId) => {
    const result = selectLashingTool(selection, toolId)
    appendLog(result.log)
    if (result.accepted) {
      setSelection(result.state)
    }
  }

  const handleUnselect = (toolId: LashingToolId) => {
    const result = unselectLashingTool(selection, toolId)
    appendLog(result.log)
    if (result.accepted) {
      setSelection(result.state)
    }
  }

  const handleClearSelection = () => {
    const result = clearLashingToolSelection(selection)
    appendLog(result.log)
    setSelection(result.state)
  }

  const isSelected = (toolId: LashingToolId) =>
    selection.selectedToolIds.includes(toolId)

  return (
    <div data-testid="lashing-tool-page" style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>绑扎工具栏和工具说明</h1>
          <p style={mutedTextStyle}>
            第13周：绑扎加固阶段 — Day85 只做工具认识和选择，不做操作顺序规则。
          </p>
        </div>
      </header>

      <main style={mainGridStyle}>
        <section style={catalogPanelStyle}>
          <h2 style={sectionTitleStyle}>六类绑扎工具</h2>
          <p style={teachingNoteStyle}>
            以下六类工具均来自论文绑扎加固流程。Day85
            支持查看工具详情和选择工具，但不执行真实绑扎操作。
          </p>

          <div data-testid="lashing-tool-grid" style={toolGridStyle}>
            {catalog.map((tool) => (
              <div
                key={tool.id}
                data-testid={`lashing-tool-card-${tool.id}`}
                style={{
                  ...toolCardStyle,
                  borderColor: isSelected(tool.id) ? '#2563eb' : '#d1d5db',
                  background: isSelected(tool.id) ? '#eff6ff' : '#fff',
                }}
              >
                <div style={toolCardHeaderStyle}>
                  <span style={categoryBadgeStyle}>
                    {categoryLabels[tool.category]}
                  </span>
                  <span style={toolNameStyle}>{tool.name}</span>
                </div>
                <p style={toolDescStyle}>{tool.shortDescription}</p>
                <div style={toolCardActionsStyle}>
                  <button
                    data-testid={`view-detail-${tool.id}`}
                    onClick={() => handleViewDetail(tool.id)}
                    style={detailButtonStyle}
                  >
                    查看详情
                  </button>
                  {isSelected(tool.id) ? (
                    <button
                      data-testid={`unselect-${tool.id}`}
                      onClick={() => handleUnselect(tool.id)}
                      style={unselectButtonStyle}
                    >
                      取消选择
                    </button>
                  ) : (
                    <button
                      data-testid={`select-${tool.id}`}
                      onClick={() => handleSelect(tool.id)}
                      style={selectButtonStyle}
                    >
                      选择工具
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <section style={scopeBlockStyle}>
            <h3 style={smallTitleStyle}>Day85 教学范围说明</h3>
            <ul style={scopeListStyle}>
              <li>Day85 只做工具查看和选择，不做操作顺序规则。</li>
              <li>
                Day86
                才做橡胶垫、梯子、安全带操作顺序（跳步时阻止操作并说明原因）。
              </li>
              <li>
                Day87
                之后才做四个绑扎点选择与高亮（点位命中准确，可撤销和重新选择）。
              </li>
              <li>
                Day88 实现钢丝绳连接和夹角显示（连接两端正确，夹角随点位变化）。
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
            <h2 style={sectionTitleStyle}>已选工具</h2>
            {selection.selectedToolIds.length === 0 ? (
              <p data-testid="no-selected-tools" style={emptyStateStyle}>
                尚未选择任何工具。请点击工具卡片上的"选择工具"按钮。
              </p>
            ) : (
              <div data-testid="selected-tools-list" style={selectedListStyle}>
                {selection.selectedToolIds.map((toolId) => {
                  const tool = getLashingToolById(toolId)
                  return (
                    <div key={toolId} style={selectedItemStyle}>
                      <span style={selectedToolNameStyle}>
                        {tool?.name ?? toolId}
                      </span>
                      <span style={selectedCategoryStyle}>
                        {tool ? categoryLabels[tool.category] : ''}
                      </span>
                    </div>
                  )
                })}
                <button
                  data-testid="clear-selection"
                  onClick={handleClearSelection}
                  style={clearButtonStyle}
                >
                  清除全部选择
                </button>
              </div>
            )}
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>教学简化声明</h3>
            <p style={teachingDisclaimerStyle}>
              本系统所有绑扎判断均为教学规则，不宣称可替代真实工程校核。Day85
              只支持查看和选择工具，不执行真实绑扎操作。后续 Day86—Day91
              将逐步实现操作顺序、绑扎点选择、钢丝绳连接、角度规则、紧固和收尾操作。
            </p>
          </section>

          <section style={sidebarSectionStyle}>
            <h3 style={smallTitleStyle}>操作日志</h3>
            <ol data-testid="lashing-tool-operation-log" style={logListStyle}>
              {logs.map((log) => (
                <li key={log.id} style={logItemStyle}>
                  <strong>{log.action}</strong>: {log.message}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </main>

      {activeTool && (
        <div
          data-testid="lashing-tool-detail-panel"
          style={detailOverlayStyle}
          onClick={handleCloseDetail}
        >
          <div style={detailPanelStyle} onClick={(e) => e.stopPropagation()}>
            <div style={detailHeaderStyle}>
              <h2 style={{ margin: 0 }}>{activeTool.name}</h2>
              <button
                data-testid="close-detail"
                onClick={handleCloseDetail}
                style={closeButtonStyle}
              >
                关闭
              </button>
            </div>

            <div style={detailContentStyle}>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>工具类别</span>
                <span>{categoryLabels[activeTool.category]}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>工具用途</span>
                <span>{activeTool.purpose}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>使用场景</span>
                <span>{activeTool.usageScenario}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>操作注意事项</span>
                <span>{activeTool.safetyNotice}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>常见错误提示</span>
                <ul style={mistakeListStyle}>
                  {activeTool.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>后续关联步骤</span>
                <span>{activeTool.relatedFutureDay.toUpperCase()}</span>
              </div>
              <div style={detailRowStyle}>
                <span style={detailLabelStyle}>教学简化说明</span>
                <span>{activeTool.teachingNote}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const pageStyle: CSSProperties = {
  padding: '24px',
  maxWidth: '1200px',
  margin: '0 auto',
}

const headerStyle: CSSProperties = {
  marginBottom: '20px',
}

const mutedTextStyle: CSSProperties = {
  color: '#5e6670',
  fontSize: '14px',
  marginTop: '8px',
}

const mainGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 320px',
  gap: '20px',
}

const catalogPanelStyle: CSSProperties = {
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

const toolGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: '16px',
}

const toolCardStyle: CSSProperties = {
  border: '2px solid #d1d5db',
  borderRadius: '8px',
  padding: '16px',
  transition: 'border-color 0.2s, background 0.2s',
}

const toolCardHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  marginBottom: '8px',
}

const categoryBadgeStyle: CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '4px',
  background: '#e5e7eb',
  fontSize: '12px',
  fontWeight: 600,
  color: '#374151',
}

const toolNameStyle: CSSProperties = {
  fontSize: '18px',
  fontWeight: 700,
  color: '#1f2937',
}

const toolDescStyle: CSSProperties = {
  fontSize: '14px',
  color: '#4c5962',
  margin: '0 0 12px',
  lineHeight: 1.5,
}

const toolCardActionsStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
}

const detailButtonStyle: CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #6b7280',
  borderRadius: '4px',
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: '13px',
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

const selectedToolNameStyle: CSSProperties = {
  fontWeight: 600,
  fontSize: '14px',
  color: '#1e40af',
}

const selectedCategoryStyle: CSSProperties = {
  fontSize: '12px',
  color: '#6b7280',
}

const clearButtonStyle: CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #dc2626',
  borderRadius: '4px',
  background: '#fff',
  color: '#dc2626',
  cursor: 'pointer',
  fontSize: '13px',
  marginTop: '4px',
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

const detailOverlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.4)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
}

const detailPanelStyle: CSSProperties = {
  background: '#fff',
  borderRadius: '12px',
  padding: '24px',
  maxWidth: '600px',
  width: '90%',
  maxHeight: '80vh',
  overflowY: 'auto',
  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
}

const detailHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '20px',
  paddingBottom: '12px',
  borderBottom: '1px solid #e5e7eb',
}

const closeButtonStyle: CSSProperties = {
  padding: '6px 16px',
  border: '1px solid #6b7280',
  borderRadius: '4px',
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: '14px',
}

const detailContentStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
}

const detailRowStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}

const detailLabelStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
}

const mistakeListStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '20px',
  fontSize: '14px',
  color: '#4c5962',
  lineHeight: 1.6,
}
