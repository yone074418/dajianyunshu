import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LashingPreparationSequencePage from './LashingPreparationSequencePage'

describe('LashingPreparationSequencePage', () => {
  it('renders the page', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByTestId('lashing-preparation-sequence-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByText('橡胶垫、梯子、安全带操作顺序')).toBeTruthy()
  })

  it('displays all three step cards', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByTestId('sequence-step-place_rubber_pad')).toBeTruthy()
    expect(screen.getByTestId('sequence-step-setup_ladder')).toBeTruthy()
    expect(screen.getByTestId('sequence-step-wear_safety_belt')).toBeTruthy()
  })

  it('displays step titles', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getAllByText('放置橡胶垫').length).toBeGreaterThan(0)
    expect(screen.getAllByText('使用梯子').length).toBeGreaterThan(0)
    expect(screen.getAllByText('佩戴安全带').length).toBeGreaterThan(0)
  })

  it('shows rubber_pad as available initially', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByTestId('step-status-place_rubber_pad')).toBeTruthy()
  })

  it('shows ladder as locked initially', () => {
    render(<LashingPreparationSequencePage />)
    const status = screen.getByTestId('step-status-setup_ladder')
    expect(within(status).getByText(/未解锁/)).toBeTruthy()
  })

  it('shows safety_belt as locked initially', () => {
    render(<LashingPreparationSequencePage />)
    const status = screen.getByTestId('step-status-wear_safety_belt')
    expect(within(status).getByText(/未解锁/)).toBeTruthy()
  })

  it('displays teaching scope: Day86 only', () => {
    render(<LashingPreparationSequencePage />)
    expect(
      screen.getAllByText(/Day86 只做准备工具顺序/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day87 not implemented', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByText(/Day87 才做四个绑扎点选择/)).toBeTruthy()
  })

  it('displays teaching scope: Day88 not implemented', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByText(/Day88 才做钢丝绳连接/)).toBeTruthy()
  })

  it('displays teaching disclaimer', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByText(/所有绑扎判断均为教学规则/)).toBeTruthy()
  })

  it('displays current step label', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByTestId('current-step-label')).toBeTruthy()
  })

  it('displays progress indicator', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getByTestId('sequence-progress')).toBeTruthy()
    expect(screen.getByText(/0 \/ 3 步骤完成/)).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<LashingPreparationSequencePage />)
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(
      within(log).getByText(/view_lashing_preparation_sequence/),
    ).toBeTruthy()
  })

  it('can complete rubber_pad step', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('橡胶垫已放置完成')
  })

  it('blocks ladder when rubber_pad not completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-locked-setup_ladder'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('请先完成')
    expect(feedback.textContent).toContain('放置橡胶垫')
  })

  it('blocks safety_belt when rubber_pad not completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-locked-wear_safety_belt'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('请先完成')
  })

  it('blocks safety_belt when only rubber_pad completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-locked-wear_safety_belt'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('请先完成')
    expect(feedback.textContent).toContain('使用梯子')
  })

  it('allows ladder after rubber_pad completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-action-setup_ladder'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('梯子已架设完成')
  })

  it('allows safety_belt after rubber_pad and ladder completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-action-setup_ladder'))
    await user.click(screen.getByTestId('step-action-wear_safety_belt'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('安全带已佩戴完成')
  })

  it('shows completed banner after all steps done', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-action-setup_ladder'))
    await user.click(screen.getByTestId('step-action-wear_safety_belt'))
    expect(screen.getByTestId('sequence-completed-banner')).toBeTruthy()
  })

  it('shows blocked reason after jump attempt', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-locked-setup_ladder'))
    expect(screen.getByTestId('blocked-reason')).toBeTruthy()
  })

  it('logs rubber_pad completion', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(within(log).getByText(/complete_rubber_pad_step/)).toBeTruthy()
  })

  it('logs ladder completion', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-action-setup_ladder'))
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(within(log).getByText(/complete_ladder_step/)).toBeTruthy()
  })

  it('logs safety_belt completion as sequence_completed', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('step-action-setup_ladder'))
    await user.click(screen.getByTestId('step-action-wear_safety_belt'))
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(within(log).getByText(/sequence_completed/)).toBeTruthy()
  })

  it('logs jump_blocked action', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-locked-setup_ladder'))
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(within(log).getByText(/jump_blocked/)).toBeTruthy()
  })

  it('can reset the sequence', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    await user.click(screen.getByTestId('reset-sequence'))
    const log = screen.getByTestId('lashing-sequence-operation-log')
    expect(within(log).getByText(/sequence_reset/)).toBeTruthy()
  })

  it('shows correct next action hint', async () => {
    const user = userEvent.setup()
    render(<LashingPreparationSequencePage />)
    await user.click(screen.getByTestId('step-action-place_rubber_pad'))
    const feedback = screen.getByTestId('feedback-message')
    expect(feedback.textContent).toContain('梯子')
  })

  it('step descriptions are displayed', () => {
    render(<LashingPreparationSequencePage />)
    expect(screen.getAllByText(/防滑.*缓冲/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/登高通道/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/安全带/).length).toBeGreaterThan(0)
  })
})
