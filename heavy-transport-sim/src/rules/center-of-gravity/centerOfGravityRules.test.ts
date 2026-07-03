import { describe, expect, it } from 'vitest'
import {
  calculateCargoCenterOfGravity,
  calculateCenterOfGravityHint,
  calculateCenterOffset,
  calculateVehicleCenterPoint,
  createCenterOfGravityOperationLog,
  formatCenterOffset,
  getDirectionText,
  getOffsetDirection,
  validateCenterOfGravityInput,
} from './centerOfGravityRules'
import type { CenterOfGravityHintInput } from '../../types/center-of-gravity'

const baseInput: CenterOfGravityHintInput = {
  cargoId: 'cargo-001',
  cargoName: '大型变压器',
  cargoMassT: 120,
  cargoSizeM: { length: 8.8, width: 3.4, height: 3.2 },
  cargoPosition: { x: 0, y: 0, z: 0 },
  vehicleDeck: { deckLengthM: 18, deckWidthM: 5.2, deckHeightM: 1.2 },
  vehicleCenter: { x: 0, y: 0, z: 0 },
  unit: 'm',
  source: 'cargo_placement_draft',
}

describe('center of gravity rules', () => {
  it('validates a correct input', () => {
    expect(validateCenterOfGravityInput(baseInput).success).toBe(true)
  })

  it('rejects empty cargoId', () => {
    expect(
      validateCenterOfGravityInput({ ...baseInput, cargoId: '' }).success,
    ).toBe(false)
  })

  it('rejects invalid unit', () => {
    expect(
      validateCenterOfGravityInput({ ...baseInput, unit: 'km' }).success,
    ).toBe(false)
  })

  it('calculates cargo center of gravity from cargo position', () => {
    const result = calculateCargoCenterOfGravity(baseInput)
    expect(result).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('calculates cargo center at non-zero position', () => {
    const input = { ...baseInput, cargoPosition: { x: 2, y: 0, z: 1 } }
    expect(calculateCargoCenterOfGravity(input)).toEqual({ x: 2, y: 0, z: 1 })
  })

  it('calculates vehicle center point from vehicleCenter', () => {
    const result = calculateVehicleCenterPoint(baseInput)
    expect(result).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('calculates vehicle center at non-zero position', () => {
    const input = { ...baseInput, vehicleCenter: { x: -1, y: 0, z: 0.5 } }
    expect(calculateVehicleCenterPoint(input)).toEqual({ x: -1, y: 0, z: 0.5 })
  })

  it('calculates zero offset when cargo is at vehicle center', () => {
    const { offsetXM, offsetZM, absoluteOffsetM } =
      calculateCenterOffset(baseInput)
    expect(offsetXM).toBe(0)
    expect(offsetZM).toBe(0)
    expect(absoluteOffsetM).toBe(0)
  })

  it('calculates positive X offset when cargo is to the right', () => {
    const input = { ...baseInput, cargoPosition: { x: 3, y: 0, z: 0 } }
    const { offsetXM, offsetZM, absoluteOffsetM } = calculateCenterOffset(input)
    expect(offsetXM).toBe(3)
    expect(offsetZM).toBe(0)
    expect(absoluteOffsetM).toBe(3)
  })

  it('calculates negative X offset when cargo is to the left', () => {
    const input = { ...baseInput, cargoPosition: { x: -2, y: 0, z: 0 } }
    expect(calculateCenterOffset(input).offsetXM).toBe(-2)
  })

  it('calculates positive Z offset when cargo is to the rear', () => {
    const input = { ...baseInput, cargoPosition: { x: 0, y: 0, z: 4 } }
    expect(calculateCenterOffset(input).offsetZM).toBe(4)
  })

  it('calculates negative Z offset when cargo is to the front', () => {
    const input = { ...baseInput, cargoPosition: { x: 0, y: 0, z: -3 } }
    expect(calculateCenterOffset(input).offsetZM).toBe(-3)
  })

  it('calculates diagonal offset correctly', () => {
    const input = { ...baseInput, cargoPosition: { x: 3, y: 0, z: 4 } }
    const { offsetXM, offsetZM, absoluteOffsetM } = calculateCenterOffset(input)
    expect(offsetXM).toBe(3)
    expect(offsetZM).toBe(4)
    expect(absoluteOffsetM).toBe(5)
  })

  it('formats offset in meters', () => {
    expect(formatCenterOffset(1.234, 'm')).toBe('1.234 m')
    expect(formatCenterOffset(0, 'm')).toBe('0.000 m')
  })

  it('formats offset in centimeters', () => {
    expect(formatCenterOffset(1.234, 'cm')).toBe('123.4 cm')
    expect(formatCenterOffset(0.05, 'cm')).toBe('5.0 cm')
  })

  it('formats non-finite values as placeholder', () => {
    expect(formatCenterOffset(Number.NaN, 'm')).toBe('-- m')
    expect(formatCenterOffset(Number.POSITIVE_INFINITY, 'cm')).toBe('-- cm')
  })

  it('returns centered when both offsets are within tolerance', () => {
    expect(getOffsetDirection(0.01, 0.02)).toBe('centered')
    expect(getOffsetDirection(0, 0)).toBe('centered')
  })

  it('returns right when X offset exceeds positive tolerance', () => {
    expect(getOffsetDirection(0.5, 0)).toBe('right')
  })

  it('returns left when X offset exceeds negative tolerance', () => {
    expect(getOffsetDirection(-0.5, 0)).toBe('left')
  })

  it('returns rear when Z offset exceeds positive tolerance', () => {
    expect(getOffsetDirection(0, 0.5)).toBe('rear')
  })

  it('returns front when Z offset exceeds negative tolerance', () => {
    expect(getOffsetDirection(0, -0.5)).toBe('front')
  })

  it('returns front_right for combined positive X and negative Z', () => {
    expect(getOffsetDirection(0.5, -0.5)).toBe('front_right')
  })

  it('returns rear_left for combined negative X and positive Z', () => {
    expect(getOffsetDirection(-0.5, 0.5)).toBe('rear_left')
  })

  it('returns unknown for non-finite offsets', () => {
    expect(getOffsetDirection(Number.NaN, 0)).toBe('unknown')
    expect(getOffsetDirection(0, Number.POSITIVE_INFINITY)).toBe('unknown')
  })

  it('returns correct direction text', () => {
    expect(getDirectionText('centered')).toBe('居中')
    expect(getDirectionText('left')).toBe('左偏')
    expect(getDirectionText('right')).toBe('右偏')
    expect(getDirectionText('front')).toBe('前偏')
    expect(getDirectionText('rear')).toBe('后偏')
    expect(getDirectionText('front_left')).toBe('左前偏')
    expect(getDirectionText('rear_right')).toBe('右后偏')
  })

  it('returns centered hint result when cargo is at vehicle center', () => {
    const result = calculateCenterOfGravityHint(baseInput)
    expect(result.status).toBe('centered')
    expect(result.direction).toBe('centered')
    expect(result.offsetXM).toBe(0)
    expect(result.offsetZM).toBe(0)
    expect(result.offsetXText).toContain('0.000 m')
    expect(result.offsetZText).toContain('0.000 m')
    expect(result.unit).toBe('m')
  })

  it('returns valid hint result when cargo is offset', () => {
    const input = { ...baseInput, cargoPosition: { x: 2, y: 0, z: -1 } }
    const result = calculateCenterOfGravityHint(input)
    expect(result.status).toBe('valid')
    expect(result.direction).toBe('front_right')
    expect(result.offsetXM).toBe(2)
    expect(result.offsetZM).toBe(-1)
    expect(result.offsetXText).toContain('2.000 m')
    expect(result.offsetZText).toContain('-1.000 m')
    expect(result.directionText).toBe('右前偏')
  })

  it('updates offset when cargo position changes', () => {
    const result1 = calculateCenterOfGravityHint(baseInput)
    expect(result1.offsetXM).toBe(0)

    const movedInput = { ...baseInput, cargoPosition: { x: 5, y: 0, z: 3 } }
    const result2 = calculateCenterOfGravityHint(movedInput)
    expect(result2.offsetXM).toBe(5)
    expect(result2.offsetZM).toBe(3)
    expect(result2.direction).toBe('rear_right')
  })

  it('uses cm unit when specified', () => {
    const input = {
      ...baseInput,
      unit: 'cm' as const,
      cargoPosition: { x: 1.5, y: 0, z: 0 },
    }
    const result = calculateCenterOfGravityHint(input)
    expect(result.offsetXText).toContain('150.0 cm')
    expect(result.unit).toBe('cm')
  })

  it('returns blocked when cargoId is empty', () => {
    const input = { ...baseInput, cargoId: '' }
    const result = calculateCenterOfGravityHint(input)
    expect(result.status).toBe('missing_parameter')
  })

  it('returns blocked when cargo position has NaN', () => {
    const input = { ...baseInput, cargoPosition: { x: Number.NaN, y: 0, z: 0 } }
    const result = calculateCenterOfGravityHint(input)
    expect(['missing_parameter', 'invalid_parameter']).toContain(result.status)
  })

  it('returns blocked when vehicle center has Infinity', () => {
    const input = {
      ...baseInput,
      vehicleCenter: { x: Number.POSITIVE_INFINITY, y: 0, z: 0 },
    }
    const result = calculateCenterOfGravityHint(input)
    expect(['missing_parameter', 'invalid_parameter']).toContain(result.status)
  })

  it('includes teaching note in result', () => {
    const result = calculateCenterOfGravityHint(baseInput)
    expect(result.teachingNote).toContain('教学简化')
  })

  it('creates operation logs', () => {
    const result = calculateCenterOfGravityHint(baseInput)
    const log = createCenterOfGravityOperationLog(
      'calculate_center_offset',
      'draft-001',
      result,
    )
    expect(log.action).toBe('calculate_center_offset')
    expect(log.draftId).toBe('draft-001')
    expect(log.resultStatus).toBe(result.status)
  })

  it('creates view log', () => {
    const result = calculateCenterOfGravityHint(baseInput)
    const log = createCenterOfGravityOperationLog(
      'view_center_of_gravity_hint',
      'draft-001',
      result,
    )
    expect(log.action).toBe('view_center_of_gravity_hint')
    expect(log.message).toContain('viewed')
  })

  it('visual hint arrow points from vehicle center to cargo center', () => {
    const input = {
      ...baseInput,
      cargoPosition: { x: 3, y: 0, z: 2 },
      vehicleCenter: { x: 0, y: 0, z: 0 },
    }
    const result = calculateCenterOfGravityHint(input)
    expect(result.visualHint.arrowFrom).toEqual({ x: 0, y: 0, z: 0 })
    expect(result.visualHint.arrowTo).toEqual({ x: 3, y: 0, z: 2 })
    expect(result.visualHint.label).toContain('右后偏')
  })
})
