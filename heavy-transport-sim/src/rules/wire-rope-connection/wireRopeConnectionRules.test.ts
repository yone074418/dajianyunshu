import { describe, expect, it } from 'vitest'
import {
  calculateWireRopeVector,
  calculateWireRopeLength,
  calculateWireRopeAngleDeg,
  formatWireRopeAngle,
  createWireRopeConnection,
  removeWireRopeConnection,
  recalculateConnectionAngle,
  evaluateWireRopeConnectionState,
  createWireRopeConnectionState,
  getCargoEndpoints,
  getVehicleEndpoints,
  getAllAvailableEndpoints,
  createWireRopeConnectionOperationLog,
} from './wireRopeConnectionRules'
import type { WireRopeEndpoint } from '../../types/wire-rope-connection'

const cargoEndpoint: WireRopeEndpoint = {
  id: 'cargo_front_left',
  pointId: 'front_left',
  type: 'cargo_lashing_point',
  label: '前左绑扎点',
  position: { x: -1.5, y: 0.3, z: 3.0 },
}

const anchorEndpoint: WireRopeEndpoint = {
  id: 'vehicle_front_left_anchor',
  pointId: 'vehicle_front_left_anchor',
  type: 'vehicle_anchor_point',
  label: '车辆前左固定点',
  position: { x: -2.0, y: 0.0, z: 4.0 },
}

describe('wireRopeConnectionRules', () => {
  describe('getCargoEndpoints', () => {
    it('returns endpoints for selected points', () => {
      const endpoints = getCargoEndpoints(['front_left', 'rear_right'])
      expect(endpoints).toHaveLength(2)
      expect(endpoints[0].pointId).toBe('front_left')
      expect(endpoints[1].pointId).toBe('rear_right')
    })

    it('returns empty for no selection', () => {
      const endpoints = getCargoEndpoints([])
      expect(endpoints).toHaveLength(0)
    })

    it('returns cargo_lashing_point type', () => {
      const endpoints = getCargoEndpoints(['front_left'])
      expect(endpoints[0].type).toBe('cargo_lashing_point')
    })
  })

  describe('getVehicleEndpoints', () => {
    it('returns 4 anchor points', () => {
      const endpoints = getVehicleEndpoints()
      expect(endpoints).toHaveLength(4)
    })

    it('returns vehicle_anchor_point type', () => {
      const endpoints = getVehicleEndpoints()
      for (const ep of endpoints) {
        expect(ep.type).toBe('vehicle_anchor_point')
      }
    })
  })

  describe('getAllAvailableEndpoints', () => {
    it('returns cargo + vehicle endpoints', () => {
      const endpoints = getAllAvailableEndpoints(['front_left', 'rear_right'])
      expect(endpoints.length).toBe(6)
    })
  })

  describe('calculateWireRopeVector', () => {
    it('calculates vector from start to end', () => {
      const v = calculateWireRopeVector(cargoEndpoint, anchorEndpoint)
      expect(v.x).toBeCloseTo(-0.5)
      expect(v.y).toBeCloseTo(-0.3)
      expect(v.z).toBeCloseTo(1.0)
    })
  })

  describe('calculateWireRopeLength', () => {
    it('calculates length between two points', () => {
      const length = calculateWireRopeLength(cargoEndpoint, anchorEndpoint)
      expect(length).toBeGreaterThan(0)
      expect(isFinite(length)).toBe(true)
    })

    it('returns 0 for same point', () => {
      const length = calculateWireRopeLength(cargoEndpoint, cargoEndpoint)
      expect(length).toBe(0)
    })
  })

  describe('calculateWireRopeAngleDeg', () => {
    it('returns a finite angle for valid endpoints', () => {
      const angle = calculateWireRopeAngleDeg(cargoEndpoint, anchorEndpoint)
      expect(isFinite(angle)).toBe(true)
      expect(angle).toBeGreaterThanOrEqual(0)
      expect(angle).toBeLessThanOrEqual(180)
    })

    it('returns NaN for same point', () => {
      const angle = calculateWireRopeAngleDeg(cargoEndpoint, cargoEndpoint)
      expect(isNaN(angle)).toBe(true)
    })

    it('angle changes when endpoint position changes', () => {
      const angle1 = calculateWireRopeAngleDeg(cargoEndpoint, anchorEndpoint)
      const movedEndpoint = {
        ...anchorEndpoint,
        position: { x: -2.0, y: 2.0, z: 4.0 },
      }
      const angle2 = calculateWireRopeAngleDeg(cargoEndpoint, movedEndpoint)
      expect(angle1).not.toBe(angle2)
    })

    it('uses deck_horizontal_plane by default', () => {
      const angle = calculateWireRopeAngleDeg(cargoEndpoint, anchorEndpoint)
      expect(isFinite(angle)).toBe(true)
    })

    it('supports vehicle_longitudinal_axis reference', () => {
      const angle = calculateWireRopeAngleDeg(
        cargoEndpoint,
        anchorEndpoint,
        'vehicle_longitudinal_axis',
      )
      expect(isFinite(angle)).toBe(true)
    })
  })

  describe('formatWireRopeAngle', () => {
    it('formats angle with degree symbol', () => {
      const formatted = formatWireRopeAngle(45.123)
      expect(formatted).toContain('°')
      expect(formatted).toContain('45.1')
    })

    it('handles NaN', () => {
      const formatted = formatWireRopeAngle(NaN)
      expect(formatted).toBe('角度计算失败')
    })

    it('handles Infinity', () => {
      const formatted = formatWireRopeAngle(Infinity)
      expect(formatted).toBe('角度计算失败')
    })
  })

  describe('createWireRopeConnection', () => {
    it('creates connection with valid endpoints', () => {
      const { connection, error } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      expect(connection).not.toBeNull()
      expect(error).toBeUndefined()
      expect(connection?.startEndpoint.id).toBe(cargoEndpoint.id)
      expect(connection?.endEndpoint.id).toBe(anchorEndpoint.id)
    })

    it('sets angleDeg to finite value', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      expect(isFinite(connection!.angleDeg)).toBe(true)
    })

    it('sets wireRopeToolId to steel_wire_rope', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      expect(connection!.wireRopeToolId).toBe('steel_wire_rope')
    })

    it('blocks when start endpoint is missing', () => {
      const { connection, error } = createWireRopeConnection(
        null as unknown as WireRopeEndpoint,
        anchorEndpoint,
      )
      expect(connection).toBeNull()
      expect(error?.code).toBe('missing_start_endpoint')
    })

    it('blocks when end endpoint is missing', () => {
      const { connection, error } = createWireRopeConnection(
        cargoEndpoint,
        null as unknown as WireRopeEndpoint,
      )
      expect(connection).toBeNull()
      expect(error?.code).toBe('missing_end_endpoint')
    })

    it('blocks when start and end are the same', () => {
      const { connection, error } = createWireRopeConnection(
        cargoEndpoint,
        cargoEndpoint,
      )
      expect(connection).toBeNull()
      expect(error?.code).toBe('same_endpoint')
    })

    it('blocks when same pointId and type', () => {
      const ep1 = { ...cargoEndpoint, id: 'a' }
      const ep2 = { ...cargoEndpoint, id: 'b' }
      const { connection, error } = createWireRopeConnection(ep1, ep2)
      expect(connection).toBeNull()
      expect(error?.code).toBe('same_endpoint')
    })

    it('creates log on success', () => {
      const { log } = createWireRopeConnection(cargoEndpoint, anchorEndpoint)
      expect(log.action).toBe('create_wire_rope_connection')
      expect(log.result).toBe('success')
    })

    it('creates log on blocked', () => {
      const { log } = createWireRopeConnection(
        null as unknown as WireRopeEndpoint,
        anchorEndpoint,
      )
      expect(log.action).toBe('connection_blocked')
      expect(log.result).toBe('blocked')
    })
  })

  describe('removeWireRopeConnection', () => {
    it('removes connection by id', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const connections = [connection!]
      const { connections: remaining, removed } = removeWireRopeConnection(
        connections,
        connection!.id,
      )
      expect(removed).toBe(true)
      expect(remaining).toHaveLength(0)
    })

    it('returns false for non-existent id', () => {
      const { removed } = removeWireRopeConnection([], 'non-existent')
      expect(removed).toBe(false)
    })

    it('creates log on remove', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const { log } = removeWireRopeConnection([connection!], connection!.id)
      expect(log.action).toBe('remove_wire_rope_connection')
      expect(log.result).toBe('success')
    })
  })

  describe('recalculateConnectionAngle', () => {
    it('recalculates angle', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const { connection: updated, changed } = recalculateConnectionAngle(
        connection!,
      )
      expect(isFinite(updated.angleDeg)).toBe(true)
      expect(changed).toBe(false)
    })

    it('detects angle change when endpoint moved', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const movedConnection = {
        ...connection!,
        endEndpoint: {
          ...anchorEndpoint,
          position: { x: -2.0, y: 3.0, z: 4.0 },
        },
      }
      const { changed } = recalculateConnectionAngle(movedConnection)
      expect(changed).toBe(true)
    })

    it('creates log', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const { log } = recalculateConnectionAngle(connection!)
      expect(log.action).toBe('angle_recalculated')
    })
  })

  describe('evaluateWireRopeConnectionState', () => {
    it('blocks when no lashing points selected', () => {
      const { canContinue, error } = evaluateWireRopeConnectionState([], [])
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('missing_lashing_points')
    })

    it('blocks when no connections', () => {
      const { canContinue, error } = evaluateWireRopeConnectionState(
        [],
        ['front_left', 'front_right', 'rear_left', 'rear_right'],
      )
      expect(canContinue).toBe(false)
      expect(error?.code).toBe('cannot_continue')
    })

    it('allows with valid connection', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const { canContinue } = evaluateWireRopeConnectionState(
        [connection!],
        ['front_left', 'front_right', 'rear_left', 'rear_right'],
      )
      expect(canContinue).toBe(true)
    })

    it('returns reason text', () => {
      const { connection } = createWireRopeConnection(
        cargoEndpoint,
        anchorEndpoint,
      )
      const { reason } = evaluateWireRopeConnectionState(
        [connection!],
        ['front_left', 'front_right', 'rear_left', 'rear_right'],
      )
      expect(reason).toContain('Day89')
    })
  })

  describe('createWireRopeConnectionState', () => {
    it('creates initial state', () => {
      const state = createWireRopeConnectionState()
      expect(state.connections).toEqual([])
      expect(state.canContinueToAngleRule).toBe(false)
    })

    it('includes endpoints for selected points', () => {
      const state = createWireRopeConnectionState(['front_left', 'rear_right'])
      expect(state.availableEndpoints.length).toBeGreaterThan(0)
    })
  })

  describe('createWireRopeConnectionOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createWireRopeConnectionOperationLog(
        'create_wire_rope_connection',
        {
          result: 'success',
          message: 'Test',
        },
      )
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('create_wire_rope_connection')
      expect(log.result).toBe('success')
      expect(log.message).toBe('Test')
      expect(log.createdAt).toBeTruthy()
    })
  })
})
