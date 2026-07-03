import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PlacementTolerancePage from './PlacementTolerancePage'

describe('PlacementTolerancePage', () => {
  it('renders the page', () => {
    render(<PlacementTolerancePage />)
    expect(screen.getByTestId('placement-tolerance-page')).toBeTruthy()
  })

  it('displays the page title', () => {
    render(<PlacementTolerancePage />)
    expect(screen.getByText('Correct Placement Tolerance')).toBeTruthy()
  })

  it('displays tolerance configuration values', () => {
    render(<PlacementTolerancePage />)
    expect(screen.getByTestId('tolerance-config')).toBeTruthy()
    expect(screen.getByText('0.300 m')).toBeTruthy()
    expect(screen.getByText('0.500 m')).toBeTruthy()
    expect(screen.getByText('0.600 m')).toBeTruthy()
    expect(screen.getByText('20.0%')).toBeTruthy()
  })

  it('displays check results', () => {
    render(<PlacementTolerancePage />)
    expect(screen.getByTestId('check-results')).toBeTruthy()
    expect(screen.getByTestId('check-parameter_completeness')).toBeTruthy()
    expect(screen.getByTestId('check-offset_x_tolerance')).toBeTruthy()
    expect(screen.getByTestId('check-offset_z_tolerance')).toBeTruthy()
    expect(screen.getByTestId('check-absolute_offset_tolerance')).toBeTruthy()
    expect(screen.getByTestId('check-load_imbalance_tolerance')).toBeTruthy()
  })

  it('displays overall result as pass when offsets are zero', () => {
    render(<PlacementTolerancePage />)
    const overall = screen.getByTestId('overall-result')
    expect(overall.textContent).toContain('PASS')
    expect(overall.textContent).toContain('可以继续')
  })

  it('continue button is enabled when all checks pass', () => {
    render(<PlacementTolerancePage />)
    const btn = screen.getByTestId('continue-button')
    expect(btn).not.toBeDisabled()
    expect(btn.textContent).toBe('Continue to Next Step')
  })

  it('continue button is disabled when offset exceeds tolerance', () => {
    render(<PlacementTolerancePage />)
    const slider = screen.getByTestId('offset-x-slider')
    fireEvent.change(slider, { target: { value: '0.35' } })
    const btn = screen.getByTestId('continue-button')
    expect(btn).toBeDisabled()
    expect(btn.textContent).toBe('Cannot Continue')
  })

  it('displays blocked reason when continue is disabled', () => {
    render(<PlacementTolerancePage />)
    const slider = screen.getByTestId('offset-x-slider')
    fireEvent.change(slider, { target: { value: '0.35' } })
    expect(screen.getByTestId('continue-blocked-reason')).toBeTruthy()
    expect(screen.getByTestId('continue-blocked-reason').textContent).toContain(
      '超出容差',
    )
  })

  it('shows boundary warning when offset equals tolerance', () => {
    render(<PlacementTolerancePage />)
    const slider = screen.getByTestId('offset-x-slider')
    fireEvent.change(slider, { target: { value: '0.3' } })
    expect(screen.getByTestId('boundary-warning')).toBeTruthy()
    expect(screen.getByTestId('boundary-warning').textContent).toContain(
      'boundary',
    )
  })

  it('shows pass_with_warning status when on boundary', () => {
    render(<PlacementTolerancePage />)
    const slider = screen.getByTestId('offset-x-slider')
    fireEvent.change(slider, { target: { value: '0.3' } })
    const badge = screen.getByTestId('tolerance-status-badge')
    expect(badge.textContent).toContain('BOUNDARY')
  })

  it('evaluate button creates operation log entries', () => {
    render(<PlacementTolerancePage />)
    fireEvent.click(screen.getByTestId('evaluate-tolerance'))
    const logList = screen.getByTestId('tolerance-operation-log')
    expect(logList.querySelectorAll('li').length).toBeGreaterThanOrEqual(2)
  })

  it('continue button click creates operation log', () => {
    render(<PlacementTolerancePage />)
    fireEvent.click(screen.getByTestId('continue-button'))
    const logList = screen.getByTestId('tolerance-operation-log')
    expect(logList.querySelectorAll('li').length).toBeGreaterThanOrEqual(1)
  })

  it('displays visualization', () => {
    render(<PlacementTolerancePage />)
    expect(screen.getByTestId('tolerance-visualization')).toBeTruthy()
  })

  it('displays teaching scope notice', () => {
    render(<PlacementTolerancePage />)
    expect(
      screen.getByText(/Day82 reset\/undo recovery is not implemented/),
    ).toBeTruthy()
    expect(
      screen.getByText(/Day83 step logging and scoring is not implemented/),
    ).toBeTruthy()
  })

  it('displays teaching note', () => {
    render(<PlacementTolerancePage />)
    const matches = screen.getAllByText(/教学简化/)
    expect(matches.length).toBeGreaterThan(0)
  })
})
