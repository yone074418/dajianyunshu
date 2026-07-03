import { describe, expect, it } from 'vitest'
import {
  calculateCargoFootprint,
  createCargoPlacementDraft,
  createCargoPlacementOperationLog,
  detectCargoVehicleCollision,
  isCargoWithinAllowedArea,
  moveCargoWithinPlacementArea,
  resetCargoPlacement,
  validateCargoPlacementInput,
} from './cargoPlacementRules'
import { defaultCargoPlacementInput } from '../../data/cargo-placement/defaultCargoPlacementInput'

describe('cargo placement rules', () => {
  it('validates the Day78 input structure', () => {
    expect(
      validateCargoPlacementInput(defaultCargoPlacementInput).success,
    ).toBe(true)
  })

  it('calculates footprint from the full cargo size instead of center point only', () => {
    expect(
      calculateCargoFootprint(defaultCargoPlacementInput, { x: 0, y: 0, z: 0 }),
    ).toEqual({
      minX: -4.4,
      maxX: 4.4,
      minZ: -1.7,
      maxZ: 1.7,
    })
  })

  it('accepts movement when the whole footprint stays in the allowed area', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const result = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      { x: 1, y: 0, z: 0 },
    )

    expect(result.accepted).toBe(true)
    expect(result.draft.position).toEqual({ x: 1, y: 0, z: 0 })
    expect(result.draft.status).toBe('valid')
  })

  it('blocks movement when any cargo edge exceeds the allowed area', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const result = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      { x: 8, y: 0, z: 0 },
    )

    expect(result.accepted).toBe(false)
    expect(result.draft.position).toEqual(draft.position)
    expect(result.draft.status).toBe('out_of_bounds')
    expect(result.draft.lastError?.code).toBe('outside_allowed_area')
  })

  it('blocks movement when center point is legal but cargo edge exceeds the allowed area', () => {
    expect(
      isCargoWithinAllowedArea(defaultCargoPlacementInput, {
        x: 5.7,
        y: 0,
        z: 0,
      }).accepted,
    ).toBe(false)
  })

  it('treats exact allowed-area boundary contact as valid', () => {
    expect(
      isCargoWithinAllowedArea(defaultCargoPlacementInput, {
        x: 5.6,
        y: 0,
        z: 0,
      }).accepted,
    ).toBe(true)
  })

  it('blocks cargo from passing through vehicle collision boxes', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const result = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      { x: 0, y: 0, z: -1 },
    )

    expect(
      detectCargoVehicleCollision(
        defaultCargoPlacementInput,
        result.attemptedPosition,
      ).collides,
    ).toBe(true)
    expect(result.accepted).toBe(false)
    expect(result.draft.position).toEqual(draft.position)
    expect(result.draft.status).toBe('collision_blocked')
    expect(result.draft.lastError?.code).toBe('collision_with_vehicle')
  })

  it('allows movement when cargo does not collide with any vehicle box', () => {
    const noCollisionPosition = { x: 0, y: 0, z: 1 }
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const result = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      noCollisionPosition,
    )

    expect(
      detectCargoVehicleCollision(
        defaultCargoPlacementInput,
        noCollisionPosition,
      ).collides,
    ).toBe(false)
    expect(result.accepted).toBe(true)
  })

  it('blocks movement and returns blocked status when cargo data is missing', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const invalidInput = { ...defaultCargoPlacementInput, cargoId: '' }
    const result = moveCargoWithinPlacementArea(draft, invalidInput, {
      x: 1,
      y: 0,
      z: 0,
    })

    expect(result.accepted).toBe(false)
    expect(result.draft.status).toBe('blocked')
    expect(result.draft.lastError?.code).toBe('movement_not_allowed')
  })

  it('blocks movement and returns blocked status when vehicle deck data is missing', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const invalidInput = {
      ...defaultCargoPlacementInput,
      vehicleDeck: { deckLengthM: -1, deckWidthM: 5.2 },
    }
    const result = moveCargoWithinPlacementArea(draft, invalidInput, {
      x: 1,
      y: 0,
      z: 0,
    })

    expect(result.accepted).toBe(false)
    expect(result.draft.status).toBe('blocked')
  })

  it('blocks movement and returns blocked status when allowed area is missing', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const invalidInput = {
      ...defaultCargoPlacementInput,
      allowedArea: { minX: 5, maxX: 3, minZ: -4, maxZ: 4 },
    }
    const result = moveCargoWithinPlacementArea(draft, invalidInput, {
      x: 1,
      y: 0,
      z: 0,
    })

    expect(result.accepted).toBe(false)
    expect(result.draft.status).toBe('blocked')
  })

  it('rejects NaN and Infinity positions', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const nanResult = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      { x: Number.NaN, y: 0, z: 0 },
    )
    const infinityResult = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      { x: Number.POSITIVE_INFINITY, y: 0, z: 0 },
    )

    expect(nanResult.accepted).toBe(false)
    expect(infinityResult.accepted).toBe(false)
    expect(nanResult.draft.position).toEqual(draft.position)
    expect(infinityResult.draft.position).toEqual(draft.position)
  })

  it('resets cargo to the initial position', () => {
    const draft = moveCargoWithinPlacementArea(
      createCargoPlacementDraft(defaultCargoPlacementInput),
      defaultCargoPlacementInput,
      { x: 1, y: 0, z: 0 },
    ).draft

    const reset = resetCargoPlacement(draft, defaultCargoPlacementInput)

    expect(reset.position).toEqual(defaultCargoPlacementInput.initialPosition)
    expect(reset.status).toBe('idle')
  })

  it('creates operation logs for legal, out-of-bounds, collision and reset actions', () => {
    const draft = createCargoPlacementDraft(defaultCargoPlacementInput)
    const move = moveCargoWithinPlacementArea(
      draft,
      defaultCargoPlacementInput,
      {
        x: 1,
        y: 0,
        z: 0,
      },
    )
    const outOfBounds = moveCargoWithinPlacementArea(
      move.draft,
      defaultCargoPlacementInput,
      { x: 8, y: 0, z: 0 },
    )
    const collision = moveCargoWithinPlacementArea(
      move.draft,
      defaultCargoPlacementInput,
      { x: 0, y: 0, z: -1 },
    )
    const reset = resetCargoPlacement(move.draft, defaultCargoPlacementInput)

    expect(createCargoPlacementOperationLog('move_cargo', move).action).toBe(
      'move_cargo',
    )
    expect(
      createCargoPlacementOperationLog(
        'move_blocked_out_of_bounds',
        outOfBounds,
      ).action,
    ).toBe('move_blocked_out_of_bounds')
    expect(
      createCargoPlacementOperationLog('move_blocked_collision', collision)
        .action,
    ).toBe('move_blocked_collision')
    expect(
      createCargoPlacementOperationLog('reset_cargo_position', {
        accepted: true,
        draft: reset,
        previousPosition: move.draft.position,
        attemptedPosition: reset.position,
        reason: 'Reset to initial position',
        feedbackType: 'success',
      }).action,
    ).toBe('reset_cargo_position')
  })
})
