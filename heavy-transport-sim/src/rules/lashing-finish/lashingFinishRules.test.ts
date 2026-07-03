import { describe, expect, it } from 'vitest'
import {
  createLashingFinishState,
  evaluateLashingFinishPrerequisites,
  getResolvedFinishSteps,
  completeLashingFinishStep,
  resetLashingFinishState,
  createLashingFinishOperationLog,
  validateLashingFinishState,
  defaultLashingFinishSteps,
} from './lashingFinishRules'

describe('lashingFinishRules', () => {
  describe('defaultLashingFinishSteps', () => {
    it('has 2 steps', () => {
      expect(defaultLashingFinishSteps).toHaveLength(2)
    })

    it('first step is tighten_chain_hoist', () => {
      expect(defaultLashingFinishSteps[0].id).toBe('tighten_chain_hoist')
      expect(defaultLashingFinishSteps[0].order).toBe(1)
    })

    it('second step is place_anti_wear_liner', () => {
      expect(defaultLashingFinishSteps[1].id).toBe('place_anti_wear_liner')
      expect(defaultLashingFinishSteps[1].order).toBe(2)
    })
  })

  describe('evaluateLashingFinishPrerequisites', () => {
    it('all passed when all true', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: true,
      })
      expect(checks.every((c) => c.passed)).toBe(true)
    })

    it('fails when tools not available', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: false,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: true,
      })
      const toolCheck = checks.find((c) => c.checkId === 'tools_available')
      expect(toolCheck?.passed).toBe(false)
    })

    it('fails when preparation not completed', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: false,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: true,
      })
      const prepCheck = checks.find(
        (c) => c.checkId === 'preparation_sequence_completed',
      )
      expect(prepCheck?.passed).toBe(false)
      expect(prepCheck?.reason).toContain('Day86')
    })

    it('fails when four points not selected', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: false,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: true,
      })
      const pointCheck = checks.find(
        (c) => c.checkId === 'four_lashing_points_selected',
      )
      expect(pointCheck?.passed).toBe(false)
      expect(pointCheck?.reason).toContain('Day87')
    })

    it('fails when wire rope not completed', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: false,
        lashingRulesPassed: true,
      })
      const wireCheck = checks.find(
        (c) => c.checkId === 'wire_rope_connections_completed',
      )
      expect(wireCheck?.passed).toBe(false)
      expect(wireCheck?.reason).toContain('Day88')
    })

    it('fails when rules not passed', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: false,
      })
      const ruleCheck = checks.find((c) => c.checkId === 'lashing_rules_passed')
      expect(ruleCheck?.passed).toBe(false)
      expect(ruleCheck?.reason).toContain('Day89')
    })

    it('returns 5 checks', () => {
      const checks = evaluateLashingFinishPrerequisites({
        toolsAvailable: true,
        preparationSequenceCompleted: true,
        fourLashingPointsSelected: true,
        wireRopeConnectionsCompleted: true,
        lashingRulesPassed: true,
      })
      expect(checks).toHaveLength(5)
    })
  })

  describe('createLashingFinishState', () => {
    it('creates state with all prerequisites passed', () => {
      const state = createLashingFinishState()
      expect(state.status).toBe('not_started')
      expect(state.canFinish).toBe(false)
      expect(state.canContinueToWeeklyAcceptance).toBe(false)
      expect(state.completedStepIds).toEqual([])
    })

    it('creates blocked state when prerequisites fail', () => {
      const state = createLashingFinishState({
        preparationSequenceCompleted: false,
      })
      expect(state.status).toBe('prerequisite_blocked')
      expect(state.canFinish).toBe(false)
    })

    it('sets currentStepId when prerequisites pass', () => {
      const state = createLashingFinishState()
      expect(state.currentStepId).toBe('tighten_chain_hoist')
    })
  })

  describe('getResolvedFinishSteps', () => {
    it('returns locked steps when prerequisites fail', () => {
      const steps = getResolvedFinishSteps([], false)
      expect(steps.every((s) => s.status === 'locked')).toBe(true)
    })

    it('first step available when prerequisites pass', () => {
      const steps = getResolvedFinishSteps([], true)
      expect(steps[0].status).toBe('available')
      expect(steps[1].status).toBe('locked')
    })

    it('second step available after first completed', () => {
      const steps = getResolvedFinishSteps(['tighten_chain_hoist'], true)
      expect(steps[0].status).toBe('completed')
      expect(steps[1].status).toBe('available')
    })

    it('both completed when both done', () => {
      const steps = getResolvedFinishSteps(
        ['tighten_chain_hoist', 'place_anti_wear_liner'],
        true,
      )
      expect(steps.every((s) => s.status === 'completed')).toBe(true)
    })
  })

  describe('completeLashingFinishStep', () => {
    it('blocks when prerequisites fail', () => {
      const state = createLashingFinishState({
        preparationSequenceCompleted: false,
      })
      const { result } = completeLashingFinishStep(state, 'tighten_chain_hoist')
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('blocked')
      expect(result.reason).toContain('前置条件')
    })

    it('completes tighten_chain_hoist', () => {
      const state = createLashingFinishState()
      const { result, state: newState } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      expect(result.accepted).toBe(true)
      expect(result.feedbackType).toBe('success')
      expect(newState.completedStepIds).toContain('tighten_chain_hoist')
    })

    it('blocks place_anti_wear_liner before tighten_chain_hoist', () => {
      const state = createLashingFinishState()
      const { result } = completeLashingFinishStep(
        state,
        'place_anti_wear_liner',
      )
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('blocked')
      expect(result.reason).toContain('紧固葫芦')
    })

    it('completes place_anti_wear_liner after tighten_chain_hoist', () => {
      const state = createLashingFinishState()
      const { state: s1 } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      const { result, state: s2 } = completeLashingFinishStep(
        s1,
        'place_anti_wear_liner',
      )
      expect(result.accepted).toBe(true)
      expect(result.feedbackType).toBe('success')
      expect(s2.canContinueToWeeklyAcceptance).toBe(true)
    })

    it('sets canContinueToWeeklyAcceptance true when both done', () => {
      const state = createLashingFinishState()
      const { state: s1 } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      const { state: s2 } = completeLashingFinishStep(
        s1,
        'place_anti_wear_liner',
      )
      expect(s2.canFinish).toBe(true)
      expect(s2.canContinueToWeeklyAcceptance).toBe(true)
      expect(s2.status).toBe('completed')
    })

    it('does not duplicate completed steps', () => {
      const state = createLashingFinishState()
      const { state: s1 } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      const { result } = completeLashingFinishStep(s1, 'tighten_chain_hoist')
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('warning')
      expect(
        s1.completedStepIds.filter((id) => id === 'tighten_chain_hoist'),
      ).toHaveLength(1)
    })

    it('creates log on success', () => {
      const state = createLashingFinishState()
      const { log } = completeLashingFinishStep(state, 'tighten_chain_hoist')
      expect(log.action).toBe('tighten_chain_hoist')
      expect(log.result).toBe('success')
    })

    it('creates log on blocked', () => {
      const state = createLashingFinishState({
        preparationSequenceCompleted: false,
      })
      const { log } = completeLashingFinishStep(state, 'tighten_chain_hoist')
      expect(log.action).toBe('finish_blocked_by_prerequisite')
      expect(log.result).toBe('blocked')
    })

    it('creates lashing_finish_completed log when both done', () => {
      const state = createLashingFinishState()
      const { state: s1 } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      const { log } = completeLashingFinishStep(s1, 'place_anti_wear_liner')
      expect(log.action).toBe('lashing_finish_completed')
    })
  })

  describe('resetLashingFinishState', () => {
    it('resets completed steps', () => {
      const state = createLashingFinishState()
      const { state: s1 } = completeLashingFinishStep(
        state,
        'tighten_chain_hoist',
      )
      const { state: s2, log } = resetLashingFinishState(s1)
      expect(s2.completedStepIds).toEqual([])
      expect(s2.canFinish).toBe(false)
      expect(log.action).toBe('lashing_finish_reset')
    })
  })

  describe('createLashingFinishOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createLashingFinishOperationLog('tighten_chain_hoist', {
        stepId: 'tighten_chain_hoist',
        result: 'success',
        message: 'Test',
      })
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('tighten_chain_hoist')
      expect(log.result).toBe('success')
      expect(log.message).toBe('Test')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('validateLashingFinishState', () => {
    it('validates a correct state', () => {
      const state = createLashingFinishState()
      const result = validateLashingFinishState(state)
      expect(result.valid).toBe(true)
    })

    it('rejects state with invalid status', () => {
      const state = { ...createLashingFinishState(), status: 'invalid' }
      const result = validateLashingFinishState(state)
      expect(result.valid).toBe(false)
    })

    it('rejects state with duplicate completedStepIds', () => {
      const state = {
        ...createLashingFinishState(),
        completedStepIds: ['tighten_chain_hoist', 'tighten_chain_hoist'],
      }
      const result = validateLashingFinishState(state)
      expect(result.valid).toBe(false)
    })

    it('rejects non-object input', () => {
      const result = validateLashingFinishState(null)
      expect(result.valid).toBe(false)
    })
  })
})
