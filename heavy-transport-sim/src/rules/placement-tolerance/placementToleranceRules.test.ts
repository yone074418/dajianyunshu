import { describe, expect, it } from 'vitest'
import type { PlacementToleranceInput } from '../../types/placement-tolerance'
import {
  evaluateAbsoluteOffsetTolerance,
  evaluateCorrectPlacementTolerance,
  evaluateLoadImbalanceTolerance,
  evaluateOffsetXTolerance,
  evaluateOffsetZTolerance,
  validatePlacementToleranceInput,
  createPlacementToleranceOperationLog,
  formatToleranceValue,
} from './placementToleranceRules'

function makeInput(
  overrides?: Partial<PlacementToleranceInput>,
): PlacementToleranceInput {
  return {
    cargoPlacementDraftId: 'test-draft-001',
    cargoId: 'cargo-001',
    cargoName: 'Test Cargo',
    cargoPosition: { x: 0, y: 0, z: 0 },
    centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: 0 },
    loadFeedback: { imbalancePercentage: 0 },
    tolerance: {
      maxOffsetXM: 0.3,
      maxOffsetZM: 0.5,
      maxAbsoluteOffsetM: 0.6,
      maxLoadImbalancePercentage: 20,
      boundaryPolicy: 'inclusive',
    },
    source: 'teaching_config',
    ...overrides,
  }
}

describe('validatePlacementToleranceInput', () => {
  it('accepts valid input', () => {
    const result = validatePlacementToleranceInput(makeInput())
    expect(result.success).toBe(true)
  })

  it('rejects input with empty cargoId', () => {
    const result = validatePlacementToleranceInput(makeInput({ cargoId: '' }))
    expect(result.success).toBe(false)
  })

  it('rejects input with NaN cargoPosition', () => {
    const result = validatePlacementToleranceInput(
      makeInput({ cargoPosition: { x: NaN, y: 0, z: 0 } }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects input with Infinity offset', () => {
    const result = validatePlacementToleranceInput(
      makeInput({
        centerOffset: { offsetXM: Infinity, offsetZM: 0, absoluteOffsetM: 0 },
      }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects negative absoluteOffsetM', () => {
    const result = validatePlacementToleranceInput(
      makeInput({
        centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: -1 },
      }),
    )
    expect(result.success).toBe(false)
  })
})

describe('evaluateOffsetXTolerance', () => {
  it('passes when offset is less than tolerance (inclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.2, offsetZM: 0, absoluteOffsetM: 0.2 },
    })
    const check = evaluateOffsetXTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass')
    expect(check.boundaryCase).toBe('inside_tolerance')
  })

  it('passes with warning when offset equals tolerance (inclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.3, offsetZM: 0, absoluteOffsetM: 0.3 },
    })
    const check = evaluateOffsetXTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass_with_warning')
    expect(check.boundaryCase).toBe('on_boundary')
  })

  it('fails when offset exceeds tolerance', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.31, offsetZM: 0, absoluteOffsetM: 0.31 },
    })
    const check = evaluateOffsetXTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
    expect(check.boundaryCase).toBe('outside_tolerance')
  })

  it('fails when offset equals tolerance (exclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.3, offsetZM: 0, absoluteOffsetM: 0.3 },
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        boundaryPolicy: 'exclusive',
      },
    })
    const check = evaluateOffsetXTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
    expect(check.boundaryCase).toBe('on_boundary')
  })

  it('uses absolute value of offset', () => {
    const input = makeInput({
      centerOffset: { offsetXM: -0.2, offsetZM: 0, absoluteOffsetM: 0.2 },
    })
    const check = evaluateOffsetXTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.actualValue).toBe(0.2)
  })
})

describe('evaluateOffsetZTolerance', () => {
  it('passes when offset is less than tolerance', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0, offsetZM: 0.3, absoluteOffsetM: 0.3 },
    })
    const check = evaluateOffsetZTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass')
  })

  it('passes with warning when offset equals tolerance (inclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0, offsetZM: 0.5, absoluteOffsetM: 0.5 },
    })
    const check = evaluateOffsetZTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass_with_warning')
    expect(check.boundaryCase).toBe('on_boundary')
  })

  it('fails when offset exceeds tolerance', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0, offsetZM: 0.51, absoluteOffsetM: 0.51 },
    })
    const check = evaluateOffsetZTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
  })

  it('fails when offset equals tolerance (exclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0, offsetZM: 0.5, absoluteOffsetM: 0.5 },
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        boundaryPolicy: 'exclusive',
      },
    })
    const check = evaluateOffsetZTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
  })
})

describe('evaluateAbsoluteOffsetTolerance', () => {
  it('passes when absolute offset is less than tolerance', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.2, offsetZM: 0.3, absoluteOffsetM: 0.36 },
    })
    const check = evaluateAbsoluteOffsetTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass')
  })

  it('passes with warning when absolute offset equals tolerance (inclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.3, offsetZM: 0.5, absoluteOffsetM: 0.6 },
    })
    const check = evaluateAbsoluteOffsetTolerance(input)
    expect(check.passed).toBe(true)
    expect(check.status).toBe('pass_with_warning')
    expect(check.boundaryCase).toBe('on_boundary')
  })

  it('fails when absolute offset exceeds tolerance', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.3, offsetZM: 0.5, absoluteOffsetM: 0.61 },
    })
    const check = evaluateAbsoluteOffsetTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
  })

  it('fails when absolute offset equals tolerance (exclusive)', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0.3, offsetZM: 0.5, absoluteOffsetM: 0.6 },
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        boundaryPolicy: 'exclusive',
      },
    })
    const check = evaluateAbsoluteOffsetTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('fail')
  })

  it('returns blocked for negative absoluteOffsetM', () => {
    const input = makeInput({
      centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: -1 },
    })
    const check = evaluateAbsoluteOffsetTolerance(input)
    expect(check.passed).toBe(false)
    expect(check.status).toBe('blocked')
  })
})

describe('evaluateLoadImbalanceTolerance', () => {
  it('passes when imbalance is less than tolerance', () => {
    const input = makeInput({
      loadFeedback: { imbalancePercentage: 10 },
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).not.toBeNull()
    expect(check!.passed).toBe(true)
    expect(check!.status).toBe('pass')
  })

  it('passes with warning when imbalance equals tolerance (inclusive)', () => {
    const input = makeInput({
      loadFeedback: { imbalancePercentage: 20 },
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).not.toBeNull()
    expect(check!.passed).toBe(true)
    expect(check!.status).toBe('pass_with_warning')
    expect(check!.boundaryCase).toBe('on_boundary')
  })

  it('fails when imbalance exceeds tolerance', () => {
    const input = makeInput({
      loadFeedback: { imbalancePercentage: 21 },
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).not.toBeNull()
    expect(check!.passed).toBe(false)
    expect(check!.status).toBe('fail')
  })

  it('fails when imbalance equals tolerance (exclusive)', () => {
    const input = makeInput({
      loadFeedback: { imbalancePercentage: 20 },
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        maxLoadImbalancePercentage: 20,
        boundaryPolicy: 'exclusive',
      },
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).not.toBeNull()
    expect(check!.passed).toBe(false)
    expect(check!.status).toBe('fail')
  })

  it('returns null when maxLoadImbalancePercentage is not configured', () => {
    const input = makeInput({
      tolerance: {
        maxOffsetXM: 0.3,
        maxOffsetZM: 0.5,
        maxAbsoluteOffsetM: 0.6,
        boundaryPolicy: 'inclusive',
      },
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).toBeNull()
  })

  it('returns blocked when loadFeedback is missing but tolerance is set', () => {
    const input = makeInput({
      loadFeedback: undefined,
    })
    const check = evaluateLoadImbalanceTolerance(input)
    expect(check).not.toBeNull()
    expect(check!.passed).toBe(false)
    expect(check!.status).toBe('blocked')
    expect(check!.boundaryCase).toBe('missing_parameter')
  })
})

describe('evaluateCorrectPlacementTolerance', () => {
  it('returns pass when all checks pass', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput())
    expect(result.status).toBe('pass')
    expect(result.passed).toBe(true)
    expect(result.canContinue).toBe(true)
    expect(result.mustAdjustPlacement).toBe(false)
  })

  it('returns pass_with_warning when any check is on boundary (inclusive)', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.3, offsetZM: 0, absoluteOffsetM: 0.3 },
      }),
    )
    expect(result.status).toBe('pass_with_warning')
    expect(result.passed).toBe(true)
    expect(result.canContinue).toBe(true)
    expect(result.mustAdjustPlacement).toBe(false)
    expect(result.boundaryCase).toBe('on_boundary')
  })

  it('returns fail when any check exceeds tolerance', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.35, offsetZM: 0, absoluteOffsetM: 0.35 },
      }),
    )
    expect(result.status).toBe('fail')
    expect(result.passed).toBe(false)
    expect(result.canContinue).toBe(false)
    expect(result.mustAdjustPlacement).toBe(true)
  })

  it('cannot continue when exceeded any tolerance', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0, offsetZM: 0.6, absoluteOffsetM: 0.6 },
      }),
    )
    expect(result.canContinue).toBe(false)
    expect(result.mustAdjustPlacement).toBe(true)
  })

  it('cannot continue when load imbalance exceeds tolerance', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        loadFeedback: { imbalancePercentage: 25 },
      }),
    )
    expect(result.canContinue).toBe(false)
    expect(result.mustAdjustPlacement).toBe(true)
  })

  it('returns blocked when cargoId is missing', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput({ cargoId: '' }))
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('returns blocked when cargoPosition has NaN', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({ cargoPosition: { x: NaN, y: 0, z: 0 } }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('returns blocked when offsetXM is Infinity', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: Infinity, offsetZM: 0, absoluteOffsetM: 0 },
      }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('returns blocked when absoluteOffsetM is negative', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: -1 },
      }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('fails when boundary policy is exclusive and offset equals tolerance', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.3, offsetZM: 0, absoluteOffsetM: 0.3 },
        tolerance: {
          maxOffsetXM: 0.3,
          maxOffsetZM: 0.5,
          maxAbsoluteOffsetM: 0.6,
          boundaryPolicy: 'exclusive',
        },
      }),
    )
    expect(result.status).toBe('fail')
    expect(result.canContinue).toBe(false)
    expect(result.mustAdjustPlacement).toBe(true)
  })

  it('contains checks array with all expected check IDs', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput())
    const checkIds = result.checks.map((c) => c.checkId)
    expect(checkIds).toContain('parameter_completeness')
    expect(checkIds).toContain('offset_x_tolerance')
    expect(checkIds).toContain('offset_z_tolerance')
    expect(checkIds).toContain('absolute_offset_tolerance')
    expect(checkIds).toContain('load_imbalance_tolerance')
  })

  it('does not contain load_imbalance check when not configured', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        tolerance: {
          maxOffsetXM: 0.3,
          maxOffsetZM: 0.5,
          maxAbsoluteOffsetM: 0.6,
          boundaryPolicy: 'inclusive',
        },
      }),
    )
    const checkIds = result.checks.map((c) => c.checkId)
    expect(checkIds).not.toContain('load_imbalance_tolerance')
  })

  it('summary reflects pass state', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput())
    expect(result.summary).toContain('可以继续')
  })

  it('summary reflects fail state', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.5, offsetZM: 0, absoluteOffsetM: 0.5 },
      }),
    )
    expect(result.summary).toContain('超出容差')
  })

  it('summary reflects blocked state', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput({ cargoId: '' }))
    expect(result.summary).toContain('参数不足')
  })
})

describe('formatToleranceValue', () => {
  it('formats meters', () => {
    expect(formatToleranceValue(0.3, 'm')).toBe('0.300 m')
  })

  it('formats percentage', () => {
    expect(formatToleranceValue(20, '%')).toBe('20.0%')
  })

  it('handles non-finite', () => {
    expect(formatToleranceValue(NaN, 'm')).toBe('-- m')
    expect(formatToleranceValue(Infinity, '%')).toBe('-- %')
  })
})

describe('createPlacementToleranceOperationLog', () => {
  it('creates pass log', () => {
    const result = evaluateCorrectPlacementTolerance(makeInput())
    const log = createPlacementToleranceOperationLog(
      'placement_tolerance_pass',
      'draft-001',
      result,
    )
    expect(log.action).toBe('placement_tolerance_pass')
    expect(log.draftId).toBe('draft-001')
    expect(log.resultStatus).toBe('pass')
    expect(log.id).toContain('draft-001')
  })

  it('creates fail log with reasons', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.5, offsetZM: 0, absoluteOffsetM: 0.5 },
      }),
    )
    const log = createPlacementToleranceOperationLog(
      'placement_tolerance_fail',
      'draft-002',
      result,
    )
    expect(log.action).toBe('placement_tolerance_fail')
    expect(log.resultStatus).toBe('fail')
  })

  it('creates continue_blocked log', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0.5, offsetZM: 0, absoluteOffsetM: 0.5 },
      }),
    )
    const log = createPlacementToleranceOperationLog(
      'continue_blocked',
      'draft-003',
      result,
    )
    expect(log.action).toBe('continue_blocked')
    expect(log.message).toContain('继续被阻止')
  })
})

describe('NaN / Infinity safety', () => {
  it('NaN offsetXM is blocked', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: NaN, offsetZM: 0, absoluteOffsetM: 0 },
      }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('Infinity offsetZM is blocked', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: { offsetXM: 0, offsetZM: Infinity, absoluteOffsetM: 0 },
      }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })

  it('-Infinity absoluteOffsetM is blocked', () => {
    const result = evaluateCorrectPlacementTolerance(
      makeInput({
        centerOffset: {
          offsetXM: 0,
          offsetZM: 0,
          absoluteOffsetM: -Infinity,
        },
      }),
    )
    expect(result.status).toBe('blocked')
    expect(result.canContinue).toBe(false)
  })
})
