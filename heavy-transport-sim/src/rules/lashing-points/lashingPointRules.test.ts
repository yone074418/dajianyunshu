import { describe, expect, it } from 'vitest'
import {
  createLashingPointCatalog,
  createLashingPointSelection,
  selectLashingPoint,
  unselectLashingPoint,
  toggleLashingPointSelection,
  validateSelectedLashingPoints,
  evaluateLashingPointContinueGate,
  isLashingPointHighlighted,
  getResolvedLashingPoints,
  getLashingPointById,
  createLashingPointOperationLog,
} from './lashingPointRules'
import type { LashingPointId } from '../../types/lashing-points'

describe('lashingPointRules', () => {
  describe('createLashingPointCatalog', () => {
    it('returns 4 points', () => {
      const catalog = createLashingPointCatalog()
      expect(catalog).toHaveLength(4)
    })

    it('has unique IDs', () => {
      const catalog = createLashingPointCatalog()
      const ids = catalog.map((p) => p.id)
      expect(new Set(ids).size).toBe(4)
    })

    it('has non-empty names', () => {
      const catalog = createLashingPointCatalog()
      for (const point of catalog) {
        expect(point.name.length).toBeGreaterThan(0)
      }
    })

    it('has all four expected IDs', () => {
      const catalog = createLashingPointCatalog()
      const ids = catalog.map((p) => p.id).sort()
      expect(ids).toEqual([
        'front_left',
        'front_right',
        'rear_left',
        'rear_right',
      ])
    })
  })

  describe('getLashingPointById', () => {
    it('returns front_left point', () => {
      const point = getLashingPointById('front_left')
      expect(point).toBeDefined()
      expect(point?.name).toBe('前左绑扎点')
    })

    it('returns rear_right point', () => {
      const point = getLashingPointById('rear_right')
      expect(point).toBeDefined()
      expect(point?.name).toBe('后右绑扎点')
    })
  })

  describe('createLashingPointSelection', () => {
    it('creates initial state with empty selection', () => {
      const state = createLashingPointSelection()
      expect(state.selectedPointIds).toEqual([])
      expect(state.status).toBe('not_started')
      expect(state.canContinue).toBe(false)
    })
  })

  describe('selectLashingPoint', () => {
    it('adds point to selectedPointIds', () => {
      const state = createLashingPointSelection()
      const { state: newState, accepted } = selectLashingPoint(
        state,
        'front_left',
      )
      expect(accepted).toBe(true)
      expect(newState.selectedPointIds).toContain('front_left')
    })

    it('sets highlighted on selected point', () => {
      const points = getResolvedLashingPoints(['front_left'])
      const frontLeft = points.find((p) => p.id === 'front_left')
      expect(frontLeft?.highlighted).toBe(true)
      expect(frontLeft?.selected).toBe(true)
    })

    it('rejects duplicate selection', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { accepted, reason } = selectLashingPoint(s1, 'front_left')
      expect(accepted).toBe(false)
      expect(reason).toContain('已经选择过')
    })

    it('does not add duplicate to selectedPointIds', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { state: s2 } = selectLashingPoint(s1, 'front_left')
      expect(
        s2.selectedPointIds.filter((id) => id === 'front_left'),
      ).toHaveLength(1)
    })

    it('rejects selection when 4 points already selected', () => {
      let state = createLashingPointSelection()
      state = selectLashingPoint(state, 'front_left').state
      state = selectLashingPoint(state, 'front_right').state
      state = selectLashingPoint(state, 'rear_left').state
      state = selectLashingPoint(state, 'rear_right').state
      const { accepted } = selectLashingPoint(state, 'front_left')
      expect(accepted).toBe(false)
    })
  })

  describe('unselectLashingPoint', () => {
    it('removes point from selectedPointIds', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { state: s2, accepted } = unselectLashingPoint(s1, 'front_left')
      expect(accepted).toBe(true)
      expect(s2.selectedPointIds).not.toContain('front_left')
    })

    it('removes highlight on unselected point', () => {
      const points1 = getResolvedLashingPoints(['front_left'])
      expect(points1.find((p) => p.id === 'front_left')?.highlighted).toBe(true)
      const points2 = getResolvedLashingPoints([])
      expect(points2.find((p) => p.id === 'front_left')?.highlighted).toBe(
        false,
      )
    })

    it('rejects unselecting non-selected point', () => {
      const state = createLashingPointSelection()
      const { accepted } = unselectLashingPoint(state, 'front_left')
      expect(accepted).toBe(false)
    })
  })

  describe('toggleLashingPointSelection', () => {
    it('selects when not selected', () => {
      const state = createLashingPointSelection()
      const { accepted } = toggleLashingPointSelection(state, 'front_left')
      expect(accepted).toBe(true)
    })

    it('unselects when already selected', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { accepted } = toggleLashingPointSelection(s1, 'front_left')
      expect(accepted).toBe(true)
    })
  })

  describe('validateSelectedLashingPoints', () => {
    it('validates empty selection', () => {
      const result = validateSelectedLashingPoints([])
      expect(result.valid).toBe(true)
    })

    it('validates 4 unique points', () => {
      const result = validateSelectedLashingPoints([
        'front_left',
        'front_right',
        'rear_left',
        'rear_right',
      ])
      expect(result.valid).toBe(true)
    })

    it('rejects duplicate points', () => {
      const result = validateSelectedLashingPoints(['front_left', 'front_left'])
      expect(result.valid).toBe(false)
      expect(result.errors.some((e) => e.includes('重复'))).toBe(true)
    })

    it('rejects more than 4 points', () => {
      const result = validateSelectedLashingPoints([
        'front_left',
        'front_right',
        'rear_left',
        'rear_right',
        'front_left',
      ])
      expect(result.valid).toBe(false)
    })
  })

  describe('evaluateLashingPointContinueGate', () => {
    it('blocks when preparation incomplete', () => {
      const state = createLashingPointSelection()
      const { canContinue, error } = evaluateLashingPointContinueGate(
        state,
        false,
      )
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('preparation_sequence_incomplete')
    })

    it('blocks when no points selected', () => {
      const state = createLashingPointSelection()
      const { canContinue, error } = evaluateLashingPointContinueGate(
        state,
        true,
      )
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('missing_points')
    })

    it('blocks when fewer than 4 points selected', () => {
      let state = createLashingPointSelection()
      state = selectLashingPoint(state, 'front_left').state
      state = selectLashingPoint(state, 'front_right').state
      const { canContinue, error, reason } = evaluateLashingPointContinueGate(
        state,
        true,
      )
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('missing_points')
      expect(reason).toContain('2')
    })

    it('blocks when duplicate points exist', () => {
      const state = {
        ...createLashingPointSelection(),
        selectedPointIds: [
          'front_left',
          'front_left',
          'rear_left',
          'rear_right',
        ] as LashingPointId[],
      }
      const { canContinue, error } = evaluateLashingPointContinueGate(
        state,
        true,
      )
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('duplicate_points')
    })

    it('allows continue with 4 unique points', () => {
      let state = createLashingPointSelection()
      state = selectLashingPoint(state, 'front_left').state
      state = selectLashingPoint(state, 'front_right').state
      state = selectLashingPoint(state, 'rear_left').state
      state = selectLashingPoint(state, 'rear_right').state
      const { canContinue, reason } = evaluateLashingPointContinueGate(
        state,
        true,
      )
      expect(canContinue).toBe(true)
      expect(reason).toContain('可以进入下一步')
    })

    it('returns missing count in reason', () => {
      let state = createLashingPointSelection()
      state = selectLashingPoint(state, 'front_left').state
      const { reason } = evaluateLashingPointContinueGate(state, true)
      expect(reason).toContain('3')
    })
  })

  describe('isLashingPointHighlighted', () => {
    it('returns true for selected point', () => {
      expect(isLashingPointHighlighted('front_left', ['front_left'])).toBe(true)
    })

    it('returns false for unselected point', () => {
      expect(isLashingPointHighlighted('front_left', ['rear_right'])).toBe(
        false,
      )
    })
  })

  describe('getResolvedLashingPoints', () => {
    it('returns 4 points', () => {
      const points = getResolvedLashingPoints([])
      expect(points).toHaveLength(4)
    })

    it('marks selected points', () => {
      const points = getResolvedLashingPoints(['front_left', 'rear_right'])
      const fl = points.find((p) => p.id === 'front_left')
      const rr = points.find((p) => p.id === 'rear_right')
      const fr = points.find((p) => p.id === 'front_right')
      expect(fl?.selected).toBe(true)
      expect(rr?.selected).toBe(true)
      expect(fr?.selected).toBe(false)
    })

    it('marks highlighted points', () => {
      const points = getResolvedLashingPoints(['front_left'])
      expect(points.find((p) => p.id === 'front_left')?.highlighted).toBe(true)
      expect(points.find((p) => p.id === 'front_right')?.highlighted).toBe(
        false,
      )
    })
  })

  describe('createLashingPointOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createLashingPointOperationLog('select_lashing_point', {
        pointId: 'front_left',
        result: 'success',
        message: 'Test',
      })
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('select_lashing_point')
      expect(log.pointId).toBe('front_left')
      expect(log.result).toBe('success')
      expect(log.message).toBe('Test')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('operation logging', () => {
    it('logs view action', () => {
      const log = createLashingPointOperationLog(
        'view_lashing_point_selection',
        {
          result: 'info',
          message: 'Viewed lashing point selection page',
        },
      )
      expect(log.action).toBe('view_lashing_point_selection')
      expect(log.result).toBe('info')
    })

    it('logs select action', () => {
      const state = createLashingPointSelection()
      const { log } = selectLashingPoint(state, 'front_left')
      expect(log.action).toBe('select_lashing_point')
      expect(log.result).toBe('success')
    })

    it('logs unselect action', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { log } = unselectLashingPoint(s1, 'front_left')
      expect(log.action).toBe('unselect_lashing_point')
      expect(log.result).toBe('success')
    })

    it('logs duplicate blocked action', () => {
      const state = createLashingPointSelection()
      const { state: s1 } = selectLashingPoint(state, 'front_left')
      const { log } = selectLashingPoint(s1, 'front_left')
      expect(log.action).toBe('duplicate_point_blocked')
      expect(log.result).toBe('blocked')
    })

    it('logs missing points continue blocked', () => {
      const state = createLashingPointSelection()
      const { log } = evaluateLashingPointContinueGate(state, true)
      expect(log.action).toBe('continue_blocked_missing_points')
      expect(log.result).toBe('blocked')
    })

    it('logs duplicate points continue blocked', () => {
      const state = {
        ...createLashingPointSelection(),
        selectedPointIds: ['front_left', 'front_left'] as LashingPointId[],
      }
      const { log } = evaluateLashingPointContinueGate(state, true)
      expect(log.action).toBe('continue_blocked_duplicate_points')
    })

    it('logs continue allowed', () => {
      let state = createLashingPointSelection()
      state = selectLashingPoint(state, 'front_left').state
      state = selectLashingPoint(state, 'front_right').state
      state = selectLashingPoint(state, 'rear_left').state
      state = selectLashingPoint(state, 'rear_right').state
      const { log } = evaluateLashingPointContinueGate(state, true)
      expect(log.action).toBe('continue_allowed')
      expect(log.result).toBe('success')
    })
  })
})
