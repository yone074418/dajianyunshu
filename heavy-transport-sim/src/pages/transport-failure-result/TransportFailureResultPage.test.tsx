import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TransportFailureResultPage from './TransportFailureResultPage'

describe('TransportFailureResultPage', () => {
  it('renders the page', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByText('运输失败结果')).toBeTruthy()
  })

  it('shows failure status', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-status').textContent).toBe('失败')
  })

  it('shows route ID', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-route-id').textContent).toBe(
      'route_b',
    )
  })

  it('shows failure reason', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-reason').textContent).toContain(
      '限高',
    )
  })

  it('shows obstacle title', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-obstacle').textContent).toBe(
      '限高架',
    )
  })

  it('shows destination not reached', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-destination').textContent).toBe(
      '否',
    )
  })

  it('shows failure progress', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-progress').textContent).toBe(
      '30%',
    )
  })

  it('shows animation outcome', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-outcome').textContent).toBe(
      '完整播放失败动画',
    )
  })

  it('shows failure description', () => {
    render(<TransportFailureResultPage />)
    expect(
      screen.getByTestId('failure-result-description').textContent,
    ).toContain('限高')
  })

  it('shows correction suggestion', () => {
    render(<TransportFailureResultPage />)
    expect(
      screen.getByTestId('failure-result-suggestion').textContent,
    ).toContain('配车')
  })

  it('shows return link', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-return-link')).toBeTruthy()
  })

  it('displays teaching scope statements', () => {
    render(<TransportFailureResultPage />)
    expect(
      screen.getAllByText(/Day95 只做错误路线障碍失败动画/).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByText(/Day96 才做实验结束/).length).toBeGreaterThan(0)
  })

  it('shows action links', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByText('返回修改')).toBeTruthy()
    expect(screen.getByText('重新查看失败动画')).toBeTruthy()
  })

  it('shows operation log', () => {
    render(<TransportFailureResultPage />)
    expect(screen.getByTestId('failure-result-operation-log')).toBeTruthy()
  })
})
