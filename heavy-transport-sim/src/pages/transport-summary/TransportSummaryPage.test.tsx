import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import TransportSummaryPage from './TransportSummaryPage'

const resultIds = [
  'vehicle_selection',
  'route_selection',
  'vehicle_group',
  'cargo_loading',
  'lashing',
]

describe('TransportSummaryPage', () => {
  it('renders the page', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByTestId('transport-summary-page')).toBeTruthy()
  })

  it('displays page title', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByText('运输前关键结果汇总')).toBeTruthy()
  })

  it('displays all five key results', () => {
    render(<TransportSummaryPage />)
    for (const id of resultIds) {
      expect(screen.getByTestId(`key-result-${id}`)).toBeTruthy()
    }
  })

  it('displays result titles', () => {
    render(<TransportSummaryPage />)
    expect(screen.getAllByText('配车结果').length).toBeGreaterThan(0)
    expect(screen.getAllByText('路线结果').length).toBeGreaterThan(0)
    expect(screen.getAllByText('车组结果').length).toBeGreaterThan(0)
    expect(screen.getAllByText('装车结果').length).toBeGreaterThan(0)
    expect(screen.getAllByText('绑扎结果').length).toBeGreaterThan(0)
  })

  it('shows all results as missing initially', () => {
    render(<TransportSummaryPage />)
    for (const id of resultIds) {
      const status = screen.getByTestId(`result-status-${id}`)
      expect(within(status).getByText('缺失')).toBeTruthy()
    }
  })

  it('shows enter transport button disabled', () => {
    render(<TransportSummaryPage />)
    const button = screen.getByTestId(
      'enter-transport-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('shows blocked reasons', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByTestId('blocked-reasons')).toBeTruthy()
  })

  it('shows missing reasons for each result', () => {
    render(<TransportSummaryPage />)
    for (const id of resultIds) {
      expect(screen.getByTestId(`missing-reason-${id}`)).toBeTruthy()
    }
  })

  it('shows return links for missing results', () => {
    render(<TransportSummaryPage />)
    for (const id of resultIds) {
      expect(screen.getByTestId(`return-link-${id}`)).toBeTruthy()
    }
  })

  it('shows readiness badge as not ready', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByTestId('readiness-badge').textContent).toContain(
      '无法进入运输',
    )
  })

  it('shows readiness status', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByTestId('readiness-status').textContent).toContain(
      '未就绪',
    )
  })

  it('displays teaching scope: Day92 only', () => {
    render(<TransportSummaryPage />)
    expect(
      screen.getAllByText(/Day92 汇总配车、路线、车组、装车和绑扎五类关键结果/)
        .length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching scope: Day93 handoff', () => {
    render(<TransportSummaryPage />)
    expect(
      screen.getAllByText(
        /Day93 运输前复验页面已由 \/student\/transport-precheck 承接/,
      ).length,
    ).toBeGreaterThan(0)
  })

  it('displays teaching disclaimer', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByText(/运输前汇总检查为教学简化门控/)).toBeTruthy()
  })

  it('displays operation log with initial view entry', () => {
    render(<TransportSummaryPage />)
    const log = screen.getByTestId('transport-summary-operation-log')
    expect(within(log).getByText(/view_transport_input_summary/)).toBeTruthy()
  })

  it('can click recheck button', async () => {
    const user = userEvent.setup()
    render(<TransportSummaryPage />)
    await user.click(screen.getByTestId('recheck-button'))
    const log = screen.getByTestId('transport-summary-operation-log')
    expect(within(log).getByText(/collect_transport_key_results/)).toBeTruthy()
  })

  it('allows entering transport after rechecking completed prior results', async () => {
    const user = userEvent.setup()
    render(<TransportSummaryPage />)

    await user.click(screen.getByTestId('recheck-button'))

    const button = screen.getByTestId(
      'enter-transport-button',
    ) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(screen.getByTestId('readiness-badge').textContent).toContain(
      '可以进入运输',
    )

    await user.click(button)
    const log = screen.getByTestId('transport-summary-operation-log')
    expect(within(log).getAllByText(/transport_entry_allowed/).length).toBe(2)
  })

  it('shows disabled reason when cannot enter', () => {
    render(<TransportSummaryPage />)
    expect(screen.getByTestId('enter-transport-disabled-reason')).toBeTruthy()
  })

  it('displays stage names', () => {
    render(<TransportSummaryPage />)
    expect(screen.getAllByText('配车阶段').length).toBeGreaterThan(0)
    expect(screen.getAllByText('路线勘测阶段').length).toBeGreaterThan(0)
    expect(screen.getAllByText('车组配置阶段').length).toBeGreaterThan(0)
    expect(screen.getAllByText('货物装车阶段').length).toBeGreaterThan(0)
    expect(screen.getAllByText('绑扎加固阶段').length).toBeGreaterThan(0)
  })
})
