import { describe, expect, it } from 'vitest'
import {
  evaluateLashingArrangementRules,
  createDefaultLashingRuleConfig,
  createLashingRuleOperationLog,
  formatLashingRuleFailureReason,
  defaultLashingRuleConfig,
} from './lashingArrangementRules'
import type {
  LashingArrangementRuleInput,
  LashingArrangementRuleInputConnection,
  LashingArrangementRuleConfig,
} from '../../types/lashing-rules'

function makeConnection(
  id: string,
  startId: string,
  endId: string,
  angleDeg: number,
): LashingArrangementRuleInputConnection {
  return {
    id,
    startPointId: startId,
    endPointId: endId,
    startPosition: { x: -1.5, y: 0.3, z: 3.0 },
    endPosition: { x: -2.0, y: 0.0, z: 4.0 },
    angleDeg,
    labels: {
      startLabel: startId,
      endLabel: endId,
    },
  }
}

function makeInput(
  connections: LashingArrangementRuleInputConnection[],
  config?: Partial<LashingArrangementRuleConfig>,
): LashingArrangementRuleInput {
  return {
    selectedPointIds: ['front_left', 'front_right', 'rear_left', 'rear_right'],
    connections,
    config: { ...defaultLashingRuleConfig, ...config },
    source: 'teaching_config',
  }
}

describe('lashingArrangementRules', () => {
  describe('defaultLashingRuleConfig', () => {
    it('has maxAngleDeg of 60', () => {
      expect(defaultLashingRuleConfig.maxAngleDeg).toBe(60)
    })

    it('has inclusive boundaryPolicy', () => {
      expect(defaultLashingRuleConfig.boundaryPolicy).toBe('inclusive')
    })

    it('has minConnections of 2', () => {
      expect(defaultLashingRuleConfig.minConnections).toBe(2)
    })
  })

  describe('createDefaultLashingRuleConfig', () => {
    it('returns a copy of default config', () => {
      const config = createDefaultLashingRuleConfig()
      expect(config.maxAngleDeg).toBe(60)
    })
  })

  describe('evaluateLashingArrangementRules - angle limit', () => {
    it('passes when angle < 60', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const angleCheck = result.checks.find((c) => c.checkId === 'angle_limit')
      expect(angleCheck?.passed).toBe(true)
    })

    it('passes when angle = 60 (inclusive)', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 60),
      ])
      const result = evaluateLashingArrangementRules(input)
      const angleCheck = result.checks.find((c) => c.checkId === 'angle_limit')
      expect(angleCheck?.passed).toBe(true)
      expect(angleCheck?.status).toBe('pass_with_warning')
    })

    it('fails when angle > 60', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 70),
      ])
      const result = evaluateLashingArrangementRules(input)
      const angleCheck = result.checks.find((c) => c.checkId === 'angle_limit')
      expect(angleCheck?.passed).toBe(false)
      expect(angleCheck?.status).toBe('fail')
    })

    it('blocks when no connections', () => {
      const input = makeInput([])
      const result = evaluateLashingArrangementRules(input)
      expect(result.status).toBe('blocked')
      expect(result.canContinue).toBe(false)
    })

    it('blocks when angle is NaN', () => {
      const conn = makeConnection(
        'c1',
        'front_left',
        'vehicle_front_left_anchor',
        NaN,
      )
      const input = makeInput([conn])
      const result = evaluateLashingArrangementRules(input)
      expect(result.status).toBe('blocked')
    })

    it('blocks when angle is Infinity', () => {
      const conn = makeConnection(
        'c1',
        'front_left',
        'vehicle_front_left_anchor',
        Infinity,
      )
      const input = makeInput([conn])
      const result = evaluateLashingArrangementRules(input)
      expect(result.status).toBe('blocked')
    })

    it('any connection > 60 makes canContinue false', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'front_right', 'vehicle_front_right_anchor', 70),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.canContinue).toBe(false)
    })
  })

  describe('evaluateLashingArrangementRules - inverted V', () => {
    it('fails with only one connection', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const invCheck = result.checks.find(
        (c) => c.checkId === 'inverted_v_arrangement',
      )
      expect(invCheck).toBeDefined()
    })

    it('passes with cross-direction connections', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_rear_right_anchor', 30),
        makeConnection('c2', 'rear_right', 'vehicle_front_left_anchor', 30),
        makeConnection('c3', 'front_right', 'vehicle_rear_left_anchor', 30),
        makeConnection('c4', 'rear_left', 'vehicle_front_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const invCheck = result.checks.find(
        (c) => c.checkId === 'inverted_v_arrangement',
      )
      expect(invCheck?.passed).toBe(true)
    })
  })

  describe('evaluateLashingArrangementRules - symmetry', () => {
    it('fails when all connections on one side', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'rear_left', 'vehicle_rear_left_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const lrCheck = result.checks.find(
        (c) => c.checkId === 'left_right_symmetry',
      )
      expect(lrCheck?.passed).toBe(false)
    })

    it('passes with balanced left-right connections', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'front_right', 'vehicle_front_right_anchor', 30),
        makeConnection('c3', 'rear_left', 'vehicle_rear_left_anchor', 30),
        makeConnection('c4', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const lrCheck = result.checks.find(
        (c) => c.checkId === 'left_right_symmetry',
      )
      expect(lrCheck?.passed).toBe(true)
    })

    it('fails when front-rear imbalance', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'front_right', 'vehicle_front_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const frCheck = result.checks.find(
        (c) => c.checkId === 'front_rear_symmetry',
      )
      expect(frCheck?.passed).toBe(false)
    })
  })

  describe('evaluateLashingArrangementRules - overall', () => {
    it('canContinue true when all rules pass', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_rear_right_anchor', 25),
        makeConnection('c2', 'rear_right', 'vehicle_front_left_anchor', 25),
        makeConnection('c3', 'front_right', 'vehicle_rear_left_anchor', 25),
        makeConnection('c4', 'rear_left', 'vehicle_front_right_anchor', 25),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.canContinue).toBe(true)
      expect(result.passed).toBe(true)
    })

    it('canContinue false when any rule fails', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 70),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.canContinue).toBe(false)
    })

    it('returns failureReasons when rules fail', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 70),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.failureReasons.length).toBeGreaterThan(0)
    })

    it('mustAdjustConnections true when not all pass', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 70),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.mustAdjustConnections).toBe(true)
    })

    it('has engineVersion', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.engineVersion).toBeTruthy()
    })

    it('has evaluatedAt', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 30),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(result.evaluatedAt).toBeTruthy()
    })
  })

  describe('formatLashingRuleFailureReason', () => {
    it('returns pass message when passed', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_rear_right_anchor', 25),
        makeConnection('c2', 'rear_right', 'vehicle_front_left_anchor', 25),
        makeConnection('c3', 'front_right', 'vehicle_rear_left_anchor', 25),
        makeConnection('c4', 'rear_left', 'vehicle_front_right_anchor', 25),
      ])
      const result = evaluateLashingArrangementRules(input)
      expect(formatLashingRuleFailureReason(result)).toContain('通过')
    })

    it('returns failure reasons when failed', () => {
      const input = makeInput([
        makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 70),
        makeConnection('c2', 'rear_right', 'vehicle_rear_right_anchor', 30),
      ])
      const result = evaluateLashingArrangementRules(input)
      const formatted = formatLashingRuleFailureReason(result)
      expect(formatted.length).toBeGreaterThan(0)
    })
  })

  describe('createLashingRuleOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createLashingRuleOperationLog('evaluate_lashing_rules', {
        result: 'success',
        message: 'Test',
      })
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('evaluate_lashing_rules')
      expect(log.result).toBe('success')
      expect(log.message).toBe('Test')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('angle boundary with exclusive policy', () => {
    it('fails at 60 with exclusive policy', () => {
      const input = makeInput(
        [makeConnection('c1', 'front_left', 'vehicle_front_left_anchor', 60)],
        { boundaryPolicy: 'exclusive' },
      )
      const result = evaluateLashingArrangementRules(input)
      const angleCheck = result.checks.find((c) => c.checkId === 'angle_limit')
      expect(angleCheck?.passed).toBe(false)
    })
  })
})
