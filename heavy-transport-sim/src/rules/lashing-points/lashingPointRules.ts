import type {
  LashingPointId,
  LashingPoint,
  LashingPointSelectionState,
  LashingPointSelectionError,
  LashingPointOperationLog,
} from '../../types/lashing-points'
import { defaultLashingPointCatalog } from '../../data/lashing-points/defaultLashingPointCatalog'

const now = () => new Date().toISOString()

export function getLashingPointById(
  pointId: LashingPointId,
): LashingPoint | undefined {
  return defaultLashingPointCatalog.find((p) => p.id === pointId)
}

export function createLashingPointCatalog(): LashingPoint[] {
  return defaultLashingPointCatalog.map((p) => ({ ...p }))
}

export function createLashingPointSelection(): LashingPointSelectionState {
  const timestamp = now()
  return {
    id: `lashing-point-selection-${Date.now()}`,
    selectedPointIds: [],
    status: 'not_started',
    canContinue: false,
    updatedAt: timestamp,
    createdAt: timestamp,
  }
}

export function selectLashingPoint(
  state: LashingPointSelectionState,
  pointId: LashingPointId,
): {
  state: LashingPointSelectionState
  log: LashingPointOperationLog
  accepted: boolean
  reason: string
} {
  const point = getLashingPointById(pointId)
  if (!point) {
    return {
      state,
      log: createLashingPointOperationLog('duplicate_point_blocked', {
        pointId,
        result: 'failed',
        message: `未知绑扎点: ${pointId}`,
      }),
      accepted: false,
      reason: `未知绑扎点: ${pointId}`,
    }
  }

  if (!point.selectable) {
    return {
      state,
      log: createLashingPointOperationLog('duplicate_point_blocked', {
        pointId,
        result: 'blocked',
        message: `绑扎点"${point.name}"当前不可选择。`,
      }),
      accepted: false,
      reason: `绑扎点"${point.name}"当前不可选择。`,
    }
  }

  if (state.selectedPointIds.includes(pointId)) {
    return {
      state,
      log: createLashingPointOperationLog('duplicate_point_blocked', {
        pointId,
        result: 'blocked',
        message: `绑扎点"${point.name}"已经选择过，请选择另一个点。`,
      }),
      accepted: false,
      reason: `绑扎点"${point.name}"已经选择过，请选择另一个点。`,
    }
  }

  if (state.selectedPointIds.length >= 4) {
    return {
      state,
      log: createLashingPointOperationLog('duplicate_point_blocked', {
        pointId,
        result: 'blocked',
        message: '已选择 4 个绑扎点，不能再选择更多。',
      }),
      accepted: false,
      reason: '已选择 4 个绑扎点，不能再选择更多。',
    }
  }

  const newSelected = [...state.selectedPointIds, pointId]
  const timestamp = now()
  const validation = validateSelectedLashingPoints(newSelected)
  const newStatus = !validation.valid
    ? 'duplicate'
    : newSelected.length === 4
      ? 'ready'
      : 'selecting'

  const newState: LashingPointSelectionState = {
    ...state,
    selectedPointIds: newSelected,
    activePointId: pointId,
    status: newStatus,
    canContinue: validation.valid && newSelected.length === 4,
    lastError: undefined,
    updatedAt: timestamp,
  }

  return {
    state: newState,
    log: createLashingPointOperationLog('select_lashing_point', {
      pointId,
      result: 'success',
      message: `已选择绑扎点：${point.name}`,
      beforeValue: JSON.stringify(state.selectedPointIds),
      afterValue: JSON.stringify(newSelected),
    }),
    accepted: true,
    reason: `已选择绑扎点：${point.name}`,
  }
}

export function unselectLashingPoint(
  state: LashingPointSelectionState,
  pointId: LashingPointId,
): {
  state: LashingPointSelectionState
  log: LashingPointOperationLog
  accepted: boolean
  reason: string
} {
  if (!state.selectedPointIds.includes(pointId)) {
    const point = getLashingPointById(pointId)
    return {
      state,
      log: createLashingPointOperationLog('unselect_lashing_point', {
        pointId,
        result: 'info',
        message: `绑扎点"${point?.name ?? pointId}"当前未选择。`,
      }),
      accepted: false,
      reason: `绑扎点"${point?.name ?? pointId}"当前未选择。`,
    }
  }

  const point = getLashingPointById(pointId)
  const newSelected = state.selectedPointIds.filter((id) => id !== pointId)
  const timestamp = now()
  const newStatus = newSelected.length === 0 ? 'not_started' : 'selecting'

  const newState: LashingPointSelectionState = {
    ...state,
    selectedPointIds: newSelected,
    activePointId:
      state.activePointId === pointId ? undefined : state.activePointId,
    status: newStatus,
    canContinue: false,
    lastError: undefined,
    updatedAt: timestamp,
  }

  return {
    state: newState,
    log: createLashingPointOperationLog('unselect_lashing_point', {
      pointId,
      result: 'success',
      message: `已取消选择绑扎点：${point?.name ?? pointId}`,
      beforeValue: JSON.stringify(state.selectedPointIds),
      afterValue: JSON.stringify(newSelected),
    }),
    accepted: true,
    reason: `已取消选择绑扎点：${point?.name ?? pointId}`,
  }
}

export function toggleLashingPointSelection(
  state: LashingPointSelectionState,
  pointId: LashingPointId,
): {
  state: LashingPointSelectionState
  log: LashingPointOperationLog
  accepted: boolean
  reason: string
} {
  if (state.selectedPointIds.includes(pointId)) {
    return unselectLashingPoint(state, pointId)
  }
  return selectLashingPoint(state, pointId)
}

export function validateSelectedLashingPoints(
  selectedPointIds: LashingPointId[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  const seen = new Set<LashingPointId>()

  for (const pointId of selectedPointIds) {
    if (seen.has(pointId)) {
      errors.push(`重复选择绑扎点: ${pointId}`)
    }
    seen.add(pointId)
    const point = getLashingPointById(pointId)
    if (!point) {
      errors.push(`未知绑扎点 ID: ${pointId}`)
    }
  }

  if (selectedPointIds.length > 4) {
    errors.push(`已选点数 ${selectedPointIds.length} 超过最大限制 4 个`)
  }

  return { valid: errors.length === 0, errors }
}

export function evaluateLashingPointContinueGate(
  state: LashingPointSelectionState,
  preparationComplete: boolean,
): {
  canContinue: boolean
  log: LashingPointOperationLog
  error?: LashingPointSelectionError
  reason: string
} {
  if (!preparationComplete) {
    const error: LashingPointSelectionError = {
      code: 'preparation_sequence_incomplete',
      message: '请先完成橡胶垫、梯子和安全带准备顺序。',
      createdAt: now(),
    }
    return {
      canContinue: false,
      log: createLashingPointOperationLog('continue_blocked_missing_points', {
        result: 'blocked',
        message: error.message,
      }),
      error,
      reason: error.message,
    }
  }

  const uniqueIds = new Set(state.selectedPointIds)
  if (uniqueIds.size !== state.selectedPointIds.length) {
    const error: LashingPointSelectionError = {
      code: 'duplicate_points',
      message: '不能重复选择同一绑扎点，请取消重复的点位后重试。',
      createdAt: now(),
    }
    return {
      canContinue: false,
      log: createLashingPointOperationLog('continue_blocked_duplicate_points', {
        result: 'blocked',
        message: error.message,
      }),
      error,
      reason: error.message,
    }
  }

  const missing = 4 - state.selectedPointIds.length
  if (missing > 0) {
    const error: LashingPointSelectionError = {
      code: 'missing_points',
      message: `还需要选择 ${missing} 个绑扎点，才能进入钢丝绳连接。`,
      createdAt: now(),
    }
    return {
      canContinue: false,
      log: createLashingPointOperationLog('continue_blocked_missing_points', {
        result: 'blocked',
        message: error.message,
      }),
      error,
      reason: error.message,
    }
  }

  if (state.selectedPointIds.length > 4) {
    const error: LashingPointSelectionError = {
      code: 'cannot_continue',
      message: '已选择超过 4 个绑扎点，请取消多余的点位。',
      createdAt: now(),
    }
    return {
      canContinue: false,
      log: createLashingPointOperationLog('continue_blocked_missing_points', {
        result: 'blocked',
        message: error.message,
      }),
      error,
      reason: error.message,
    }
  }

  return {
    canContinue: true,
    log: createLashingPointOperationLog('continue_allowed', {
      result: 'success',
      message: '已选择 4 个不同绑扎点，可以进入下一步。',
    }),
    reason: '已选择 4 个不同绑扎点，可以进入下一步。',
  }
}

export function isLashingPointHighlighted(
  pointId: LashingPointId,
  selectedPointIds: LashingPointId[],
): boolean {
  return selectedPointIds.includes(pointId)
}

export function getResolvedLashingPoints(
  selectedPointIds: LashingPointId[],
): LashingPoint[] {
  return defaultLashingPointCatalog.map((point) => ({
    ...point,
    selected: selectedPointIds.includes(point.id),
    highlighted: selectedPointIds.includes(point.id),
  }))
}

export function createLashingPointOperationLog(
  action: LashingPointOperationLog['action'],
  opts: {
    pointId?: LashingPointId
    result: LashingPointOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): LashingPointOperationLog {
  return {
    id: `lashing-point-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    pointId: opts.pointId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}
