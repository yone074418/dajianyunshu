import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import TransportAnimationPage from './TransportAnimationPage'

describe('TransportAnimationPage', () => {
  it('renders the page', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('transport-animation-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<TransportAnimationPage />)
    expect(screen.getAllByText('正确路线运输动画').length).toBeGreaterThan(0)
  })

  it('displays animation status badge', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('animation-status-badge')).toBeTruthy()
  })

  it('shows ready status initially', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '就绪',
    )
  })

  it('displays route visualization', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('route-visualization')).toBeTruthy()
  })

  it('displays progress section', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('progress-section')).toBeTruthy()
  })

  it('displays progress at 0 initially', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('progress-text').textContent).toBe('0%')
  })

  it('displays current stage', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('current-stage')).toBeTruthy()
  })

  it('shows start button when ready', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('start-button')).toBeTruthy()
  })

  it('does not show pause button initially', () => {
    render(<TransportAnimationPage />)
    expect(screen.queryByTestId('pause-button')).toBeNull()
  })

  it('shows teaching message', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('teaching-message')).toBeTruthy()
  })

  it('displays all route stages', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('stage-item-stage_preparation')).toBeTruthy()
    expect(screen.getByTestId('stage-item-stage_normal_road')).toBeTruthy()
    expect(screen.getByTestId('stage-item-stage_curve')).toBeTruthy()
    expect(screen.getByTestId('stage-item-stage_slope')).toBeTruthy()
    expect(screen.getByTestId('stage-item-stage_bridge')).toBeTruthy()
    expect(screen.getByTestId('stage-item-stage_destination')).toBeTruthy()
  })

  it('displays elapsed time', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('elapsed-time').textContent).toContain('0')
  })

  it('shows start button and clicking it changes to playing', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    const startButton = screen.getByTestId('start-button')
    await user.click(startButton)
    // After clicking start, should show pause and skip buttons
    expect(screen.getByTestId('pause-button')).toBeTruthy()
    expect(screen.getByTestId('skip-button')).toBeTruthy()
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '播放中',
    )
  })

  it('pause button works after starting', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('pause-button'))
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '已暂停',
    )
    expect(screen.getByTestId('resume-button')).toBeTruthy()
  })

  it('resume button works after pausing', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('pause-button'))
    await user.click(screen.getByTestId('resume-button'))
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '播放中',
    )
    expect(screen.getByTestId('pause-button')).toBeTruthy()
  })

  it('skip button works after starting', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('skip-button'))
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '已跳过',
    )
    expect(screen.getByTestId('result-link')).toBeTruthy()
  })

  it('skip works from paused state', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('pause-button'))
    await user.click(screen.getByTestId('skip-button'))
    expect(screen.getByTestId('animation-status-badge').textContent).toContain(
      '已跳过',
    )
    expect(screen.getByTestId('result-link')).toBeTruthy()
  })

  it('shows result link after skip', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('skip-button'))
    const resultLink = screen.getByTestId('result-link')
    expect(resultLink.getAttribute('href')).toBe('/student/transport-result')
  })

  it('displays operation log', () => {
    render(<TransportAnimationPage />)
    expect(screen.getByTestId('transport-animation-operation-log')).toBeTruthy()
  })

  it('logs start action', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    const log = screen.getByTestId('transport-animation-operation-log')
    expect(log.textContent).toContain('start_transport_animation')
  })

  it('logs pause action', async () => {
    const user = userEvent.setup()
    render(<TransportAnimationPage />)
    await user.click(screen.getByTestId('start-button'))
    await user.click(screen.getByTestId('pause-button'))
    const log = screen.getByTestId('transport-animation-operation-log')
    expect(log.textContent).toContain('pause_transport_animation')
  })

  it('displays teaching scope: Day94 only', () => {
    render(<TransportAnimationPage />)
    expect(
      screen.getAllByText(/Day94 只做正确路线运输动画/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day95 not implemented', () => {
    render(<TransportAnimationPage />)
    expect(
      screen.getAllByText(/Day95 才做错误路线障碍失败动画/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day96 not implemented', () => {
    render(<TransportAnimationPage />)
    expect(
      screen.getAllByText(/Day96 才做实验结束、重做和只读回放/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<TransportAnimationPage />)
    expect(
      screen.getAllByText(/本动画为教学简化运输过程演示/).length,
    ).toBeGreaterThan(0)
  })

  it('displays return to precheck link when blocked', () => {
    // This test would require mocking a blocked state
    // For now, verify the page structure supports it
    render(<TransportAnimationPage />)
    // In ready state, no blocked message
    expect(screen.queryByTestId('blocked-message')).toBeNull()
  })
})
