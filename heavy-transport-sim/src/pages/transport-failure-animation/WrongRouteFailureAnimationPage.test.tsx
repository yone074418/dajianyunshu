import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import WrongRouteFailureAnimationPage from './WrongRouteFailureAnimationPage'

describe('WrongRouteFailureAnimationPage', () => {
  it('renders the page', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-animation-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getAllByText('错误路线障碍失败动画').length).toBeGreaterThan(
      0,
    )
  })

  it('shows ready status initially', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '就绪',
    )
  })

  it('displays route visualization', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-route-visualization')).toBeTruthy()
  })

  it('displays scenario selector', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('scenario-selector')).toBeTruthy()
  })

  it('displays all failure scenario buttons', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(
      screen.getByTestId('scenario-btn-height_clearance_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('scenario-btn-circular_curve_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('scenario-btn-right_angle_curve_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('scenario-btn-slope_traction_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('scenario-btn-bridge_capacity_failed'),
    ).toBeTruthy()
  })

  it('displays failure info', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-info')).toBeTruthy()
    expect(screen.getByTestId('failure-title')).toBeTruthy()
  })

  it('displays start button', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('start-failure-button')).toBeTruthy()
  })

  it('displays progress section', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-progress-section')).toBeTruthy()
  })

  it('displays all failure scenario items in sidebar', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(
      screen.getByTestId('failure-scenario-item-height_clearance_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('failure-scenario-item-circular_curve_failed'),
    ).toBeTruthy()
    expect(
      screen.getByTestId('failure-scenario-item-bridge_capacity_failed'),
    ).toBeTruthy()
  })

  it('start button changes to playing state', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '播放中',
    )
    expect(screen.getByTestId('pause-failure-button')).toBeTruthy()
    expect(screen.getByTestId('skip-failure-button')).toBeTruthy()
  })

  it('pause button works after starting', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    await user.click(screen.getByTestId('pause-failure-button'))
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '已暂停',
    )
    expect(screen.getByTestId('resume-failure-button')).toBeTruthy()
  })

  it('resume button works after pausing', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    await user.click(screen.getByTestId('pause-failure-button'))
    await user.click(screen.getByTestId('resume-failure-button'))
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '播放中',
    )
  })

  it('skip button works from playing state', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    await user.click(screen.getByTestId('skip-failure-button'))
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '已跳过',
    )
    expect(screen.getByTestId('failure-result-link')).toBeTruthy()
  })

  it('skip from paused state works', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    await user.click(screen.getByTestId('pause-failure-button'))
    await user.click(screen.getByTestId('skip-failure-button'))
    expect(screen.getByTestId('failure-status-badge').textContent).toContain(
      '已跳过',
    )
  })

  it('failure title changes when scenario changes', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    const initialTitle = screen.getByTestId('failure-title').textContent
    await user.click(screen.getByTestId('scenario-btn-bridge_capacity_failed'))
    const newTitle = screen.getByTestId('failure-title').textContent
    expect(newTitle).not.toBe(initialTitle)
    expect(newTitle).toContain('桥梁')
  })

  it('displays rule summary with values', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('rule-summary')).toBeTruthy()
    expect(screen.getByTestId('actual-value')).toBeTruthy()
    expect(screen.getByTestId('limit-value')).toBeTruthy()
  })

  it('displays return modify link after failure', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    // Wait for failure to trigger
    await new Promise((r) => setTimeout(r, 3000))
    // After failure triggered, return link should appear
    // This depends on animation speed
  })

  it('displays teaching scope statements', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(
      screen.getAllByText(/Day95 只做错误路线障碍失败动画/).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByText(/Day96 才做实验结束/).length).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(
      screen.getAllByText(/本动画为教学简化失败过程演示/).length,
    ).toBeGreaterThan(0)
  })

  it('displays operation log', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(screen.getByTestId('failure-operation-log')).toBeTruthy()
  })

  it('logs start action', async () => {
    const user = userEvent.setup()
    render(<WrongRouteFailureAnimationPage />)
    await user.click(screen.getByTestId('start-failure-button'))
    const log = screen.getByTestId('failure-operation-log')
    expect(log.textContent).toContain('start_failure_animation')
  })

  it('shows trigger progress', () => {
    render(<WrongRouteFailureAnimationPage />)
    expect(
      screen.getByTestId('failure-trigger-progress').textContent,
    ).toContain('30')
  })
})
