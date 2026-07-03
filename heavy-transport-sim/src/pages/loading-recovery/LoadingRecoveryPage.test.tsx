import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import LoadingRecoveryPage from './LoadingRecoveryPage'

describe('LoadingRecoveryPage', () => {
  it('renders the page', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('loading-recovery-page')).toBeTruthy()
  })

  it('displays the page title', () => {
    render(<LoadingRecoveryPage />)
    expect(
      screen.getByText('Loading Reset, Undo & Error Recovery'),
    ).toBeTruthy()
  })

  it('displays current position', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('current-position')).toBeTruthy()
    expect(screen.getByTestId('current-position').textContent).toContain(
      'x: 0.00',
    )
  })

  it('displays initial position', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('initial-position')).toBeTruthy()
  })

  it('displays undo button', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('undo-button')).toBeTruthy()
  })

  it('undo button is disabled initially', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('undo-button')).toBeDisabled()
  })

  it('displays reset button', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('reset-button')).toBeTruthy()
  })

  it('displays log preservation notice', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('log-preservation-notice')).toBeTruthy()
    expect(screen.getByTestId('log-preservation-notice').textContent).toContain(
      'preserved',
    )
  })

  it('displays operation log', () => {
    render(<LoadingRecoveryPage />)
    expect(screen.getByTestId('operation-log')).toBeTruthy()
    const items = screen.getByTestId('operation-log').querySelectorAll('li')
    expect(items.length).toBeGreaterThanOrEqual(1)
  })

  it('displays teaching scope notices', () => {
    render(<LoadingRecoveryPage />)
    expect(
      screen.getByText(/Day83 step logging and scoring is not implemented/),
    ).toBeTruthy()
    expect(
      screen.getByText(/Day84 weekly module acceptance is not implemented/),
    ).toBeTruthy()
  })

  it('after move, undo button becomes enabled', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('undo-button')).not.toBeDisabled()
  })

  it('after move and undo, position is restored', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('current-position').textContent).toContain(
      'x: 1.00',
    )
    fireEvent.click(screen.getByTestId('undo-button'))
    expect(screen.getByTestId('current-position').textContent).toContain(
      'x: 0.00',
    )
  })

  it('after move and undo, undo button is disabled again', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('undo-button'))
    expect(screen.getByTestId('undo-button')).toBeDisabled()
  })

  it('reset shows confirmation dialog', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('reset-button'))
    expect(screen.getByTestId('reset-confirm')).toBeTruthy()
  })

  it('reset confirmation cancels', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('reset-button'))
    fireEvent.click(screen.getByTestId('reset-confirm-no'))
    expect(screen.queryByTestId('reset-confirm')).toBeNull()
  })

  it('reset returns to initial position', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('reset-button'))
    fireEvent.click(screen.getByTestId('reset-confirm-yes'))
    expect(screen.getByTestId('current-position').textContent).toContain(
      'x: 0.00',
    )
  })

  it('logs are preserved after reset', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('reset-button'))
    fireEvent.click(screen.getByTestId('reset-confirm-yes'))
    const items = screen.getByTestId('operation-log').querySelectorAll('li')
    expect(items.length).toBeGreaterThanOrEqual(3)
  })

  it('error state shows error banner and recovery button', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('test-out-of-bounds'))
    expect(screen.getByTestId('error-banner')).toBeTruthy()
    expect(screen.getByTestId('recover-button')).toBeTruthy()
  })

  it('recovery from error restores last valid position', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('test-out-of-bounds'))
    fireEvent.click(screen.getByTestId('recover-button'))
    expect(screen.getByTestId('current-position').textContent).toContain(
      'x: 1.00',
    )
    expect(screen.queryByTestId('error-banner')).toBeNull()
  })

  it('collision error shows recovery option', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('test-collision'))
    expect(screen.getByTestId('error-banner')).toBeTruthy()
  })

  it('logs show move, error, and recovery events', () => {
    render(<LoadingRecoveryPage />)
    fireEvent.click(screen.getByTestId('move-positive-x'))
    fireEvent.click(screen.getByTestId('test-out-of-bounds'))
    fireEvent.click(screen.getByTestId('recover-button'))
    const logText = screen.getByTestId('operation-log').textContent!
    expect(logText).toContain('snapshot_created')
    expect(logText).toContain('recovery_blocked')
    expect(logText).toContain('recover_from_error')
  })
})
