import { describe, expect, it } from 'vitest'
import {
  isValidFailureTransition,
  evaluateTransportFailureEntry,
  createTransportFailureAnimationState,
  startFailureAnimation,
  pauseFailureAnimation,
  resumeFailureAnimation,
  skipFailureAnimation,
  triggerTransportFailure,
  completeFailureAnimation,
  updateFailureAnimationProgress,
  calculateFailurePositionAtProgress,
  createTransportFailureResult,
  createTransportFailureOperationLog,
} from './transportFailureRules'
import {
  defaultFailureScenarios,
  mapFailureReasonToScenario,
} from '../../data/transport-failure/defaultFailureScenarios'
import type {
  TransportFailureAnimationState,
  TransportFailureScenario,
} from '../../types/transport-failure'
import type { TransportPrecheckReview } from '../../types/transport-precheck'

function makeReadyPrecheck(): TransportPrecheckReview {
  return {
    id: 'test',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'ready',
    canStartTransportAnimation: true,
    requiresStudentConfirmation: false,
    blockedReasons: [],
    nextAction: 'ok',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

function makeBlockedPrecheck(): TransportPrecheckReview {
  return {
    id: 'test',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'blocked',
    canStartTransportAnimation: false,
    requiresStudentConfirmation: false,
    blockedReasons: [
      { itemId: 'vehicle_selection', message: '配车结果缺失。' },
    ],
    nextAction: 'blocked',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

function makePlayingState(
  scenario: TransportFailureScenario = defaultFailureScenarios[0],
): TransportFailureAnimationState {
  return {
    id: 'test',
    routeId: scenario.routeId,
    failureScenarioId: scenario.id,
    reasonCode: scenario.reasonCode,
    status: 'playing',
    progress: 0.1,
    elapsedSeconds: 2,
    durationSeconds: 20,
    failureTriggeredAtProgress: scenario.triggerProgress,
    failureTriggered: false,
    canPause: true,
    canResume: false,
    canSkip: true,
    canEnterFailureResultPage: false,
  }
}

function makePausedState(
  scenario: TransportFailureScenario = defaultFailureScenarios[0],
): TransportFailureAnimationState {
  return {
    ...makePlayingState(scenario),
    status: 'paused',
    canPause: false,
    canResume: true,
  }
}

function makeFailureTriggeredState(
  scenario: TransportFailureScenario = defaultFailureScenarios[0],
): TransportFailureAnimationState {
  return {
    id: 'test',
    routeId: scenario.routeId,
    failureScenarioId: scenario.id,
    reasonCode: scenario.reasonCode,
    status: 'failure_triggered',
    progress: scenario.triggerProgress,
    elapsedSeconds: 6,
    durationSeconds: 20,
    failureTriggeredAtProgress: scenario.triggerProgress,
    failureTriggered: true,
    canPause: false,
    canResume: false,
    canSkip: true,
    canEnterFailureResultPage: false,
  }
}

describe('transportFailureRules', () => {
  describe('isValidFailureTransition', () => {
    it('allows idle -> ready', () => {
      expect(isValidFailureTransition('idle', 'ready')).toBe(true)
    })
    it('allows ready -> playing', () => {
      expect(isValidFailureTransition('ready', 'playing')).toBe(true)
    })
    it('allows playing -> paused', () => {
      expect(isValidFailureTransition('playing', 'paused')).toBe(true)
    })
    it('allows paused -> playing', () => {
      expect(isValidFailureTransition('paused', 'playing')).toBe(true)
    })
    it('allows playing -> failure_triggered', () => {
      expect(isValidFailureTransition('playing', 'failure_triggered')).toBe(
        true,
      )
    })
    it('allows failure_triggered -> completed', () => {
      expect(isValidFailureTransition('failure_triggered', 'completed')).toBe(
        true,
      )
    })
    it('allows playing -> skipped', () => {
      expect(isValidFailureTransition('playing', 'skipped')).toBe(true)
    })
    it('allows paused -> skipped', () => {
      expect(isValidFailureTransition('paused', 'skipped')).toBe(true)
    })
    it('rejects blocked -> playing', () => {
      expect(isValidFailureTransition('blocked', 'playing')).toBe(false)
    })
    it('rejects completed -> playing', () => {
      expect(isValidFailureTransition('completed', 'playing')).toBe(false)
    })
    it('rejects skipped -> playing', () => {
      expect(isValidFailureTransition('skipped', 'playing')).toBe(false)
    })
    it('rejects idle -> completed', () => {
      expect(isValidFailureTransition('idle', 'completed')).toBe(false)
    })
  })

  describe('evaluateTransportFailureEntry', () => {
    it('blocks when precheck is blocked', () => {
      const entry = evaluateTransportFailureEntry(makeBlockedPrecheck())
      expect(entry.canStart).toBe(false)
      expect(entry.status).toBe('blocked')
      expect(entry.blockedReason).toBeTruthy()
    })
    it('allows when precheck is ready', () => {
      const entry = evaluateTransportFailureEntry(makeReadyPrecheck())
      expect(entry.canStart).toBe(true)
      expect(entry.status).toBe('ready')
    })
  })

  describe('createTransportFailureAnimationState', () => {
    it('creates state with correct scenario mapping', () => {
      const scenario = defaultFailureScenarios[0]
      const state = createTransportFailureAnimationState(scenario)
      expect(state.reasonCode).toBe(scenario.reasonCode)
      expect(state.failureScenarioId).toBe(scenario.id)
      expect(state.failureTriggeredAtProgress).toBe(scenario.triggerProgress)
      expect(state.status).toBe('ready')
    })
  })

  describe('startFailureAnimation', () => {
    it('transitions from ready to playing', () => {
      const scenario = defaultFailureScenarios[0]
      const state = createTransportFailureAnimationState(scenario)
      const result = startFailureAnimation(state)
      expect(result.state.status).toBe('playing')
      expect(result.state.canPause).toBe(true)
      expect(result.log.action).toBe('start_failure_animation')
    })
    it('rejects starting from blocked', () => {
      const state = createTransportFailureAnimationState(
        defaultFailureScenarios[0],
      )
      state.status = 'blocked'
      const result = startFailureAnimation(state)
      expect(result.state.status).toBe('error')
    })
  })

  describe('pauseFailureAnimation', () => {
    it('transitions from playing to paused', () => {
      const state = makePlayingState()
      const result = pauseFailureAnimation(state)
      expect(result.state.status).toBe('paused')
      expect(result.state.canResume).toBe(true)
      expect(result.state.progress).toBe(state.progress)
      expect(result.log.action).toBe('pause_failure_animation')
    })
    it('rejects pausing from ready', () => {
      const state = createTransportFailureAnimationState(
        defaultFailureScenarios[0],
      )
      const result = pauseFailureAnimation(state)
      expect(result.state.status).toBe('error')
    })
  })

  describe('resumeFailureAnimation', () => {
    it('transitions from paused to playing', () => {
      const state = makePausedState()
      const result = resumeFailureAnimation(state)
      expect(result.state.status).toBe('playing')
      expect(result.state.progress).toBe(state.progress)
      expect(result.state.elapsedSeconds).toBe(state.elapsedSeconds)
      expect(result.log.action).toBe('resume_failure_animation')
    })
  })

  describe('skipFailureAnimation', () => {
    it('transitions from playing to skipped', () => {
      const state = makePlayingState()
      const result = skipFailureAnimation(state)
      expect(result.state.status).toBe('skipped')
      expect(result.state.canEnterFailureResultPage).toBe(true)
      expect(result.state.failureTriggered).toBe(true)
      expect(result.log.action).toBe('skip_failure_animation')
    })
    it('transitions from paused to skipped', () => {
      const state = makePausedState()
      const result = skipFailureAnimation(state)
      expect(result.state.status).toBe('skipped')
    })
    it('rejects skipping from ready', () => {
      const state = createTransportFailureAnimationState(
        defaultFailureScenarios[0],
      )
      const result = skipFailureAnimation(state)
      expect(result.state.status).toBe('error')
    })
  })

  describe('triggerTransportFailure', () => {
    it('transitions from playing to failure_triggered', () => {
      const state = makePlayingState()
      const result = triggerTransportFailure(state)
      expect(result.state.status).toBe('failure_triggered')
      expect(result.state.failureTriggered).toBe(true)
      expect(result.log.action).toBe('transport_failure_triggered')
    })
  })

  describe('completeFailureAnimation', () => {
    it('transitions from failure_triggered to completed', () => {
      const state = makeFailureTriggeredState()
      const result = completeFailureAnimation(state)
      expect(result.state.status).toBe('completed')
      expect(result.state.canEnterFailureResultPage).toBe(true)
      expect(result.log.action).toBe('complete_failure_animation')
    })
  })

  describe('updateFailureAnimationProgress', () => {
    it('increases progress when playing', () => {
      const scenario = defaultFailureScenarios[0]
      const state = makePlayingState(scenario)
      const updated = updateFailureAnimationProgress(state, 1, scenario)
      expect(updated.elapsedSeconds).toBe(3)
      expect(updated.progress).toBeGreaterThan(0.1)
    })
    it('does not change when paused', () => {
      const scenario = defaultFailureScenarios[0]
      const state = makePausedState(scenario)
      const updated = updateFailureAnimationProgress(state, 1, scenario)
      expect(updated.progress).toBe(state.progress)
    })
    it('triggers failure at triggerProgress', () => {
      const scenario = defaultFailureScenarios[0]
      const state: TransportFailureAnimationState = {
        ...makePlayingState(scenario),
        progress: 0.25,
        elapsedSeconds: 5,
      }
      // triggerProgress is 0.3 for height_clearance
      const updated = updateFailureAnimationProgress(state, 5, scenario)
      expect(updated.status).toBe('failure_triggered')
      expect(updated.failureTriggered).toBe(true)
    })
    it('does not progress past failure point', () => {
      const scenario = defaultFailureScenarios[0]
      const state = makeFailureTriggeredState(scenario)
      const updated = updateFailureAnimationProgress(state, 5, scenario)
      expect(updated.progress).toBe(state.progress)
    })
  })

  describe('calculateFailurePositionAtProgress', () => {
    it('returns start at progress 0', () => {
      const pos = calculateFailurePositionAtProgress(
        0,
        defaultFailureScenarios[0],
      )
      expect(pos).toEqual({ x: 0, y: 0, z: 0 })
    })
    it('returns obstacle position at triggerProgress', () => {
      const scenario = defaultFailureScenarios[0]
      const pos = calculateFailurePositionAtProgress(
        scenario.triggerProgress,
        scenario,
      )
      expect(pos).toEqual(scenario.position)
    })
    it('returns interpolated position at midpoint', () => {
      const scenario = defaultFailureScenarios[0]
      const pos = calculateFailurePositionAtProgress(
        scenario.triggerProgress / 2,
        scenario,
      )
      expect(pos.x).toBeGreaterThan(0)
      expect(pos.x).toBeLessThan(scenario.position.x)
    })
  })

  describe('createTransportFailureResult', () => {
    it('creates result with failed status', () => {
      const scenario = defaultFailureScenarios[0]
      const state = makeFailureTriggeredState(scenario)
      const result = createTransportFailureResult(state, scenario)
      expect(result.status).toBe('failed')
      expect(result.reachedDestination).toBe(false)
      expect(result.failureReasonCode).toBe(scenario.reasonCode)
      expect(result.obstacleTitle).toBe(scenario.obstacleTitle)
      expect(result.returnPath).toBe(scenario.returnPath)
    })
    it('distinguishes completed vs skipped', () => {
      const scenario = defaultFailureScenarios[0]
      const completedState = {
        ...makeFailureTriggeredState(scenario),
        status: 'completed' as const,
      }
      const skippedState = {
        ...makePlayingState(scenario),
        status: 'skipped' as const,
        failureTriggered: true,
      }
      const completedResult = createTransportFailureResult(
        completedState,
        scenario,
      )
      const skippedResult = createTransportFailureResult(skippedState, scenario)
      expect(completedResult.animationOutcome).toBe('completed')
      expect(skippedResult.animationOutcome).toBe('skipped')
    })
  })

  describe('mapFailureReasonToScenario', () => {
    it('maps height_clearance_failed to height scenario', () => {
      const s = mapFailureReasonToScenario('height_clearance_failed')
      expect(s.reasonCode).toBe('height_clearance_failed')
      expect(s.obstacleType).toBe('height_limit')
      expect(s.failureTitle).toContain('限高')
    })
    it('maps circular_curve_failed to curve scenario', () => {
      const s = mapFailureReasonToScenario('circular_curve_failed')
      expect(s.reasonCode).toBe('circular_curve_failed')
      expect(s.failureTitle).toContain('弯道')
    })
    it('maps right_angle_curve_failed to scenario', () => {
      const s = mapFailureReasonToScenario('right_angle_curve_failed')
      expect(s.reasonCode).toBe('right_angle_curve_failed')
      expect(s.failureTitle).toContain('直交弯道')
    })
    it('maps slope_traction_failed to slope scenario', () => {
      const s = mapFailureReasonToScenario('slope_traction_failed')
      expect(s.reasonCode).toBe('slope_traction_failed')
      expect(s.failureTitle).toContain('牵引力')
    })
    it('maps bridge_capacity_failed to bridge scenario', () => {
      const s = mapFailureReasonToScenario('bridge_capacity_failed')
      expect(s.reasonCode).toBe('bridge_capacity_failed')
      expect(s.failureTitle).toContain('桥梁')
    })
    it('maps unknown reason to generic scenario', () => {
      const s = mapFailureReasonToScenario('something_unknown')
      expect(s.reasonCode).toBe('unknown_failure')
      expect(s.failureTitle).toContain('未知')
    })
    it('different reasons have different titles', () => {
      const titles = defaultFailureScenarios.map((s) => s.failureTitle)
      const unique = new Set(titles)
      expect(unique.size).toBe(defaultFailureScenarios.length)
    })
    it('different reasons have different descriptions', () => {
      const descs = defaultFailureScenarios.map((s) => s.failureDescription)
      const unique = new Set(descs)
      expect(unique.size).toBe(defaultFailureScenarios.length)
    })
    it('different reasons have different returnPaths', () => {
      const paths = defaultFailureScenarios.map((s) => s.returnPath)
      // At least 2 different return paths
      const unique = new Set(paths)
      expect(unique.size).toBeGreaterThanOrEqual(2)
    })
  })

  describe('createTransportFailureOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createTransportFailureOperationLog(
        'start_failure_animation',
        {
          routeId: 'route_b',
          result: 'success',
          message: 'test',
        },
      )
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('start_failure_animation')
      expect(log.result).toBe('success')
      expect(log.createdAt).toBeTruthy()
    })
  })
})
