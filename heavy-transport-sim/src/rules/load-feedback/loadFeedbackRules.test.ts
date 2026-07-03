import { describe, expect, it } from 'vitest'
import {
  calculateTeachingLoadDistribution,
  createLoadFeedbackOperationLog,
  formatLoadFeedbackValue,
  validateLoadFeedbackInput,
} from './loadFeedbackRules'
import type { LoadFeedbackInput } from '../../types/load-feedback'

const baseInput: LoadFeedbackInput = {
  cargoId: 'cargo-001',
  cargoName: '大型变压器',
  cargoMassT: 168,
  cargoPosition: { x: 0, y: 0, z: 0 },
  cargoSizeM: { length: 8.8, width: 3.4, height: 4.2 },
  vehicleCenter: { x: 0, y: 0, z: 0 },
  vehicleDeck: { deckLengthM: 18, deckWidthM: 5.2, deckHeightM: 1.2 },
  centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: 0 },
  hydraulicRegions: [
    {
      id: 'front',
      name: '前部液压区',
      positionFactor: 'front',
      baseShare: 0.333,
    },
    {
      id: 'middle',
      name: '中部液压区',
      positionFactor: 'middle',
      baseShare: 0.334,
    },
    {
      id: 'rear',
      name: '后部液压区',
      positionFactor: 'rear',
      baseShare: 0.333,
    },
  ],
  feedbackMode: 'teaching_hydraulic_gauge',
  source: 'cargo_placement_draft',
}

describe('load feedback rules', () => {
  it('validates a correct input', () => {
    expect(validateLoadFeedbackInput(baseInput).success).toBe(true)
  })

  it('rejects empty cargoId', () => {
    expect(
      validateLoadFeedbackInput({ ...baseInput, cargoId: '' }).success,
    ).toBe(false)
  })

  it('rejects negative cargoMassT', () => {
    expect(
      validateLoadFeedbackInput({ ...baseInput, cargoMassT: -1 }).success,
    ).toBe(false)
  })

  it('rejects fewer than 3 regions', () => {
    expect(
      validateLoadFeedbackInput({
        ...baseInput,
        hydraulicRegions: [
          {
            id: 'front',
            name: '前部',
            positionFactor: 'front',
            baseShare: 0.5,
          },
          { id: 'rear', name: '后部', positionFactor: 'rear', baseShare: 0.5 },
        ],
      }).success,
    ).toBe(false)
  })

  it('generates three region readings', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    expect(result.readings).toHaveLength(3)
    expect(result.readings.map((r) => r.regionId)).toEqual([
      'front',
      'middle',
      'rear',
    ])
  })

  it('each reading has a unit', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    for (const reading of result.readings) {
      expect(reading.unit).toBe('t')
      expect(reading.displayValue).toContain('t')
    }
  })

  it('cargo at center produces relatively balanced readings', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    const loads = result.readings.map((r) => r.loadT)
    const max = Math.max(...loads)
    const min = Math.min(...loads)
    expect(max - min).toBeLessThan(10)
    expect(result.imbalancePercentage).toBeLessThan(15)
  })

  it('total loadT equals cargoMassT', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    expect(Math.abs(result.totalLoadT - baseInput.cargoMassT)).toBeLessThan(0.1)
  })

  it('total loadKN equals totalLoadT * 9.8', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    expect(Math.abs(result.totalLoadKN - result.totalLoadT * 9.8)).toBeLessThan(
      0.1,
    )
  })

  it('no reading is negative', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    for (const reading of result.readings) {
      expect(reading.loadT).toBeGreaterThanOrEqual(0)
      expect(reading.loadKN).toBeGreaterThanOrEqual(0)
    }
  })

  it('front region load increases when cargo moves forward (negative Z)', () => {
    const centered = calculateTeachingLoadDistribution(baseInput)
    const moved = calculateTeachingLoadDistribution({
      ...baseInput,
      centerOffset: { offsetXM: 0, offsetZM: -3, absoluteOffsetM: 3 },
    })
    const frontCentered = centered.readings.find((r) => r.regionId === 'front')!
    const frontMoved = moved.readings.find((r) => r.regionId === 'front')!
    expect(frontMoved.loadT).toBeGreaterThan(frontCentered.loadT)
  })

  it('rear region load increases when cargo moves rearward (positive Z)', () => {
    const centered = calculateTeachingLoadDistribution(baseInput)
    const moved = calculateTeachingLoadDistribution({
      ...baseInput,
      centerOffset: { offsetXM: 0, offsetZM: 3, absoluteOffsetM: 3 },
    })
    const rearCentered = centered.readings.find((r) => r.regionId === 'rear')!
    const rearMoved = moved.readings.find((r) => r.regionId === 'rear')!
    expect(rearMoved.loadT).toBeGreaterThan(rearCentered.loadT)
  })

  it('different positions produce different readings', () => {
    const centered = calculateTeachingLoadDistribution(baseInput)
    const moved = calculateTeachingLoadDistribution({
      ...baseInput,
      centerOffset: { offsetXM: 2, offsetZM: -2, absoluteOffsetM: 2.83 },
    })
    const loadsCentered = centered.readings.map((r) => r.loadT)
    const loadsMoved = moved.readings.map((r) => r.loadT)
    expect(loadsCentered).not.toEqual(loadsMoved)
  })

  it('returns blocked when cargoId is empty', () => {
    const result = calculateTeachingLoadDistribution({
      ...baseInput,
      cargoId: '',
    })
    expect(result.status).toBe('missing_parameter')
  })

  it('returns blocked when cargoMassT is negative', () => {
    const result = calculateTeachingLoadDistribution({
      ...baseInput,
      cargoMassT: -1,
    })
    expect(result.status).toBe('missing_parameter')
  })

  it('returns blocked when fewer than 3 regions', () => {
    const result = calculateTeachingLoadDistribution({
      ...baseInput,
      hydraulicRegions: [
        { id: 'a', name: 'A', positionFactor: 'front', baseShare: 0.5 },
        { id: 'b', name: 'B', positionFactor: 'rear', baseShare: 0.5 },
      ],
    })
    expect(result.status).toBe('missing_parameter')
  })

  it('formatLoadFeedbackValue includes unit', () => {
    expect(formatLoadFeedbackValue(56, 't')).toBe('56 t')
    expect(formatLoadFeedbackValue(548.8, 'kN')).toBe('548.8 kN')
    expect(formatLoadFeedbackValue(33.33, '%')).toBe('33.33 %')
  })

  it('formatLoadFeedbackValue handles non-finite', () => {
    expect(formatLoadFeedbackValue(Number.NaN, 't')).toBe('-- t')
    expect(formatLoadFeedbackValue(Number.POSITIVE_INFINITY, 'kN')).toBe(
      '-- kN',
    )
  })

  it('creates operation logs', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    const log = createLoadFeedbackOperationLog(
      'calculate_load_feedback',
      'draft-001',
      result,
    )
    expect(log.action).toBe('calculate_load_feedback')
    expect(log.draftId).toBe('draft-001')
    expect(log.resultStatus).toBe(result.status)
  })

  it('reading displayValue changes with position', () => {
    const centered = calculateTeachingLoadDistribution(baseInput)
    const moved = calculateTeachingLoadDistribution({
      ...baseInput,
      centerOffset: { offsetXM: 0, offsetZM: -5, absoluteOffsetM: 5 },
    })
    const frontCentered = centered.readings.find((r) => r.regionId === 'front')!
    const frontMoved = moved.readings.find((r) => r.regionId === 'front')!
    expect(frontCentered.displayValue).not.toBe(frontMoved.displayValue)
  })

  it('includes teaching note', () => {
    const result = calculateTeachingLoadDistribution(baseInput)
    expect(result.teachingNote).toContain('教学简化')
  })

  it('same input produces stable results', () => {
    const r1 = calculateTeachingLoadDistribution(baseInput)
    const r2 = calculateTeachingLoadDistribution(baseInput)
    expect(r1.readings.map((r) => r.loadT)).toEqual(
      r2.readings.map((r) => r.loadT),
    )
  })
})
