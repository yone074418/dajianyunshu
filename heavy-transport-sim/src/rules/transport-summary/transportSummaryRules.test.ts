import { describe, expect, it } from 'vitest'
import {
  collectKeyResult,
  evaluateTransportReadiness,
  createTransportInputSummary,
  collectAllKeyResults,
  collectCompletedTransportKeyResults,
  createTransportSummaryOperationLog,
  validateTransportInputSummary,
  defaultKeyResultDefinitions,
} from './transportSummaryRules'
import type { TransportKeyResult } from '../../types/transport-summary'

describe('transportSummaryRules', () => {
  describe('defaultKeyResultDefinitions', () => {
    it('has 5 key result definitions', () => {
      expect(defaultKeyResultDefinitions).toHaveLength(5)
    })

    it('has unique ids', () => {
      const ids = defaultKeyResultDefinitions.map((d) => d.id)
      expect(new Set(ids).size).toBe(5)
    })

    it('covers all five required results', () => {
      const ids = defaultKeyResultDefinitions.map((d) => d.id).sort()
      expect(ids).toEqual([
        'cargo_loading',
        'lashing',
        'route_selection',
        'vehicle_group',
        'vehicle_selection',
      ])
    })
  })

  describe('collectKeyResult', () => {
    it('returns missing status when not exists', () => {
      const result = collectKeyResult('vehicle_selection')
      expect(result.exists).toBe(false)
      expect(result.passed).toBe(false)
      expect(result.status).toBe('missing')
    })

    it('returns pass status when all true', () => {
      const result = collectKeyResult('vehicle_selection', {
        exists: true,
        passed: true,
        traceable: true,
      })
      expect(result.status).toBe('pass')
    })

    it('returns fail status when not passed', () => {
      const result = collectKeyResult('vehicle_selection', {
        exists: true,
        passed: false,
        traceable: true,
      })
      expect(result.status).toBe('fail')
    })

    it('returns blocked status when not traceable', () => {
      const result = collectKeyResult('vehicle_selection', {
        exists: true,
        passed: true,
        traceable: false,
      })
      expect(result.status).toBe('blocked')
    })

    it('includes missingReason when not exists', () => {
      const result = collectKeyResult('route_selection')
      expect(result.missingReason).toBeTruthy()
    })

    it('includes failedReason when not passed', () => {
      const result = collectKeyResult('cargo_loading', {
        exists: true,
        passed: false,
      })
      expect(result.failedReason).toBeTruthy()
    })

    it('includes returnPath', () => {
      const result = collectKeyResult('vehicle_selection')
      expect(result.returnPath).toBeTruthy()
    })

    it('includes teachingNote', () => {
      const result = collectKeyResult('lashing')
      expect(result.teachingNote).toBeTruthy()
    })
  })

  describe('evaluateTransportReadiness', () => {
    const allPassed: TransportKeyResult[] = defaultKeyResultDefinitions.map(
      (def) =>
        collectKeyResult(def.id, {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: `record-${def.id}`,
        }),
    )

    it('allows transport when all results pass', () => {
      const { summary } = evaluateTransportReadiness(allPassed)
      expect(summary.canEnterTransport).toBe(true)
      expect(summary.status).toBe('ready')
      expect(summary.blockedReasons).toHaveLength(0)
    })

    it('blocks when vehicle_selection missing', () => {
      const results = allPassed.map((r) =>
        r.id === 'vehicle_selection'
          ? collectKeyResult('vehicle_selection')
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.resultId === 'vehicle_selection'),
      ).toBe(true)
    })

    it('blocks when route_selection missing', () => {
      const results = allPassed.map((r) =>
        r.id === 'route_selection' ? collectKeyResult('route_selection') : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.resultId === 'route_selection'),
      ).toBe(true)
    })

    it('blocks when vehicle_group missing', () => {
      const results = allPassed.map((r) =>
        r.id === 'vehicle_group' ? collectKeyResult('vehicle_group') : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.resultId === 'vehicle_group'),
      ).toBe(true)
    })

    it('blocks when cargo_loading missing', () => {
      const results = allPassed.map((r) =>
        r.id === 'cargo_loading' ? collectKeyResult('cargo_loading') : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.resultId === 'cargo_loading'),
      ).toBe(true)
    })

    it('blocks when lashing missing', () => {
      const results = allPassed.map((r) =>
        r.id === 'lashing' ? collectKeyResult('lashing') : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(summary.blockedReasons.some((b) => b.resultId === 'lashing')).toBe(
        true,
      )
    })

    it('blocks when vehicle_selection fails', () => {
      const results = allPassed.map((r) =>
        r.id === 'vehicle_selection'
          ? collectKeyResult('vehicle_selection', {
              exists: true,
              passed: false,
              traceable: true,
            })
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.code === 'failed_result'),
      ).toBe(true)
    })

    it('blocks when route_selection fails', () => {
      const results = allPassed.map((r) =>
        r.id === 'route_selection'
          ? collectKeyResult('route_selection', {
              exists: true,
              passed: false,
              traceable: true,
            })
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
    })

    it('blocks when cargo_loading fails', () => {
      const results = allPassed.map((r) =>
        r.id === 'cargo_loading'
          ? collectKeyResult('cargo_loading', {
              exists: true,
              passed: false,
              traceable: true,
            })
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
    })

    it('blocks when lashing fails', () => {
      const results = allPassed.map((r) =>
        r.id === 'lashing'
          ? collectKeyResult('lashing', {
              exists: true,
              passed: false,
              traceable: true,
            })
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
    })

    it('blocks when result not traceable', () => {
      const results = allPassed.map((r) =>
        r.id === 'vehicle_selection'
          ? collectKeyResult('vehicle_selection', {
              exists: true,
              passed: true,
              traceable: false,
            })
          : r,
      )
      const { summary } = evaluateTransportReadiness(results)
      expect(summary.canEnterTransport).toBe(false)
      expect(
        summary.blockedReasons.some((b) => b.code === 'untraceable_result'),
      ).toBe(true)
    })

    it('blockedReasons contains all missing items', () => {
      const results = [
        collectKeyResult('vehicle_selection'),
        collectKeyResult('route_selection'),
        collectKeyResult('vehicle_group', {
          exists: true,
          passed: true,
          traceable: true,
        }),
        collectKeyResult('cargo_loading'),
        collectKeyResult('lashing', {
          exists: true,
          passed: true,
          traceable: true,
        }),
      ]
      const { summary } = evaluateTransportReadiness(results)
      const missingReasons = summary.blockedReasons.filter(
        (b) => b.code === 'missing_result',
      )
      expect(missingReasons).toHaveLength(3)
    })

    it('blockedReasons contains all failed items', () => {
      const results = [
        collectKeyResult('vehicle_selection', {
          exists: true,
          passed: true,
          traceable: true,
        }),
        collectKeyResult('route_selection', {
          exists: true,
          passed: false,
          traceable: true,
        }),
        collectKeyResult('vehicle_group', {
          exists: true,
          passed: true,
          traceable: true,
        }),
        collectKeyResult('cargo_loading', {
          exists: true,
          passed: false,
          traceable: true,
        }),
        collectKeyResult('lashing', {
          exists: true,
          passed: true,
          traceable: true,
        }),
      ]
      const { summary } = evaluateTransportReadiness(results)
      const failedReasons = summary.blockedReasons.filter(
        (b) => b.code === 'failed_result',
      )
      expect(failedReasons).toHaveLength(2)
    })

    it('creates log on allowed', () => {
      const { log } = evaluateTransportReadiness(allPassed)
      expect(log.action).toBe('transport_entry_allowed')
      expect(log.result).toBe('success')
    })

    it('creates log on blocked', () => {
      const results = [collectKeyResult('vehicle_selection')]
      const { log } = evaluateTransportReadiness(results)
      expect(log.action).toBe('transport_entry_blocked')
      expect(log.result).toBe('blocked')
    })
  })

  describe('createTransportInputSummary', () => {
    it('creates summary with all results missing by default', () => {
      const summary = createTransportInputSummary()
      expect(summary.keyResults).toHaveLength(5)
      expect(summary.canEnterTransport).toBe(false)
    })

    it('creates summary with all results passing when overridden', () => {
      const summary = createTransportInputSummary({
        vehicle_selection: {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: 'v1',
        },
        route_selection: {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: 'r1',
        },
        vehicle_group: {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: 'g1',
        },
        cargo_loading: {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: 'c1',
        },
        lashing: {
          exists: true,
          passed: true,
          traceable: true,
          sourceRecordId: 'l1',
        },
      })
      expect(summary.canEnterTransport).toBe(true)
      expect(summary.status).toBe('ready')
    })
  })

  describe('collectAllKeyResults', () => {
    it('returns 5 results', () => {
      const results = collectAllKeyResults()
      expect(results).toHaveLength(5)
    })

    it('returns missing results by default', () => {
      const results = collectAllKeyResults()
      expect(results.every((r) => !r.exists)).toBe(true)
    })
  })

  describe('collectCompletedTransportKeyResults', () => {
    it('returns five traceable passed results from completed prior modules', () => {
      const results = collectCompletedTransportKeyResults()

      expect(results).toHaveLength(5)
      expect(results.every((r) => r.exists)).toBe(true)
      expect(results.every((r) => r.passed)).toBe(true)
      expect(results.every((r) => r.traceable)).toBe(true)
      expect(results.every((r) => r.sourceRecordId)).toBe(true)
    })
  })

  describe('createTransportSummaryOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createTransportSummaryOperationLog(
        'evaluate_transport_readiness',
        {
          result: 'success',
          message: 'Test',
        },
      )
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('evaluate_transport_readiness')
      expect(log.result).toBe('success')
      expect(log.message).toBe('Test')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('validateTransportInputSummary', () => {
    it('validates a correct summary', () => {
      const summary = createTransportInputSummary()
      const result = validateTransportInputSummary(summary)
      expect(result.valid).toBe(true)
    })

    it('rejects summary with duplicate ids', () => {
      const summary = {
        ...createTransportInputSummary(),
        keyResults: [
          collectKeyResult('vehicle_selection', {
            exists: true,
            passed: true,
            traceable: true,
          }),
          collectKeyResult('vehicle_selection', {
            exists: true,
            passed: true,
            traceable: true,
          }),
          collectKeyResult('vehicle_group', {
            exists: true,
            passed: true,
            traceable: true,
          }),
          collectKeyResult('cargo_loading', {
            exists: true,
            passed: true,
            traceable: true,
          }),
          collectKeyResult('lashing', {
            exists: true,
            passed: true,
            traceable: true,
          }),
        ],
      }
      const result = validateTransportInputSummary(summary)
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('duplicate'))).toBe(true)
    })

    it('rejects summary with wrong number of results', () => {
      const summary = {
        ...createTransportInputSummary(),
        keyResults: [collectKeyResult('vehicle_selection')],
      }
      const result = validateTransportInputSummary(summary)
      expect(result.valid).toBe(false)
    })

    it('rejects non-object input', () => {
      const result = validateTransportInputSummary(null)
      expect(result.valid).toBe(false)
    })
  })
})
