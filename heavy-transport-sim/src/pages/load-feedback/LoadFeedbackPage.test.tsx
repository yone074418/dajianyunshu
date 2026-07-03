import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LoadFeedbackPage from './LoadFeedbackPage'

describe('LoadFeedbackPage', () => {
  it('shows the page with three region readings and total load', () => {
    render(<LoadFeedbackPage />)

    expect(screen.getByTestId('load-feedback-page')).toBeInTheDocument()
    expect(screen.getByTestId('reading-front')).toBeInTheDocument()
    expect(screen.getByTestId('reading-middle')).toBeInTheDocument()
    expect(screen.getByTestId('reading-rear')).toBeInTheDocument()
    expect(screen.getByTestId('total-load')).toHaveTextContent(/\d/)
    expect(screen.getByTestId('imbalance')).toBeInTheDocument()
  })

  it('each reading displays a unit', () => {
    render(<LoadFeedbackPage />)

    expect(screen.getByTestId('value-front')).toHaveTextContent('t')
    expect(screen.getByTestId('value-middle')).toHaveTextContent('t')
    expect(screen.getByTestId('value-rear')).toHaveTextContent('t')
  })

  it('readings change when cargo moves laterally', async () => {
    const user = userEvent.setup()
    render(<LoadFeedbackPage />)

    const frontBefore = screen.getByTestId('value-front').textContent

    await user.click(screen.getByTestId('move-positive-x'))

    const frontAfter = screen.getByTestId('value-front').textContent
    expect(frontAfter).not.toBe(frontBefore)
  })

  it('readings change when cargo moves rearward', async () => {
    const user = userEvent.setup()
    render(<LoadFeedbackPage />)

    const rearBefore = screen.getByTestId('value-rear').textContent

    await user.click(screen.getByTestId('move-positive-z'))

    const rearAfter = screen.getByTestId('value-rear').textContent
    expect(rearAfter).not.toBe(rearBefore)
  })

  it('readings reset to initial after reset button', async () => {
    const user = userEvent.setup()
    render(<LoadFeedbackPage />)

    const frontInitial = screen.getByTestId('value-front').textContent
    await user.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('value-front').textContent).not.toBe(frontInitial)

    await user.click(screen.getByTestId('reset-cargo'))
    expect(screen.getByTestId('value-front').textContent).toBe(frontInitial)
  })

  it('blocked movement does not change readings', async () => {
    const user = userEvent.setup()
    render(<LoadFeedbackPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    const readingAfterMove = screen.getByTestId('value-front').textContent

    await user.click(screen.getByTestId('move-positive-x'))

    expect(screen.getByTestId('feedback')).toHaveTextContent(/collides|outside/)
    expect(screen.getByTestId('value-front').textContent).toBe(readingAfterMove)
  })

  it('shows teaching notices', () => {
    render(<LoadFeedbackPage />)

    expect(screen.getByTestId('load-feedback-page')).toHaveTextContent(
      '不是固定图片',
    )
    expect(screen.getByTestId('load-feedback-page')).toHaveTextContent('Day81')
    expect(screen.getByTestId('load-feedback-page')).toHaveTextContent(
      '教学简化',
    )
  })

  it('records operation logs', async () => {
    const user = userEvent.setup()
    render(<LoadFeedbackPage />)

    await user.click(screen.getByTestId('move-positive-z'))
    expect(screen.getByTestId('operation-log')).toHaveTextContent(
      'cargo_position_changed_feedback_updated',
    )

    await user.click(screen.getByTestId('reset-cargo'))
    expect(screen.getByTestId('operation-log')).toHaveTextContent(
      'reset_position_feedback_updated',
    )
  })
})
