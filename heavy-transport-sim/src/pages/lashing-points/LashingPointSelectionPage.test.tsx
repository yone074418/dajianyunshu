import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LashingPointSelectionPage from './LashingPointSelectionPage'

const pointIds = ['front_left', 'front_right', 'rear_left', 'rear_right']

const pointNames: Record<string, string> = {
  front_left: '前左绑扎点',
  front_right: '前右绑扎点',
  rear_left: '后左绑扎点',
  rear_right: '后右绑扎点',
}

describe('LashingPointSelectionPage', () => {
  it('renders the page', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getByTestId('lashing-point-selection-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getByText('四个绑扎点选择与高亮')).toBeTruthy()
  })

  it('displays all four point cards', () => {
    render(<LashingPointSelectionPage />)
    for (const pointId of pointIds) {
      expect(screen.getByTestId(`lashing-point-card-${pointId}`)).toBeTruthy()
    }
  })

  it('displays point names', () => {
    render(<LashingPointSelectionPage />)
    for (const name of Object.values(pointNames)) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }
  })

  it('shows selected count as 0 / 4 initially', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getByTestId('selected-count').textContent).toContain('0 / 4')
  })

  it('shows no selected points initially', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getByTestId('no-selected-points')).toBeTruthy()
  })

  it('displays teaching scope: Day87 only', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getAllByText(/Day87 只做绑扎点选择/).length).toBeGreaterThan(
      0,
    )
  })

  it('displays teaching scope: Day88 not implemented', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getAllByText(/Day88 才做钢丝绳连接/).length).toBeGreaterThan(
      0,
    )
  })

  it('displays teaching scope: Day89 not implemented', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getAllByText(/Day89 才做夹角/).length).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getByText(/所有绑扎判断均为教学规则/)).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<LashingPointSelectionPage />)
    const log = screen.getByTestId('lashing-point-operation-log')
    expect(within(log).getByText(/view_lashing_point_selection/)).toBeTruthy()
  })

  it('can select a point', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('selected-count').textContent).toContain('1 / 4')
  })

  it('shows highlight indicator after selection', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('highlight-indicator-front_left')).toBeTruthy()
  })

  it('can unselect a point', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('selected-points-list')).toBeTruthy()
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('no-selected-points')).toBeTruthy()
  })

  it('toggle unselects already selected point', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('selected-count').textContent).toContain('1 / 4')
    await user.click(screen.getByTestId('toggle-point-front_left'))
    expect(screen.getByTestId('selected-count').textContent).toContain('0 / 4')
  })

  it('can select all four points', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    for (const pointId of pointIds) {
      await user.click(screen.getByTestId(`toggle-point-${pointId}`))
    }
    expect(screen.getByTestId('selected-count').textContent).toContain('4 / 4')
  })

  it('shows selected points in sidebar', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    await user.click(screen.getByTestId('toggle-point-rear_right'))
    const list = screen.getByTestId('selected-points-list')
    expect(within(list).getByText('前左绑扎点')).toBeTruthy()
    expect(within(list).getByText('后右绑扎点')).toBeTruthy()
  })

  it('continue button disabled initially', () => {
    render(<LashingPointSelectionPage />)
    const button = screen.getByTestId(
      'continue-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('continue button disabled with fewer than 4 points', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    await user.click(screen.getByTestId('toggle-point-front_right'))
    const button = screen.getByTestId(
      'continue-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('shows disabled reason with fewer than 4 points', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    const reason = screen.getByTestId('continue-disabled-reason')
    expect(reason.textContent).toContain('3')
  })

  it('continue button enabled with 4 unique points', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    for (const pointId of pointIds) {
      await user.click(screen.getByTestId(`toggle-point-${pointId}`))
    }
    const button = screen.getByTestId(
      'continue-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(false)
  })

  it('shows missing points reason in disabled state', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    const reason = screen.getByTestId('continue-disabled-reason')
    expect(reason.textContent).toContain('3')
    expect(
      (screen.getByTestId('continue-button') as HTMLButtonElement).disabled,
    ).toBe(true)
  })

  it('allows continue with 4 unique points', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    for (const pointId of pointIds) {
      await user.click(screen.getByTestId(`toggle-point-${pointId}`))
    }
    await user.click(screen.getByTestId('continue-button'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('可以进入下一步')
  })

  it('logs select action', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    const log = screen.getByTestId('lashing-point-operation-log')
    expect(within(log).getByText(/select_lashing_point/)).toBeTruthy()
  })

  it('logs unselect action', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    await user.click(screen.getByTestId('toggle-point-front_left'))
    const log = screen.getByTestId('lashing-point-operation-log')
    expect(within(log).getByText(/unselect_lashing_point/)).toBeTruthy()
  })

  it('logs unselect action after toggle', async () => {
    const user = userEvent.setup()
    render(<LashingPointSelectionPage />)
    await user.click(screen.getByTestId('toggle-point-front_left'))
    await user.click(screen.getByTestId('toggle-point-front_left'))
    const log = screen.getByTestId('lashing-point-operation-log')
    expect(within(log).getByText(/unselect_lashing_point/)).toBeTruthy()
  })

  it('point descriptions are displayed', () => {
    render(<LashingPointSelectionPage />)
    expect(screen.getAllByText(/前方左侧/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/后方右侧/).length).toBeGreaterThan(0)
  })
})
