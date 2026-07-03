import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CargoPlacementPage from './CargoPlacementPage'

describe('CargoPlacementPage', () => {
  it('shows the Day78 cargo placement scene, vehicle deck and allowed area', () => {
    render(<CargoPlacementPage />)

    expect(screen.getByTestId('cargo-placement-page')).toBeInTheDocument()
    expect(screen.getByTestId('cargo-placement-canvas')).toBeInTheDocument()
    expect(
      screen.getByTestId('cargo-placement-allowed-area'),
    ).toBeInTheDocument()
    expect(
      screen.getByTestId('cargo-placement-vehicle-deck'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('cargo-placement-cargo')).toBeInTheDocument()
  })

  it('moves cargo with control buttons and records the new position', async () => {
    const user = userEvent.setup()
    render(<CargoPlacementPage />)

    await user.click(screen.getByTestId('move-positive-x'))

    expect(screen.getByTestId('cargo-position-readout')).toHaveTextContent(
      'x: 1.00',
    )
    expect(screen.getByTestId('cargo-placement-feedback')).toHaveTextContent(
      'Movement accepted',
    )
    expect(
      screen.getByTestId('cargo-placement-operation-log'),
    ).toHaveTextContent('move_cargo')
  })

  it('blocks out-of-bounds movement and keeps the previous legal position', async () => {
    const user = userEvent.setup()
    render(<CargoPlacementPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    await user.click(screen.getByTestId('move-outside-allowed-area'))

    expect(screen.getByTestId('cargo-position-readout')).toHaveTextContent(
      'x: 1.00',
    )
    expect(screen.getByTestId('cargo-placement-feedback')).toHaveTextContent(
      'outside allowed area',
    )
    expect(
      screen.getByTestId('cargo-placement-operation-log'),
    ).toHaveTextContent('move_blocked_out_of_bounds')
  })

  it('blocks collision movement through the vehicle boundary', async () => {
    const user = userEvent.setup()
    render(<CargoPlacementPage />)

    await user.click(screen.getByTestId('move-negative-z'))

    expect(screen.getByTestId('cargo-position-readout')).toHaveTextContent(
      'z: 0.00',
    )
    expect(screen.getByTestId('cargo-placement-feedback')).toHaveTextContent(
      'collides with vehicle',
    )
    expect(
      screen.getByTestId('cargo-placement-operation-log'),
    ).toHaveTextContent('move_blocked_collision')
  })

  it('resets the cargo position and states Day79-Day81 are not implemented', async () => {
    const user = userEvent.setup()
    render(<CargoPlacementPage />)

    await user.click(screen.getByTestId('move-positive-x'))
    await user.click(screen.getByTestId('reset-cargo-placement'))

    expect(screen.getByTestId('cargo-position-readout')).toHaveTextContent(
      'x: 0.00',
    )
    expect(
      screen.getByText(/Day79 center-of-gravity hints are not implemented/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Day80 load feedback is not implemented/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Day81 final correctness judgement is not implemented/),
    ).toBeInTheDocument()
  })
})
