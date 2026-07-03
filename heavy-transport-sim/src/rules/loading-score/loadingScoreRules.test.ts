import { describe, expect, it } from 'vitest'
import type {
  LoadingStepLogEvent,
  LoadingStepScoreInput,
  LoadingStepScoringConfig,
} from '../../types/loading-score'
import {
  calculateDuration,
  calculateLoadingStepScore,
  countEventsByType,
  createLoadingScoreOperationLog,
  DEFAULT_SCORING_CONFIG,
  extractFinalCargoPosition,
  formatDuration,
  validateLoadingScoreInput,
} from './loadingScoreRules'

function makeConfig(
  overrides?: Partial<LoadingStepScoringConfig>,
): LoadingStepScoringConfig {
  return { ...DEFAULT_SCORING_CONFIG, ...overrides }
}

function makeLog(
  eventType: LoadingStepLogEvent['eventType'],
  overrides?: Partial<LoadingStepLogEvent>,
): LoadingStepLogEvent {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eventType,
    eventTime: new Date().toISOString(),
    stepId: 'cargo_loading',
    actionLabel: eventType,
    result: 'success',
    message: `${eventType} event`,
    ...overrides,
  }
}

function makeInput(
  logs: LoadingStepLogEvent[],
  configOverrides?: Partial<LoadingStepScoringConfig>,
  finalStateOverrides?: Partial<LoadingStepScoreInput['finalState']>,
): LoadingStepScoreInput {
  return {
    attemptId: 'attempt-001',
    logs,
    finalState: {
      finalCargoPosition: { x: 0, y: 0, z: 0 },
      toleranceStatus: 'pass',
      canContinue: true,
      ...finalStateOverrides,
    },
    scoringConfig: makeConfig(configOverrides),
    source: 'loading_step_logs',
  }
}

function makeCompleteLogs(): LoadingStepLogEvent[] {
  const t0 = new Date()
  const t1 = new Date(t0.getTime() + 5000)
  const t2 = new Date(t0.getTime() + 10000)
  return [
    makeLog('loading_step_started', {
      id: 'start-1',
      eventTime: t0.toISOString(),
    }),
    makeLog('cargo_move_success', {
      id: 'move-1',
      eventTime: t1.toISOString(),
      cargoPosition: { x: 1, y: 0, z: 0 },
    }),
    makeLog('loading_step_completed', {
      id: 'end-1',
      eventTime: t2.toISOString(),
    }),
  ]
}

describe('validateLoadingScoreInput', () => {
  it('accepts valid input', () => {
    const input = makeInput(makeCompleteLogs())
    const result = validateLoadingScoreInput(input)
    expect(result.success).toBe(true)
  })

  it('rejects input with invalid config', () => {
    const input = makeInput(makeCompleteLogs(), { baseScore: NaN })
    const result = validateLoadingScoreInput(input)
    expect(result.success).toBe(false)
  })
})

describe('countEventsByType', () => {
  it('counts reset events', () => {
    const logs = [
      makeLog('reset_loading_step'),
      makeLog('reset_loading_step'),
      makeLog('cargo_move_success'),
    ]
    expect(countEventsByType(logs, 'reset_loading_step')).toBe(2)
  })

  it('counts undo events', () => {
    const logs = [makeLog('undo_last_action'), makeLog('cargo_move_success')]
    expect(countEventsByType(logs, 'undo_last_action')).toBe(1)
  })

  it('counts out of bounds errors', () => {
    const logs = [
      makeLog('cargo_move_blocked_out_of_bounds'),
      makeLog('cargo_move_blocked_out_of_bounds'),
      makeLog('cargo_move_blocked_out_of_bounds'),
    ]
    expect(countEventsByType(logs, 'cargo_move_blocked_out_of_bounds')).toBe(3)
  })

  it('counts collision errors', () => {
    const logs = [makeLog('cargo_move_blocked_collision')]
    expect(countEventsByType(logs, 'cargo_move_blocked_collision')).toBe(1)
  })

  it('counts tolerance fail events', () => {
    const logs = [
      makeLog('placement_tolerance_failed'),
      makeLog('placement_tolerance_failed'),
    ]
    expect(countEventsByType(logs, 'placement_tolerance_failed')).toBe(2)
  })

  it('counts recovery events', () => {
    const logs = [makeLog('recover_from_error')]
    expect(countEventsByType(logs, 'recover_from_error')).toBe(1)
  })
})

describe('calculateDuration', () => {
  it('calculates duration with start and end events', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() + 120000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('loading_step_completed', {
        id: 'end',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateDuration(logs)
    expect(result.durationSeconds).toBe(120)
    expect(result.isInProgress).toBe(false)
  })

  it('returns null when no start event', () => {
    const logs = [makeLog('cargo_move_success')]
    const result = calculateDuration(logs)
    expect(result.durationSeconds).toBeNull()
  })

  it('marks as in progress when no end event', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() + 30000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('cargo_move_success', {
        id: 'move',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateDuration(logs)
    expect(result.durationSeconds).toBe(30)
    expect(result.isInProgress).toBe(true)
  })

  it('returns null when end is before start', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() - 10000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('loading_step_completed', {
        id: 'end',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateDuration(logs)
    expect(result.durationSeconds).toBeNull()
  })
})

describe('extractFinalCargoPosition', () => {
  it('returns input final position when provided', () => {
    const pos = extractFinalCargoPosition([], { x: 5, y: 0, z: 3 })
    expect(pos).toEqual({ x: 5, y: 0, z: 3 })
  })

  it('returns position from final_position_confirmed log', () => {
    const logs = [
      makeLog('final_position_confirmed', {
        cargoPosition: { x: 2, y: 0, z: 1 },
      }),
    ]
    const pos = extractFinalCargoPosition(logs)
    expect(pos).toEqual({ x: 2, y: 0, z: 1 })
  })

  it('returns position from last successful move', () => {
    const logs = [
      makeLog('cargo_move_success', {
        cargoPosition: { x: 1, y: 0, z: 0 },
      }),
      makeLog('cargo_move_success', {
        cargoPosition: { x: 3, y: 0, z: 2 },
      }),
    ]
    const pos = extractFinalCargoPosition(logs)
    expect(pos).toEqual({ x: 3, y: 0, z: 2 })
  })

  it('returns undefined when no position available', () => {
    const pos = extractFinalCargoPosition([makeLog('loading_step_started')])
    expect(pos).toBeUndefined()
  })
})

describe('calculateLoadingStepScore', () => {
  it('scores a perfect run at baseScore', () => {
    const result = calculateLoadingStepScore(makeInput(makeCompleteLogs()))
    expect(result.status).toBe('scored')
    expect(result.totalScore).toBe(100)
    expect(result.durationSeconds).toBeGreaterThanOrEqual(0)
  })

  it('returns incomplete when no start log', () => {
    const logs = [makeLog('cargo_move_success')]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.status).toBe('incomplete')
  })

  it('returns incomplete when no final position in state or logs', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() + 5000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('loading_step_completed', {
        id: 'end',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateLoadingStepScore(
      makeInput(logs, {}, { finalCargoPosition: undefined }),
    )
    expect(result.status).toBe('incomplete')
  })

  it('returns invalid when end before start', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() - 10000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('loading_step_completed', {
        id: 'end',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.status).toBe('invalid')
  })

  it('deducts overtime penalty', () => {
    const t0 = new Date()
    const t1 = new Date(t0.getTime() + 700000)
    const logs = [
      makeLog('loading_step_started', {
        id: 'start',
        eventTime: t0.toISOString(),
      }),
      makeLog('loading_step_completed', {
        id: 'end',
        eventTime: t1.toISOString(),
      }),
    ]
    const result = calculateLoadingStepScore(
      makeInput(logs, { timeLimitSeconds: 600 }),
    )
    expect(result.totalScore).toBe(95)
    expect(result.traceItems.some((t) => t.category === 'time')).toBe(true)
  })

  it('deducts reset penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('reset_loading_step', { id: 'reset-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(95)
    expect(result.resetCount).toBe(1)
  })

  it('deducts undo penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('undo_last_action', { id: 'undo-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(98)
    expect(result.undoCount).toBe(1)
  })

  it('deducts out of bounds error penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('cargo_move_blocked_out_of_bounds', { id: 'oob-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(95)
    expect(result.outOfBoundsErrorCount).toBe(1)
  })

  it('deducts collision error penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('cargo_move_blocked_collision', { id: 'col-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(92)
    expect(result.collisionErrorCount).toBe(1)
  })

  it('deducts tolerance fail penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('placement_tolerance_failed', { id: 'tf-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(90)
    expect(result.toleranceFailCount).toBe(1)
  })

  it('deducts recovery penalty', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('recover_from_error', { id: 'rec-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBe(97)
    expect(result.recoveryCount).toBe(1)
  })

  it('does not go below minScore', () => {
    const logs = [
      ...makeCompleteLogs(),
      ...Array.from({ length: 50 }, (_, i) =>
        makeLog('reset_loading_step', { id: `reset-${i}` }),
      ),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    expect(result.totalScore).toBeGreaterThanOrEqual(0)
  })

  it('does not go above maxScore', () => {
    const result = calculateLoadingStepScore(
      makeInput(makeCompleteLogs(), { baseScore: 200, maxScore: 100 }),
    )
    expect(result.totalScore).toBeLessThanOrEqual(100)
  })

  it('each trace item has evidence', () => {
    const logs = [
      ...makeCompleteLogs(),
      makeLog('reset_loading_step', { id: 'reset-1' }),
    ]
    const result = calculateLoadingStepScore(makeInput(logs))
    for (const item of result.traceItems) {
      expect(item.evidenceText).toBeTruthy()
    }
  })

  it('final position is in result', () => {
    const result = calculateLoadingStepScore(makeInput(makeCompleteLogs()))
    expect(result.finalCargoPosition).toEqual({ x: 0, y: 0, z: 0 })
  })
})

describe('formatDuration', () => {
  it('formats seconds only', () => {
    expect(formatDuration(45)).toBe('0:45')
  })

  it('formats minutes and seconds', () => {
    expect(formatDuration(125)).toBe('2:05')
  })

  it('formats zero', () => {
    expect(formatDuration(0)).toBe('0:00')
  })
})

describe('createLoadingScoreOperationLog', () => {
  it('creates a log with correct fields', () => {
    const log = createLoadingScoreOperationLog(
      'calculate_loading_score',
      'attempt-001',
      'scored',
      'Score calculated',
    )
    expect(log.action).toBe('calculate_loading_score')
    expect(log.attemptId).toBe('attempt-001')
    expect(log.resultStatus).toBe('scored')
    expect(log.id).toBeTruthy()
    expect(log.createdAt).toBeTruthy()
  })
})
