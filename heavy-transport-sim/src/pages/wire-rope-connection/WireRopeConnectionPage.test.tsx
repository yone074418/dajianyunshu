import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import WireRopeConnectionPage from './WireRopeConnectionPage'

describe('WireRopeConnectionPage', () => {
  it('renders the page', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('wire-rope-connection-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByText('钢丝绳连接和夹角显示')).toBeTruthy()
  })

  it('displays connection count initially 0', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('connection-count').textContent).toContain('0')
  })

  it('displays no connections initially', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('no-connections')).toBeTruthy()
  })

  it('displays start endpoint select', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('start-endpoint-select')).toBeTruthy()
  })

  it('displays end endpoint select', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('end-endpoint-select')).toBeTruthy()
  })

  it('displays create button', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getByTestId('create-connection-button')).toBeTruthy()
  })

  it('create button disabled initially', () => {
    render(<WireRopeConnectionPage />)
    const button = screen.getByTestId(
      'create-connection-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('displays teaching scope: Day88 only', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getAllByText(/Day88 只做钢丝绳连接/).length).toBeGreaterThan(
      0,
    )
  })

  it('displays teaching scope: Day89 not implemented', () => {
    render(<WireRopeConnectionPage />)
    expect(screen.getAllByText(/Day89 才做夹角/).length).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<WireRopeConnectionPage />)
    expect(
      screen.getByText(/所有钢丝绳连接和夹角计算均为教学简化规则/),
    ).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<WireRopeConnectionPage />)
    const log = screen.getByTestId('wire-rope-operation-log')
    expect(within(log).getByText(/view_wire_rope_connection/)).toBeTruthy()
  })

  it('can select start endpoint', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    const select = screen.getByTestId('start-endpoint-select')
    await user.selectOptions(select, 'cargo_front_left')
    expect((select as HTMLSelectElement).value).toBe('cargo_front_left')
  })

  it('can select end endpoint', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    const select = screen.getByTestId('end-endpoint-select')
    await user.selectOptions(select, 'vehicle_front_left_anchor')
    expect((select as HTMLSelectElement).value).toBe(
      'vehicle_front_left_anchor',
    )
  })

  it('can create connection', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    expect(screen.getByTestId('connections-list')).toBeTruthy()
    expect(screen.getByTestId('connection-count').textContent).toContain('1')
  })

  it('displays connection angle after creation', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const list = screen.getByTestId('connections-list')
    expect(within(list).getByText(/°/)).toBeTruthy()
  })

  it('displays angle with degree unit', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const angleElements = screen.getAllByText(/\d+\.\d+°/)
    expect(angleElements.length).toBeGreaterThan(0)
  })

  it('displays connection line coordinates', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    expect(
      screen.getAllByText(/前左绑扎点 → 车辆前左固定点/).length,
    ).toBeGreaterThan(0)
  })

  it('can remove connection', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const removeButtons = screen.getAllByText('取消连接')
    await user.click(removeButtons[0])
    expect(screen.getByTestId('no-connections')).toBeTruthy()
  })

  it('shows SVG diagram after connection', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    expect(screen.getByTestId('wire-rope-svg')).toBeTruthy()
  })

  it('logs create connection action', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const log = screen.getByTestId('wire-rope-operation-log')
    expect(within(log).getByText(/create_wire_rope_connection/)).toBeTruthy()
  })

  it('logs remove connection action', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const removeButtons = screen.getAllByText('取消连接')
    await user.click(removeButtons[0])
    const log = screen.getByTestId('wire-rope-operation-log')
    expect(within(log).getByText(/remove_wire_rope_connection/)).toBeTruthy()
  })

  it('shows feedback after creating connection', async () => {
    const user = userEvent.setup()
    render(<WireRopeConnectionPage />)
    await user.selectOptions(
      screen.getByTestId('start-endpoint-select'),
      'cargo_front_left',
    )
    await user.selectOptions(
      screen.getByTestId('end-endpoint-select'),
      'vehicle_front_left_anchor',
    )
    await user.click(screen.getByTestId('create-connection-button'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('已创建连接')
    expect(feedback.textContent).toContain('°')
  })
})
