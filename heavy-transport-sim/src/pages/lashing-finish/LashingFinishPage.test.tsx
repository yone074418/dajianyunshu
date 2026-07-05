import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LashingFinishPage from './LashingFinishPage'

describe('LashingFinishPage', () => {
  it('renders the page', () => {
    render(<LashingFinishPage />)
    expect(screen.getByTestId('lashing-finish-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<LashingFinishPage />)
    expect(screen.getByText('紧固葫芦和防磨衬垫收尾操作')).toBeTruthy()
  })

  it('displays prerequisite checks', () => {
    render(<LashingFinishPage />)
    expect(screen.getByTestId('prerequisite-checks')).toBeTruthy()
  })

  it('displays all prerequisite checks', () => {
    render(<LashingFinishPage />)
    expect(screen.getByTestId('prereq-tools_available')).toBeTruthy()
    expect(
      screen.getByTestId('prereq-preparation_sequence_completed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('prereq-four_lashing_points_selected'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('prereq-wire_rope_connections_completed'),
    ).toBeTruthy()
    expect(screen.getByTestId('prereq-lashing_rules_passed')).toBeTruthy()
  })

  it('displays two finish steps', () => {
    render(<LashingFinishPage />)
    expect(screen.getByTestId('finish-step-tighten_chain_hoist')).toBeTruthy()
    expect(screen.getByTestId('finish-step-place_anti_wear_liner')).toBeTruthy()
  })

  it('displays step titles', () => {
    render(<LashingFinishPage />)
    expect(screen.getAllByText('紧固葫芦收紧').length).toBeGreaterThan(0)
    expect(screen.getAllByText('防磨衬垫放置').length).toBeGreaterThan(0)
  })

  it('displays progress as 0/2 initially', () => {
    render(<LashingFinishPage />)
    expect(screen.getByText('0 / 2 步骤完成')).toBeTruthy()
  })

  it('displays teaching scope: Day90 only', () => {
    render(<LashingFinishPage />)
    expect(screen.getAllByText(/Day90 只做收尾操作/).length).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day91 not implemented', () => {
    render(<LashingFinishPage />)
    expect(
      screen.getAllByText(/Day91 才做绑扎加固周模块验收/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<LashingFinishPage />)
    expect(screen.getByText(/所有收尾操作均为教学简化规则/)).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<LashingFinishPage />)
    const log = screen.getByTestId('lashing-finish-operation-log')
    expect(within(log).getByText(/view_lashing_finish/)).toBeTruthy()
  })

  it('can complete tighten_chain_hoist', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('紧固葫芦收紧完成')
  })

  it('blocks place_anti_wear_liner before tighten_chain_hoist', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-locked-place_anti_wear_liner'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('紧固葫芦')
  })

  it('can complete both steps', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    await user.click(screen.getByTestId('step-action-place_anti_wear_liner'))
    expect(screen.getByTestId('finish-completed-banner')).toBeTruthy()
  })

  it('shows continue button disabled initially', () => {
    render(<LashingFinishPage />)
    const button = screen.getByTestId('continue-button') as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('shows continue button enabled after both steps', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    await user.click(screen.getByTestId('step-action-place_anti_wear_liner'))
    const button = screen.getByTestId('continue-button') as HTMLButtonElement
    expect(button.disabled).toBe(false)
  })

  it('shows no blocked reason when all prerequisites pass', () => {
    render(<LashingFinishPage />)
    expect(screen.queryByTestId('blocked-reason')).toBeNull()
  })

  it('can reset finish state', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    await user.click(screen.getByTestId('reset-finish'))
    const log = screen.getByTestId('lashing-finish-operation-log')
    expect(within(log).getByText(/lashing_finish_reset/)).toBeTruthy()
  })

  it('logs tighten_chain_hoist completion', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    const log = screen.getByTestId('lashing-finish-operation-log')
    expect(within(log).getByText(/tighten_chain_hoist/)).toBeTruthy()
  })

  it('logs place_anti_wear_liner completion', async () => {
    const user = userEvent.setup()
    render(<LashingFinishPage />)
    await user.click(screen.getByTestId('step-action-tighten_chain_hoist'))
    await user.click(screen.getByTestId('step-action-place_anti_wear_liner'))
    const log = screen.getByTestId('lashing-finish-operation-log')
    expect(within(log).getByText(/lashing_finish_completed/)).toBeTruthy()
  })
})
