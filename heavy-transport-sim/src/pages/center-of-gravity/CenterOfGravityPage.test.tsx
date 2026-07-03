import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CenterOfGravityPage from './CenterOfGravityPage'

describe('CenterOfGravityPage', () => {
  it('shows the page with offset readout, direction, and markers', () => {
    render(<CenterOfGravityPage />)

    expect(screen.getByTestId('center-of-gravity-page')).toBeInTheDocument()
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('0.000 m')
    expect(screen.getByTestId('offset-z-value')).toHaveTextContent('0.000 m')
    expect(screen.getByTestId('offset-absolute-value')).toHaveTextContent(
      '0.000 m',
    )
    expect(screen.getByTestId('offset-direction')).toHaveTextContent('居中')
    expect(screen.getByTestId('cargo-center-marker')).toBeInTheDocument()
    expect(screen.getByTestId('vehicle-center-marker')).toBeInTheDocument()
    expect(screen.getByTestId('offset-arrow')).toBeInTheDocument()
  })

  it('updates offset when cargo moves via X+ button', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-x'))

    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')
    expect(screen.getByTestId('offset-direction')).toHaveTextContent('右偏')
    expect(screen.getByTestId('cargo-position-readout')).toHaveTextContent(
      'x=1.00',
    )
  })

  it('updates offset when cargo moves via Z+ button', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-z'))

    expect(screen.getByTestId('offset-z-value')).toHaveTextContent('1.000 m')
    expect(screen.getByTestId('offset-direction')).toHaveTextContent('后偏')
  })

  it('resets offset to zero after reset', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')

    await user.click(screen.getByTestId('reset-cargo'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('0.000 m')
    expect(screen.getByTestId('offset-direction')).toHaveTextContent('居中')
  })

  it('toggles unit between m and cm', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')

    await user.click(screen.getByTestId('toggle-unit'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('100.0 cm')

    await user.click(screen.getByTestId('toggle-unit'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')
  })

  it('blocks out-of-bounds movement and keeps offset unchanged', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')

    await user.click(screen.getByTestId('move-positive-x'))

    expect(screen.getByTestId('feedback')).toHaveTextContent(
      'collides with vehicle',
    )
    expect(screen.getByTestId('offset-x-value')).toHaveTextContent('1.000 m')
  })

  it('shows teaching scope notices', () => {
    render(<CenterOfGravityPage />)

    expect(screen.getByText(/Day80 液压表或载荷反馈未实现/)).toBeInTheDocument()
    expect(
      screen.getByText(/Day81 正确放置判定与容差未实现/),
    ).toBeInTheDocument()
  })

  it('shows coordinate system explanation', () => {
    render(<CenterOfGravityPage />)

    expect(screen.getByText(/X 为横向/)).toBeInTheDocument()
    expect(screen.getByText(/Z 为纵向/)).toBeInTheDocument()
  })

  it('records operation logs on move and reset', async () => {
    const user = userEvent.setup()
    render(<CenterOfGravityPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    expect(screen.getByTestId('operation-log')).toHaveTextContent(
      'cargo_position_changed_offset_updated',
    )

    await user.click(screen.getByTestId('reset-cargo'))
    expect(screen.getByTestId('operation-log')).toHaveTextContent(
      'reset_position_offset_updated',
    )
  })
})
