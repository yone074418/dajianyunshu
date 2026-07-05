import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TransportResultPage from './TransportResultPage'

describe('TransportResultPage', () => {
  it('renders the page', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('transport-result-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<TransportResultPage />)
    expect(screen.getByText('运输结果')).toBeTruthy()
  })

  it('displays success title', () => {
    render(<TransportResultPage />)
    expect(screen.getByText('正确路线运输成功')).toBeTruthy()
  })

  it('shows result status as success', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-status').textContent).toBe('成功')
  })

  it('shows route ID', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-route-id').textContent).toBe('route_a')
  })

  it('shows animation outcome as completed', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-animation-outcome').textContent).toBe(
      '自然播放完成',
    )
  })

  it('shows destination reached', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-destination').textContent).toBe('是')
  })

  it('shows progress at 100%', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-progress').textContent).toBe('100%')
  })

  it('shows elapsed time', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-elapsed').textContent).toContain('30')
  })

  it('shows result summary', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('result-summary').textContent).toContain(
      '正确路线运输动画自然播放完成',
    )
  })

  it('displays teaching scope: Day94 only', () => {
    render(<TransportResultPage />)
    expect(
      screen.getAllByText(/Day94 只做正确路线运输动画/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day95 not implemented', () => {
    render(<TransportResultPage />)
    expect(
      screen.getAllByText(/Day95 才做错误路线障碍失败动画/).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day96 not implemented', () => {
    render(<TransportResultPage />)
    expect(
      screen.getAllByText(/Day96 才做实验结束、重做和只读回放/).length,
    ).toBeGreaterThan(0)
  })

  it('shows return links', () => {
    render(<TransportResultPage />)
    expect(screen.getByText('返回运输前复验')).toBeTruthy()
    expect(screen.getByText('返回学生主页')).toBeTruthy()
  })

  it('shows operation log', () => {
    render(<TransportResultPage />)
    expect(screen.getByTestId('transport-result-operation-log')).toBeTruthy()
  })
})
