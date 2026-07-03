import { describe, expect, it } from 'vitest'
import {
  createLashingPreparationSequence,
  evaluateLashingPreparationAction,
  completeLashingPreparationStep,
  resetLashingPreparationSequence,
  getLashingPreparationStepById,
  getResolvedSteps,
  getCurrentStepId,
  resolveStepStatus,
  createLashingSequenceOperationLog,
  validateLashingPreparationSequenceState,
} from './lashingPreparationRules'

describe('lashingPreparationRules', () => {
  describe('createLashingPreparationSequence', () => {
    it('creates an initial sequence state', () => {
      const state = createLashingPreparationSequence()
      expect(state.currentStepId).toBe('place_rubber_pad')
      expect(state.completedStepIds).toEqual([])
      expect(state.status).toBe('not_started')
    })
  })

  describe('getLashingPreparationStepById', () => {
    it('returns rubber_pad step', () => {
      const step = getLashingPreparationStepById('place_rubber_pad')
      expect(step).toBeDefined()
      expect(step?.title).toBe('放置橡胶垫')
      expect(step?.order).toBe(1)
    })

    it('returns ladder step', () => {
      const step = getLashingPreparationStepById('setup_ladder')
      expect(step).toBeDefined()
      expect(step?.title).toBe('使用梯子')
      expect(step?.order).toBe(2)
    })

    it('returns safety_belt step', () => {
      const step = getLashingPreparationStepById('wear_safety_belt')
      expect(step).toBeDefined()
      expect(step?.title).toBe('佩戴安全带')
      expect(step?.order).toBe(3)
    })
  })

  describe('resolveStepStatus', () => {
    it('rubber_pad is available when nothing completed', () => {
      expect(resolveStepStatus('place_rubber_pad', [])).toBe('available')
    })

    it('ladder is locked when rubber_pad not completed', () => {
      expect(resolveStepStatus('setup_ladder', [])).toBe('locked')
    })

    it('safety_belt is locked when nothing completed', () => {
      expect(resolveStepStatus('wear_safety_belt', [])).toBe('locked')
    })

    it('ladder is available after rubber_pad completed', () => {
      expect(resolveStepStatus('setup_ladder', ['place_rubber_pad'])).toBe(
        'available',
      )
    })

    it('safety_belt is locked after only rubber_pad completed', () => {
      expect(resolveStepStatus('wear_safety_belt', ['place_rubber_pad'])).toBe(
        'locked',
      )
    })

    it('safety_belt is available after rubber_pad and ladder completed', () => {
      expect(
        resolveStepStatus('wear_safety_belt', [
          'place_rubber_pad',
          'setup_ladder',
        ]),
      ).toBe('available')
    })

    it('completed step shows completed status', () => {
      expect(resolveStepStatus('place_rubber_pad', ['place_rubber_pad'])).toBe(
        'completed',
      )
    })
  })

  describe('getResolvedSteps', () => {
    it('returns 3 steps with initial statuses', () => {
      const steps = getResolvedSteps([])
      expect(steps).toHaveLength(3)
      expect(steps[0].status).toBe('available')
      expect(steps[1].status).toBe('locked')
      expect(steps[2].status).toBe('locked')
    })

    it('returns correct statuses after rubber_pad completed', () => {
      const steps = getResolvedSteps(['place_rubber_pad'])
      expect(steps[0].status).toBe('completed')
      expect(steps[1].status).toBe('available')
      expect(steps[2].status).toBe('locked')
    })

    it('returns correct statuses after rubber_pad and ladder completed', () => {
      const steps = getResolvedSteps(['place_rubber_pad', 'setup_ladder'])
      expect(steps[0].status).toBe('completed')
      expect(steps[1].status).toBe('completed')
      expect(steps[2].status).toBe('available')
    })
  })

  describe('getCurrentStepId', () => {
    it('returns rubber_pad when nothing completed', () => {
      expect(getCurrentStepId([])).toBe('place_rubber_pad')
    })

    it('returns ladder after rubber_pad completed', () => {
      expect(getCurrentStepId(['place_rubber_pad'])).toBe('setup_ladder')
    })

    it('returns safety_belt after rubber_pad and ladder completed', () => {
      expect(getCurrentStepId(['place_rubber_pad', 'setup_ladder'])).toBe(
        'wear_safety_belt',
      )
    })
  })

  describe('evaluateLashingPreparationAction', () => {
    it('allows completing rubber_pad from initial state', () => {
      const state = createLashingPreparationSequence()
      const { result } = evaluateLashingPreparationAction(
        state,
        'place_rubber_pad',
      )
      expect(result.accepted).toBe(true)
      expect(result.feedbackType).toBe('success')
      expect(result.completedStepIds).toContain('place_rubber_pad')
    })

    it('blocks ladder when rubber_pad not completed', () => {
      const state = createLashingPreparationSequence()
      const { result, log } = evaluateLashingPreparationAction(
        state,
        'setup_ladder',
      )
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('blocked')
      expect(result.reason).toContain('请先完成')
      expect(result.completedStepIds).toEqual([])
      expect(log.result).toBe('blocked')
    })

    it('blocks safety_belt when rubber_pad not completed', () => {
      const state = createLashingPreparationSequence()
      const { result, log } = evaluateLashingPreparationAction(
        state,
        'wear_safety_belt',
      )
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('blocked')
      expect(result.reason).toContain('请先完成')
      expect(log.result).toBe('blocked')
    })

    it('blocks safety_belt when only rubber_pad completed', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { result, log } = evaluateLashingPreparationAction(
        s1,
        'wear_safety_belt',
      )
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('blocked')
      expect(result.reason).toContain('请先完成')
      expect(result.reason).toContain('使用梯子')
      expect(log.result).toBe('blocked')
    })

    it('allows ladder after rubber_pad completed', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { result } = evaluateLashingPreparationAction(s1, 'setup_ladder')
      expect(result.accepted).toBe(true)
      expect(result.feedbackType).toBe('success')
      expect(result.completedStepIds).toContain('setup_ladder')
    })

    it('allows safety_belt after rubber_pad and ladder completed', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { state: s2 } = completeLashingPreparationStep(s1, 'setup_ladder')
      const { result } = evaluateLashingPreparationAction(
        s2,
        'wear_safety_belt',
      )
      expect(result.accepted).toBe(true)
      expect(result.feedbackType).toBe('success')
      expect(result.status).toBe('completed')
    })

    it('sets sequence status to completed after all steps', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { state: s2 } = completeLashingPreparationStep(s1, 'setup_ladder')
      const { state: s3, result } = completeLashingPreparationStep(
        s2,
        'wear_safety_belt',
      )
      expect(result.status).toBe('completed')
      expect(s3.status).toBe('completed')
    })

    it('does not add duplicate completed steps', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { result } = evaluateLashingPreparationAction(
        s1,
        'place_rubber_pad',
      )
      expect(result.accepted).toBe(false)
      expect(result.feedbackType).toBe('warning')
      expect(
        result.completedStepIds.filter((id) => id === 'place_rubber_pad'),
      ).toHaveLength(1)
    })

    it('returns reason for blocked jump', () => {
      const state = createLashingPreparationSequence()
      const { result } = evaluateLashingPreparationAction(
        state,
        'wear_safety_belt',
      )
      expect(result.reason).toBeTruthy()
      expect(result.reason.length).toBeGreaterThan(0)
      expect(result.nextAction).toBeTruthy()
    })

    it('creates a log for rubber_pad completion', () => {
      const state = createLashingPreparationSequence()
      const { log } = evaluateLashingPreparationAction(
        state,
        'place_rubber_pad',
      )
      expect(log.action).toBe('complete_rubber_pad_step')
      expect(log.result).toBe('success')
    })

    it('creates a log for ladder completion', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { log } = evaluateLashingPreparationAction(s1, 'setup_ladder')
      expect(log.action).toBe('complete_ladder_step')
      expect(log.result).toBe('success')
    })

    it('creates a log for safety_belt completion with sequence_completed', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { state: s2 } = completeLashingPreparationStep(s1, 'setup_ladder')
      const { log } = evaluateLashingPreparationAction(s2, 'wear_safety_belt')
      expect(log.action).toBe('sequence_completed')
      expect(log.result).toBe('success')
    })

    it('creates a log for jump_blocked', () => {
      const state = createLashingPreparationSequence()
      const { log } = evaluateLashingPreparationAction(state, 'setup_ladder')
      expect(log.action).toBe('jump_blocked')
      expect(log.result).toBe('blocked')
    })
  })

  describe('resetLashingPreparationSequence', () => {
    it('resets to initial state', () => {
      const state = createLashingPreparationSequence()
      const { state: s1 } = completeLashingPreparationStep(
        state,
        'place_rubber_pad',
      )
      const { state: s2, log } = resetLashingPreparationSequence(s1)
      expect(s2.completedStepIds).toEqual([])
      expect(s2.currentStepId).toBe('place_rubber_pad')
      expect(s2.status).toBe('not_started')
      expect(log.action).toBe('sequence_reset')
    })
  })

  describe('createLashingSequenceOperationLog', () => {
    it('creates a log with required fields', () => {
      const log = createLashingSequenceOperationLog('jump_blocked', {
        stepId: 'setup_ladder',
        result: 'blocked',
        message: 'Test message',
      })
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('jump_blocked')
      expect(log.stepId).toBe('setup_ladder')
      expect(log.result).toBe('blocked')
      expect(log.message).toBe('Test message')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('validateLashingPreparationSequenceState', () => {
    it('validates a correct state', () => {
      const state = createLashingPreparationSequence()
      const result = validateLashingPreparationSequenceState(state)
      expect(result.valid).toBe(true)
      expect(result.errors).toEqual([])
    })

    it('rejects state with invalid currentStepId', () => {
      const state = {
        ...createLashingPreparationSequence(),
        currentStepId: 'invalid',
      }
      const result = validateLashingPreparationSequenceState(state)
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('rejects state with duplicate completedStepIds', () => {
      const state = {
        ...createLashingPreparationSequence(),
        completedStepIds: ['place_rubber_pad', 'place_rubber_pad'],
      }
      const result = validateLashingPreparationSequenceState(state)
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('Duplicate'))).toBe(true)
    })

    it('rejects non-object input', () => {
      const result = validateLashingPreparationSequenceState(null)
      expect(result.valid).toBe(false)
    })

    it('rejects invalid status', () => {
      const state = { ...createLashingPreparationSequence(), status: 'invalid' }
      const result = validateLashingPreparationSequenceState(state)
      expect(result.valid).toBe(false)
    })
  })
})
