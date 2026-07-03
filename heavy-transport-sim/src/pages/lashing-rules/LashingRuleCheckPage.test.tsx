import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LashingRuleCheckPage from './LashingRuleCheckPage'

describe('LashingRuleCheckPage', () => {
  it('renders the page', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByTestId('lashing-rule-check-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByText('夹角、倒八字和对称性规则')).toBeTruthy()
  })

  it('displays evaluate button', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByTestId('evaluate-rules-button')).toBeTruthy()
  })

  it('displays connections summary', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByTestId('connections-summary')).toBeTruthy()
  })

  it('shows no rule result initially', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByTestId('no-rule-result')).toBeTruthy()
  })

  it('displays config with max angle 60', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getAllByText('60°').length).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day89 only', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getAllByText(/Day89 只做/).length).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day90 not implemented', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getAllByText(/Day90 才做/).length).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<LashingRuleCheckPage />)
    expect(screen.getByText(/所有绑扎规则判定均为教学简化规则/)).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<LashingRuleCheckPage />)
    const log = screen.getByTestId('lashing-rule-operation-log')
    expect(log.textContent).toContain('view_lashing_rules')
  })

  it('can execute rule check', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('rule-result-summary')).toBeTruthy()
  })

  it('shows overall status after evaluation', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('overall-status')).toBeTruthy()
  })

  it('shows rule checks list after evaluation', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('rule-checks-list')).toBeTruthy()
  })

  it('shows angle limit check', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('rule-check-angle_limit')).toBeTruthy()
  })

  it('shows inverted V check', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('rule-check-inverted_v_arrangement')).toBeTruthy()
  })

  it('shows symmetry checks', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('rule-check-left_right_symmetry')).toBeTruthy()
    expect(screen.getByTestId('rule-check-front_rear_symmetry')).toBeTruthy()
  })

  it('logs evaluate action', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    const log = screen.getByTestId('lashing-rule-operation-log')
    expect(log.textContent).toContain('lashing_rules_passed')
  })

  it('demo connections show angle values', () => {
    render(<LashingRuleCheckPage />)
    const angleElements = screen.getAllByText(/28\.5°/)
    expect(angleElements.length).toBeGreaterThan(0)
  })

  it('displays next action after evaluation', async () => {
    const user = userEvent.setup()
    render(<LashingRuleCheckPage />)
    await user.click(screen.getByTestId('evaluate-rules-button'))
    expect(screen.getByTestId('next-action')).toBeTruthy()
  })
})
