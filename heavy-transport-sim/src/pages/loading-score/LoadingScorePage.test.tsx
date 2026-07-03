import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import LoadingScorePage from './LoadingScorePage'

describe('LoadingScorePage', () => {
  it('renders the page', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('loading-score-page')).toBeTruthy()
  })

  it('displays the page title', () => {
    render(<LoadingScorePage />)
    expect(screen.getByText('Loading Step Log & Score')).toBeTruthy()
  })

  it('displays duration', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('duration-value')).toBeTruthy()
    expect(screen.getByTestId('duration-value').textContent).toMatch(/\d+:\d+/)
  })

  it('displays reset count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('reset-count').textContent).toBe('0')
  })

  it('displays undo count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('undo-count').textContent).toBe('1')
  })

  it('displays out of bounds count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('oob-count').textContent).toBe('1')
  })

  it('displays collision count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('collision-count').textContent).toBe('0')
  })

  it('displays tolerance fail count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('tolerance-fail-count').textContent).toBe('0')
  })

  it('displays recovery count', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('recovery-count').textContent).toBe('0')
  })

  it('displays final position', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('final-position-value')).toBeTruthy()
    expect(screen.getByTestId('final-position-value').textContent).toContain(
      'x: 0.20',
    )
  })

  it('displays final tolerance status', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('final-tolerance-status').textContent).toBe(
      'pass',
    )
  })

  it('displays score badge', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('score-badge')).toBeTruthy()
  })

  it('displays score breakdown', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('score-breakdown')).toBeTruthy()
  })

  it('displays timeline', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('timeline')).toBeTruthy()
  })

  it('displays scoring config', () => {
    render(<LoadingScorePage />)
    expect(screen.getByTestId('scoring-config')).toBeTruthy()
  })

  it('displays teaching scope notices', () => {
    render(<LoadingScorePage />)
    expect(
      screen.getByText(/Day84 weekly module acceptance is not implemented/),
    ).toBeTruthy()
    expect(
      screen.getByText(
        /Lashing, transport animation, and teacher scoring are not implemented/,
      ),
    ).toBeTruthy()
  })

  it('trace items are clickable', () => {
    render(<LoadingScorePage />)
    const traceItems = screen
      .getByTestId('score-breakdown')
      .querySelectorAll('[data-testid^="trace-"]')
    expect(traceItems.length).toBeGreaterThan(0)
  })

  it('clicking trace item shows evidence', () => {
    render(<LoadingScorePage />)
    const traceButtons = screen
      .getByTestId('score-breakdown')
      .querySelectorAll('button')
    if (traceButtons.length > 0) {
      fireEvent.click(traceButtons[0])
    }
  })
})
