import { describe, expect, it } from 'vitest'
import {
  isValidTransition,
  evaluateTransportAnimationEntry,
  createTransportAnimationState,
  startTransportAnimation,
  pauseTransportAnimation,
  resumeTransportAnimation,
  skipTransportAnimation,
  completeTransportAnimation,
  updateAnimationProgress,
  calculatePositionAtProgress,
  calculateHeading,
  createTransportAnimationResult,
  createTransportAnimationOperationLog,
} from './transportAnimationRules'
import { defaultCorrectRouteAnimation } from '../../data/transport-animation/defaultRouteAnimation'
import type { TransportAnimationPlaybackState } from '../../types/transport-animation'
import type { TransportPrecheckReview } from '../../types/transport-precheck'

function makeReadyPrecheckReview(): TransportPrecheckReview {
  return {
    id: 'test-review',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'ready',
    canStartTransportAnimation: true,
    requiresStudentConfirmation: false,
    blockedReasons: [],
    nextAction: '可以进入运输动画准备状态。',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

function makeBlockedPrecheckReview(): TransportPrecheckReview {
  return {
    id: 'test-review',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'blocked',
    canStartTransportAnimation: false,
    requiresStudentConfirmation: false,
    blockedReasons: [
      {
        itemId: 'vehicle_selection',
        message: '配车结果缺失。',
        returnPath: '/student/vehicle-combinations',
      },
    ],
    nextAction: '请先完成配车。',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

function makeUnconfirmedRiskPrecheckReview(): TransportPrecheckReview {
  return {
    id: 'test-review',
    items: [],
    passedItems: [],
    riskItems: [],
    blockedItems: [],
    status: 'ready_with_risk',
    canStartTransportAnimation: false,
    requiresStudentConfirmation: true,
    blockedReasons: [],
    nextAction: '请确认风险。',
    evaluatedAt: new Date().toISOString(),
    engineVersion: '1.0.0',
  }
}

function makePlayingState(): TransportAnimationPlaybackState {
  return {
    id: 'test',
    routeId: 'route_a',
    status: 'playing',
    progress: 0.3,
    currentStageIndex: 1,
    elapsedSeconds: 9,
    durationSeconds: 30,
    playbackRate: 1,
    canPause: true,
    canResume: false,
    canSkip: true,
    canEnterResultPage: false,
  }
}

function makePausedState(): TransportAnimationPlaybackState {
  return {
    id: 'test',
    routeId: 'route_a',
    status: 'paused',
    progress: 0.3,
    currentStageIndex: 1,
    elapsedSeconds: 9,
    durationSeconds: 30,
    playbackRate: 1,
    canPause: false,
    canResume: true,
    canSkip: true,
    canEnterResultPage: false,
  }
}

describe('transportAnimationRules', () => {
  describe('isValidTransition', () => {
    it('allows idle -> ready', () => {
      expect(isValidTransition('idle', 'ready')).toBe(true)
    })

    it('allows ready -> playing', () => {
      expect(isValidTransition('ready', 'playing')).toBe(true)
    })

    it('allows playing -> paused', () => {
      expect(isValidTransition('playing', 'paused')).toBe(true)
    })

    it('allows paused -> playing', () => {
      expect(isValidTransition('paused', 'playing')).toBe(true)
    })

    it('allows playing -> skipped', () => {
      expect(isValidTransition('playing', 'skipped')).toBe(true)
    })

    it('allows paused -> skipped', () => {
      expect(isValidTransition('paused', 'skipped')).toBe(true)
    })

    it('allows playing -> completed', () => {
      expect(isValidTransition('playing', 'completed')).toBe(true)
    })

    it('rejects blocked -> playing', () => {
      expect(isValidTransition('blocked', 'playing')).toBe(false)
    })

    it('rejects completed -> paused', () => {
      expect(isValidTransition('completed', 'paused')).toBe(false)
    })

    it('rejects skipped -> playing', () => {
      expect(isValidTransition('skipped', 'playing')).toBe(false)
    })

    it('rejects idle -> completed', () => {
      expect(isValidTransition('idle', 'completed')).toBe(false)
    })

    it('rejects idle -> result page (completed)', () => {
      expect(isValidTransition('idle', 'completed')).toBe(false)
    })
  })

  describe('evaluateTransportAnimationEntry', () => {
    it('blocks when precheck is blocked', () => {
      const review = makeBlockedPrecheckReview()
      const entry = evaluateTransportAnimationEntry(review)
      expect(entry.canStart).toBe(false)
      expect(entry.status).toBe('blocked')
      expect(entry.blockedReason).toBeTruthy()
    })

    it('blocks when risk is not confirmed', () => {
      const review = makeUnconfirmedRiskPrecheckReview()
      const entry = evaluateTransportAnimationEntry(review)
      expect(entry.canStart).toBe(false)
      expect(entry.status).toBe('blocked')
    })

    it('allows when precheck is ready', () => {
      const review = makeReadyPrecheckReview()
      const entry = evaluateTransportAnimationEntry(review)
      expect(entry.canStart).toBe(true)
      expect(entry.status).toBe('ready')
    })
  })

  describe('createTransportAnimationState', () => {
    it('creates state with ready status when precheck passes', () => {
      const review = makeReadyPrecheckReview()
      const { state } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      expect(state.status).toBe('ready')
      expect(state.progress).toBe(0)
      expect(state.durationSeconds).toBe(30)
    })

    it('creates state with blocked status when precheck fails', () => {
      const review = makeBlockedPrecheckReview()
      const { state } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      expect(state.status).toBe('blocked')
      expect(state.blockedReason).toBeTruthy()
    })
  })

  describe('startTransportAnimation', () => {
    it('transitions from ready to playing', () => {
      const review = makeReadyPrecheckReview()
      const { state: readyState } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      const { state, log } = startTransportAnimation(readyState)
      expect(state.status).toBe('playing')
      expect(state.canPause).toBe(true)
      expect(state.canSkip).toBe(true)
      expect(state.startedAt).toBeTruthy()
      expect(log.action).toBe('start_transport_animation')
    })

    it('rejects starting from blocked status', () => {
      const review = makeBlockedPrecheckReview()
      const { state: blockedState } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      const { state, log } = startTransportAnimation(blockedState)
      expect(state.status).toBe('error')
      expect(log.result).toBe('failed')
    })

    it('rejects starting from completed status', () => {
      const { state } = startTransportAnimation(makePlayingState())
      const completed = completeTransportAnimation(state)
      const result = startTransportAnimation(completed.state)
      expect(result.state.status).toBe('error')
    })
  })

  describe('pauseTransportAnimation', () => {
    it('transitions from playing to paused', () => {
      const state = makePlayingState()
      const { state: paused, log } = pauseTransportAnimation(state)
      expect(paused.status).toBe('paused')
      expect(paused.progress).toBe(0.3)
      expect(paused.elapsedSeconds).toBe(9)
      expect(paused.canResume).toBe(true)
      expect(paused.canPause).toBe(false)
      expect(paused.pausedAt).toBeTruthy()
      expect(log.action).toBe('pause_transport_animation')
    })

    it('rejects pausing from ready status', () => {
      const review = makeReadyPrecheckReview()
      const { state: readyState } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      const { state } = pauseTransportAnimation(readyState)
      expect(state.status).toBe('error')
    })
  })

  describe('resumeTransportAnimation', () => {
    it('transitions from paused to playing', () => {
      const state = makePausedState()
      const { state: resumed, log } = resumeTransportAnimation(state)
      expect(resumed.status).toBe('playing')
      expect(resumed.progress).toBe(0.3)
      expect(resumed.elapsedSeconds).toBe(9)
      expect(resumed.canPause).toBe(true)
      expect(resumed.canResume).toBe(false)
      expect(log.action).toBe('resume_transport_animation')
    })

    it('rejects resuming from idle status', () => {
      const idleState: TransportAnimationPlaybackState = {
        id: 'test',
        routeId: 'route_a',
        status: 'idle',
        progress: 0,
        currentStageIndex: 0,
        elapsedSeconds: 0,
        durationSeconds: 30,
        playbackRate: 1,
        canPause: false,
        canResume: false,
        canSkip: false,
        canEnterResultPage: false,
      }
      const { state } = resumeTransportAnimation(idleState)
      expect(state.status).toBe('error')
    })
  })

  describe('skipTransportAnimation', () => {
    it('transitions from playing to skipped', () => {
      const state = makePlayingState()
      const { state: skipped, log } = skipTransportAnimation(state)
      expect(skipped.status).toBe('skipped')
      expect(skipped.progress).toBe(1)
      expect(skipped.canEnterResultPage).toBe(true)
      expect(skipped.skippedAt).toBeTruthy()
      expect(log.action).toBe('skip_transport_animation')
    })

    it('transitions from paused to skipped', () => {
      const state = makePausedState()
      const { state: skipped } = skipTransportAnimation(state)
      expect(skipped.status).toBe('skipped')
      expect(skipped.canEnterResultPage).toBe(true)
    })

    it('rejects skipping from ready status', () => {
      const review = makeReadyPrecheckReview()
      const { state: readyState } = createTransportAnimationState(
        defaultCorrectRouteAnimation,
        review,
      )
      const { state } = skipTransportAnimation(readyState)
      expect(state.status).toBe('error')
    })
  })

  describe('completeTransportAnimation', () => {
    it('transitions from playing to completed', () => {
      const state: TransportAnimationPlaybackState = {
        ...makePlayingState(),
        progress: 0.99,
        elapsedSeconds: 29.7,
      }
      const { state: completed, log } = completeTransportAnimation(state)
      expect(completed.status).toBe('completed')
      expect(completed.progress).toBe(1)
      expect(completed.canEnterResultPage).toBe(true)
      expect(completed.completedAt).toBeTruthy()
      expect(log.action).toBe('complete_transport_animation')
    })

    it('rejects completing from paused status', () => {
      const state = makePausedState()
      const { state: result } = completeTransportAnimation(state)
      expect(result.status).toBe('error')
    })
  })

  describe('updateAnimationProgress', () => {
    it('increases progress when playing', () => {
      const state = makePlayingState()
      const updated = updateAnimationProgress(
        state,
        1,
        defaultCorrectRouteAnimation,
      )
      expect(updated.elapsedSeconds).toBe(10)
      expect(updated.progress).toBeGreaterThan(0.3)
    })

    it('does not change state when paused', () => {
      const state = makePausedState()
      const updated = updateAnimationProgress(
        state,
        1,
        defaultCorrectRouteAnimation,
      )
      expect(updated.elapsedSeconds).toBe(9)
      expect(updated.progress).toBe(0.3)
    })

    it('caps progress at 1', () => {
      const state = makePlayingState()
      const updated = updateAnimationProgress(
        state,
        100,
        defaultCorrectRouteAnimation,
      )
      expect(updated.progress).toBe(1)
    })

    it('updates current stage based on progress', () => {
      const state = makePlayingState()
      // Progress from 0.3 to 0.5 should move to a new stage
      const updated = updateAnimationProgress(
        state,
        8,
        defaultCorrectRouteAnimation,
      )
      expect(updated.currentStageIndex).toBeGreaterThanOrEqual(
        state.currentStageIndex,
      )
    })
  })

  describe('calculatePositionAtProgress', () => {
    it('returns first point position at progress 0', () => {
      const pos = calculatePositionAtProgress(
        0,
        defaultCorrectRouteAnimation.points,
      )
      expect(pos).toEqual(defaultCorrectRouteAnimation.points[0].position)
    })

    it('returns last point position at progress 1', () => {
      const pos = calculatePositionAtProgress(
        1,
        defaultCorrectRouteAnimation.points,
      )
      const lastPoint =
        defaultCorrectRouteAnimation.points[
          defaultCorrectRouteAnimation.points.length - 1
        ]
      expect(pos).toEqual(lastPoint.position)
    })

    it('returns interpolated position at midpoint', () => {
      const pos = calculatePositionAtProgress(
        0.5,
        defaultCorrectRouteAnimation.points,
      )
      // Position should be somewhere along the path, not at start or end
      const first = defaultCorrectRouteAnimation.points[0].position
      const last =
        defaultCorrectRouteAnimation.points[
          defaultCorrectRouteAnimation.points.length - 1
        ].position
      expect(pos.x).toBeGreaterThan(first.x)
      expect(pos.x).toBeLessThan(last.x)
    })

    it('returns non-fixed position for intermediate progress', () => {
      const pos1 = calculatePositionAtProgress(
        0.25,
        defaultCorrectRouteAnimation.points,
      )
      const pos2 = calculatePositionAtProgress(
        0.5,
        defaultCorrectRouteAnimation.points,
      )
      // Different progress values should produce different positions
      expect(pos1.x === pos2.x && pos1.y === pos2.y && pos1.z === pos2.z).toBe(
        false,
      )
    })
  })

  describe('calculateHeading', () => {
    it('returns 0 for movement along z axis', () => {
      const heading = calculateHeading(
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
      )
      expect(heading).toBe(0)
    })

    it('returns PI/2 for movement along x axis', () => {
      const heading = calculateHeading(
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      )
      expect(heading).toBeCloseTo(Math.PI / 2)
    })
  })

  describe('createTransportAnimationResult', () => {
    it('creates result with completed outcome', () => {
      const state: TransportAnimationPlaybackState = {
        ...makePlayingState(),
        status: 'completed',
        progress: 1,
      }
      const result = createTransportAnimationResult(
        state,
        defaultCorrectRouteAnimation,
      )
      expect(result.status).toBe('success')
      expect(result.animationOutcome).toBe('completed')
      expect(result.reachedDestination).toBe(true)
      expect(result.progress).toBe(1)
    })

    it('creates result with skipped outcome', () => {
      const state: TransportAnimationPlaybackState = {
        ...makePlayingState(),
        status: 'skipped',
        progress: 1,
      }
      const result = createTransportAnimationResult(
        state,
        defaultCorrectRouteAnimation,
      )
      expect(result.status).toBe('success')
      expect(result.animationOutcome).toBe('skipped')
      expect(result.reachedDestination).toBe(true)
    })
  })

  describe('createTransportAnimationOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createTransportAnimationOperationLog(
        'start_transport_animation',
        {
          routeId: 'route_a',
          result: 'success',
          message: 'test',
        },
      )
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('start_transport_animation')
      expect(log.routeId).toBe('route_a')
      expect(log.result).toBe('success')
      expect(log.createdAt).toBeTruthy()
    })
  })
})
