import type {
  WireRopeEndpoint,
  WireRopeConnection,
  WireRopeConnectionState,
  WireRopeConnectionError,
  WireRopeConnectionOperationLog,
  WireRopeAngleReference,
} from '../../types/wire-rope-connection'
import type { LashingPointId } from '../../types/lashing-points'
import { defaultLashingPointCatalog } from '../../data/lashing-points/defaultLashingPointCatalog'
import { defaultVehicleAnchorPoints } from '../../data/wire-rope-connection/defaultVehicleAnchors'

const now = () => new Date().toISOString()

export function getCargoEndpoints(
  selectedPointIds: LashingPointId[],
): WireRopeEndpoint[] {
  const endpoints: WireRopeEndpoint[] = []
  for (const pointId of selectedPointIds) {
    const point = defaultLashingPointCatalog.find((p) => p.id === pointId)
    if (point) {
      endpoints.push({
        id: `cargo_${point.id}`,
        pointId: point.id,
        type: 'cargo_lashing_point',
        label: point.name,
        position: { ...point.position },
      })
    }
  }
  return endpoints
}

export function getVehicleEndpoints(): WireRopeEndpoint[] {
  return defaultVehicleAnchorPoints.map((ap) => ({ ...ap }))
}

export function getAllAvailableEndpoints(
  selectedPointIds: LashingPointId[],
): WireRopeEndpoint[] {
  return [...getCargoEndpoints(selectedPointIds), ...getVehicleEndpoints()]
}

export function calculateWireRopeVector(
  start: WireRopeEndpoint,
  end: WireRopeEndpoint,
): { x: number; y: number; z: number } {
  return {
    x: end.position.x - start.position.x,
    y: end.position.y - start.position.y,
    z: end.position.z - start.position.z,
  }
}

export function calculateWireRopeLength(
  start: WireRopeEndpoint,
  end: WireRopeEndpoint,
): number {
  const v = calculateWireRopeVector(start, end)
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
}

export function calculateWireRopeAngleDeg(
  start: WireRopeEndpoint,
  end: WireRopeEndpoint,
  reference: WireRopeAngleReference = 'deck_horizontal_plane',
): number {
  const v = calculateWireRopeVector(start, end)
  const length = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)

  if (length === 0 || !isFinite(length)) {
    return NaN
  }

  if (reference === 'deck_horizontal_plane') {
    const horizontalLength = Math.sqrt(v.x * v.x + v.z * v.z)
    const verticalLength = Math.abs(v.y)
    return (Math.atan2(verticalLength, horizontalLength) * 180) / Math.PI
  }

  if (reference === 'vehicle_longitudinal_axis') {
    const projectedLength = Math.sqrt(v.x * v.x + v.z * v.z)
    return (Math.atan2(Math.abs(v.y), projectedLength) * 180) / Math.PI
  }

  const horizontalLength = Math.sqrt(v.x * v.x + v.z * v.z)
  const verticalLength = Math.abs(v.y)
  return (Math.atan2(verticalLength, horizontalLength) * 180) / Math.PI
}

export function formatWireRopeAngle(angleDeg: number): string {
  if (!isFinite(angleDeg) || isNaN(angleDeg)) {
    return '角度计算失败'
  }
  return `${angleDeg.toFixed(1)}°`
}

export function createWireRopeConnection(
  startEndpoint: WireRopeEndpoint,
  endEndpoint: WireRopeEndpoint,
  angleReference: WireRopeAngleReference = 'deck_horizontal_plane',
): {
  connection: WireRopeConnection | null
  error?: WireRopeConnectionError
  log: WireRopeConnectionOperationLog
} {
  if (!startEndpoint) {
    return {
      connection: null,
      error: {
        code: 'missing_start_endpoint',
        message: '请选择钢丝绳起点。',
        createdAt: now(),
      },
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        result: 'blocked',
        message: '缺少起点，无法创建连接。',
      }),
    }
  }

  if (!endEndpoint) {
    return {
      connection: null,
      error: {
        code: 'missing_end_endpoint',
        message: '请选择钢丝绳终点。',
        createdAt: now(),
      },
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        result: 'blocked',
        message: '缺少终点，无法创建连接。',
      }),
    }
  }

  if (startEndpoint.id === endEndpoint.id) {
    return {
      connection: null,
      error: {
        code: 'same_endpoint',
        message: '起点和终点不能相同，请选择不同的点位。',
        createdAt: now(),
      },
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        result: 'blocked',
        message: '起点和终点相同，无法创建连接。',
      }),
    }
  }

  if (
    startEndpoint.pointId === endEndpoint.pointId &&
    startEndpoint.type === endEndpoint.type
  ) {
    return {
      connection: null,
      error: {
        code: 'same_endpoint',
        message: '起点和终点不能相同，请选择不同的点位。',
        createdAt: now(),
      },
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        result: 'blocked',
        message: '起点和终点相同，无法创建连接。',
      }),
    }
  }

  const angleDeg = calculateWireRopeAngleDeg(
    startEndpoint,
    endEndpoint,
    angleReference,
  )

  if (!isFinite(angleDeg) || isNaN(angleDeg)) {
    return {
      connection: null,
      error: {
        code: 'angle_calculation_failed',
        message: '夹角计算失败，请检查点位坐标。',
        createdAt: now(),
      },
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        result: 'failed',
        message: '夹角计算失败。',
      }),
    }
  }

  const timestamp = now()
  const connection: WireRopeConnection = {
    id: `wire-rope-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    wireRopeToolId: 'steel_wire_rope',
    startEndpoint: { ...startEndpoint },
    endEndpoint: { ...endEndpoint },
    angleDeg,
    angleReference,
    status: 'connected',
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  return {
    connection,
    log: createWireRopeConnectionOperationLog('create_wire_rope_connection', {
      connectionId: connection.id,
      result: 'success',
      message: `已创建钢丝绳连接：${startEndpoint.label} → ${endEndpoint.label}，夹角 ${formatWireRopeAngle(angleDeg)}`,
      afterValue: JSON.stringify({
        start: startEndpoint.label,
        end: endEndpoint.label,
        angle: angleDeg,
      }),
    }),
  }
}

export function removeWireRopeConnection(
  connections: WireRopeConnection[],
  connectionId: string,
): {
  connections: WireRopeConnection[]
  removed: boolean
  log: WireRopeConnectionOperationLog
} {
  const target = connections.find((c) => c.id === connectionId)
  if (!target) {
    return {
      connections,
      removed: false,
      log: createWireRopeConnectionOperationLog('connection_blocked', {
        connectionId,
        result: 'failed',
        message: '未找到指定连接。',
      }),
    }
  }

  return {
    connections: connections.filter((c) => c.id !== connectionId),
    removed: true,
    log: createWireRopeConnectionOperationLog('remove_wire_rope_connection', {
      connectionId,
      result: 'success',
      message: `已取消钢丝绳连接：${target.startEndpoint.label} → ${target.endEndpoint.label}`,
      beforeValue: JSON.stringify({
        start: target.startEndpoint.label,
        end: target.endEndpoint.label,
      }),
    }),
  }
}

export function recalculateConnectionAngle(connection: WireRopeConnection): {
  connection: WireRopeConnection
  changed: boolean
  log: WireRopeConnectionOperationLog
} {
  const newAngle = calculateWireRopeAngleDeg(
    connection.startEndpoint,
    connection.endEndpoint,
    connection.angleReference,
  )

  const changed = Math.abs(newAngle - connection.angleDeg) > 0.01
  const timestamp = now()

  return {
    connection: {
      ...connection,
      angleDeg: newAngle,
      status: changed ? 'angle_updated' : connection.status,
      updatedAt: timestamp,
    },
    changed,
    log: createWireRopeConnectionOperationLog('angle_recalculated', {
      connectionId: connection.id,
      result: 'success',
      message: `夹角重新计算：${formatWireRopeAngle(newAngle)}`,
      beforeValue: String(connection.angleDeg),
      afterValue: String(newAngle),
    }),
  }
}

export function evaluateWireRopeConnectionState(
  connections: WireRopeConnection[],
  selectedPointIds: LashingPointId[],
): {
  canContinue: boolean
  error?: WireRopeConnectionError
  reason: string
} {
  if (selectedPointIds.length < 4) {
    return {
      canContinue: false,
      error: {
        code: 'missing_lashing_points',
        message: '请先完成四个绑扎点选择。',
        createdAt: now(),
      },
      reason: '请先完成四个绑扎点选择。',
    }
  }

  if (connections.length === 0) {
    return {
      canContinue: false,
      error: {
        code: 'cannot_continue',
        message: '请至少创建一根钢丝绳连接。',
        createdAt: now(),
      },
      reason: '请至少创建一根钢丝绳连接。',
    }
  }

  const allConnected = connections.every((c) => c.status === 'connected')
  if (!allConnected) {
    return {
      canContinue: false,
      error: {
        code: 'cannot_continue',
        message: '存在未完成的连接，请检查。',
        createdAt: now(),
      },
      reason: '存在未完成的连接，请检查。',
    }
  }

  return {
    canContinue: true,
    reason: '钢丝绳连接已完成，可以进入夹角规则判定（Day89）。',
  }
}

export function createWireRopeConnectionState(
  selectedPointIds: LashingPointId[] = [],
): WireRopeConnectionState {
  const timestamp = now()
  return {
    id: `wire-rope-state-${Date.now()}`,
    selectedLashingPointIds: [...selectedPointIds],
    availableEndpoints: getAllAvailableEndpoints(selectedPointIds),
    connections: [],
    canContinueToAngleRule: false,
    updatedAt: timestamp,
    createdAt: timestamp,
  }
}

export function createWireRopeConnectionOperationLog(
  action: WireRopeConnectionOperationLog['action'],
  opts: {
    connectionId?: string
    result: WireRopeConnectionOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): WireRopeConnectionOperationLog {
  return {
    id: `wire-rope-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    connectionId: opts.connectionId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}
