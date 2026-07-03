import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LashingToolPage from './LashingToolPage'

const toolIds = [
  'rubber_pad',
  'ladder',
  'safety_belt',
  'steel_wire_rope',
  'chain_hoist',
  'anti_wear_liner',
]

const toolNames: Record<string, string> = {
  rubber_pad: '橡胶垫',
  ladder: '梯子',
  safety_belt: '安全带',
  steel_wire_rope: '钢丝绳',
  chain_hoist: '紧固葫芦',
  anti_wear_liner: '防磨衬垫',
}

describe('LashingToolPage', () => {
  it('renders the page', () => {
    render(<LashingToolPage />)
    expect(screen.getByTestId('lashing-tool-page')).toBeTruthy()
  })

  it('displays all six tool cards', () => {
    render(<LashingToolPage />)
    for (const toolId of toolIds) {
      expect(screen.getByTestId(`lashing-tool-card-${toolId}`)).toBeTruthy()
    }
  })

  it('displays tool names', () => {
    render(<LashingToolPage />)
    for (const name of Object.values(toolNames)) {
      expect(screen.getByText(name)).toBeTruthy()
    }
  })

  it('displays tool short descriptions', () => {
    render(<LashingToolPage />)
    expect(screen.getByText(/防滑.*缓冲/)).toBeTruthy()
    expect(screen.getByText(/进入高处/)).toBeTruthy()
  })

  it('shows no selected tools initially', () => {
    render(<LashingToolPage />)
    expect(screen.getByTestId('no-selected-tools')).toBeTruthy()
  })

  it('can open tool detail for rubber_pad', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('view-detail-rubber_pad'))
    const panel = screen.getByTestId('lashing-tool-detail-panel')
    expect(panel).toBeTruthy()
    expect(within(panel).getByText('橡胶垫')).toBeTruthy()
    expect(within(panel).getAllByText(/防滑/).length).toBeGreaterThan(0)
  })

  it('can close tool detail', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('view-detail-ladder'))
    expect(screen.getByTestId('lashing-tool-detail-panel')).toBeTruthy()
    await user.click(screen.getByTestId('close-detail'))
    expect(screen.queryByTestId('lashing-tool-detail-panel')).toBeNull()
  })

  it('can select a tool', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-rubber_pad'))
    const selectedList = screen.getByTestId('selected-tools-list')
    expect(within(selectedList).getByText('橡胶垫')).toBeTruthy()
  })

  it('can unselect a tool', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-rubber_pad'))
    expect(screen.getByTestId('selected-tools-list')).toBeTruthy()
    await user.click(screen.getByTestId('unselect-rubber_pad'))
    expect(screen.getByTestId('no-selected-tools')).toBeTruthy()
  })

  it('prevents duplicate selection', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-ladder'))
    const card = screen.getByTestId('lashing-tool-card-ladder')
    expect(within(card).getByText('取消选择')).toBeTruthy()
  })

  it('can select all six tools', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    for (const toolId of toolIds) {
      await user.click(screen.getByTestId(`select-${toolId}`))
    }
    const selectedList = screen.getByTestId('selected-tools-list')
    for (const name of Object.values(toolNames)) {
      expect(within(selectedList).getByText(name)).toBeTruthy()
    }
  })

  it('can clear all selections', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-rubber_pad'))
    await user.click(screen.getByTestId('select-ladder'))
    await user.click(screen.getByTestId('clear-selection'))
    expect(screen.getByTestId('no-selected-tools')).toBeTruthy()
  })

  it('logs view detail action', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('view-detail-chain_hoist'))
    const log = screen.getByTestId('lashing-tool-operation-log')
    expect(within(log).getByText(/view_lashing_tool_detail/)).toBeTruthy()
  })

  it('logs select action', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-steel_wire_rope'))
    const log = screen.getByTestId('lashing-tool-operation-log')
    expect(within(log).getByText(/select_lashing_tool/)).toBeTruthy()
  })

  it('logs unselect action', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-anti_wear_liner'))
    await user.click(screen.getByTestId('unselect-anti_wear_liner'))
    const log = screen.getByTestId('lashing-tool-operation-log')
    expect(within(log).getByText(/unselect_lashing_tool/)).toBeTruthy()
  })

  it('displays teaching scope: Day86 not implemented', () => {
    render(<LashingToolPage />)
    expect(screen.getByText(/Day86 才做橡胶垫/)).toBeTruthy()
  })

  it('displays teaching scope: Day87 not implemented', () => {
    render(<LashingToolPage />)
    expect(screen.getByText(/Day87 之后才做四个绑扎点/)).toBeTruthy()
  })

  it('displays teaching scope: Day88 not implemented', () => {
    render(<LashingToolPage />)
    expect(screen.getByText(/Day88 实现钢丝绳连接/)).toBeTruthy()
  })

  it('displays teaching disclaimer', () => {
    render(<LashingToolPage />)
    expect(screen.getByText(/所有绑扎判断均为教学规则/)).toBeTruthy()
  })

  it('displays detail panel with all required fields', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('view-detail-safety_belt'))
    const panel = screen.getByTestId('lashing-tool-detail-panel')
    expect(within(panel).getByText('工具类别')).toBeTruthy()
    expect(within(panel).getByText('工具用途')).toBeTruthy()
    expect(within(panel).getByText('使用场景')).toBeTruthy()
    expect(within(panel).getByText('操作注意事项')).toBeTruthy()
    expect(within(panel).getByText('常见错误提示')).toBeTruthy()
    expect(within(panel).getByText('后续关联步骤')).toBeTruthy()
    expect(within(panel).getByText('教学简化说明')).toBeTruthy()
  })

  it('selected tool card has visual distinction', async () => {
    const user = userEvent.setup()
    render(<LashingToolPage />)
    await user.click(screen.getByTestId('select-rubber_pad'))
    const card = screen.getByTestId('lashing-tool-card-rubber_pad')
    expect(card.style.borderColor).toBe('rgb(37, 99, 235)')
    expect(card.style.background).toBe('rgb(239, 246, 255)')
  })

  it('unselected tool card has default style', () => {
    render(<LashingToolPage />)
    const card = screen.getByTestId('lashing-tool-card-ladder')
    expect(card.style.borderColor).toBe('rgb(209, 213, 219)')
  })
})
