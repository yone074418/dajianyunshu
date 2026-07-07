import type {
  TransportKeyResultId,
  TransportKeyResult,
  TransportInputSummary,
  TransportBlockedReason,
  TransportSummaryOperationLog,
} from '../../types/transport-summary'

const now = () => new Date().toISOString()
const ENGINE_VERSION = '1.0.0'

const completedPriorResultOverrides: Parameters<
  typeof createTransportInputSummary
>[0] = {
  vehicle_selection: {
    exists: true,
    passed: true,
    traceable: true,
    summary: '已完成车辆组合、牵引车参数比较、挂车轴线纵列选择和配车规则校核。',
    sourceRecordId: 'day56-simple-configuration-acceptance',
  },
  route_selection: {
    exists: true,
    passed: true,
    traceable: true,
    summary: '已完成三条路线勘测、五类障碍测量和路线通行建议汇总。',
    sourceRecordId: 'day70-g4-first-three-stages-acceptance',
  },
  vehicle_group: {
    exists: true,
    passed: true,
    traceable: true,
    summary: '已根据路线结论完成车组调整、挂车拼接、液压编点和轴载复核。',
    sourceRecordId: 'day77-vehicle-finalization-module-acceptance',
  },
  cargo_loading: {
    exists: true,
    passed: true,
    traceable: true,
    summary: '已完成货物放置、重心偏移、载荷反馈、容差判定、恢复和装车评分。',
    sourceRecordId: 'day84-cargo-loading-module-acceptance',
  },
  lashing: {
    exists: true,
    passed: true,
    traceable: true,
    summary:
      '已完成绑扎工具、准备顺序、绑扎点、钢丝绳连接、布置规则和收尾操作。',
    sourceRecordId: 'day91-lashing-module-acceptance',
  },
}

export const defaultKeyResultDefinitions: Array<{
  id: TransportKeyResultId
  title: string
  stageName: string
  sourceModule: string
  returnPath: string
  teachingNote: string
}> = [
  {
    id: 'vehicle_selection',
    title: '配车结果',
    stageName: '配车阶段',
    sourceModule: 'vehicle-combinations',
    returnPath: '/student/vehicle-combinations',
    teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
  },
  {
    id: 'route_selection',
    title: '路线结果',
    stageName: '路线勘测阶段',
    sourceModule: 'route-survey',
    returnPath: '/student/route-survey',
    teachingNote: '路线勘测阶段确定运输路线、检查障碍和获取路线建议。',
  },
  {
    id: 'vehicle_group',
    title: '车组结果',
    stageName: '车组配置阶段',
    sourceModule: 'trailer-selection',
    returnPath: '/student/trailer-selection',
    teachingNote: '车组配置阶段确定挂车轴线、液压支撑和最终车组方案。',
  },
  {
    id: 'cargo_loading',
    title: '装车结果',
    stageName: '货物装车阶段',
    sourceModule: 'cargo-placement',
    returnPath: '/student/cargo-placement',
    teachingNote: '货物装车阶段完成货物放置、重心检查、载荷反馈和装车评分。',
  },
  {
    id: 'lashing',
    title: '绑扎结果',
    stageName: '绑扎加固阶段',
    sourceModule: 'lashing-finish',
    returnPath: '/student/lashing-finish',
    teachingNote:
      '绑扎加固阶段完成工具选择、准备顺序、绑扎点选择、钢丝绳连接、规则检查和收尾操作。',
  },
]

export function collectKeyResult(
  resultId: TransportKeyResultId,
  opts: {
    exists?: boolean
    passed?: boolean
    traceable?: boolean
    summary?: string
    missingReason?: string
    failedReason?: string
    sourceRecordId?: string
    updatedAt?: string
  } = {},
): TransportKeyResult {
  const def = defaultKeyResultDefinitions.find((d) => d.id === resultId)
  if (!def) {
    return {
      id: resultId,
      title: `未知结果: ${resultId}`,
      stageName: '未知阶段',
      sourceModule: 'unknown',
      exists: false,
      passed: false,
      traceable: false,
      status: 'unknown',
      summary: '无法识别的关键结果类型。',
      missingReason: `未知结果 ID: ${resultId}`,
      teachingNote: '请检查结果 ID 是否正确。',
    }
  }

  const exists = opts.exists ?? false
  const passed = opts.passed ?? false
  const traceable = opts.traceable ?? false

  let status: TransportKeyResult['status'] = 'unknown'
  if (!exists) {
    status = 'missing'
  } else if (!passed) {
    status = 'fail'
  } else if (!traceable) {
    status = 'blocked'
  } else {
    status = 'pass'
  }

  return {
    id: resultId,
    title: def.title,
    stageName: def.stageName,
    sourceModule: def.sourceModule,
    sourceRecordId: opts.sourceRecordId,
    exists,
    passed,
    traceable,
    status,
    summary:
      opts.summary ??
      (exists ? `${def.title}已完成。` : `${def.title}尚未完成。`),
    missingReason: !exists
      ? (opts.missingReason ?? `请先完成${def.stageName}。`)
      : undefined,
    failedReason:
      exists && !passed
        ? (opts.failedReason ?? `${def.title}未通过，请返回检查。`)
        : undefined,
    returnPath: def.returnPath,
    updatedAt: opts.updatedAt,
    teachingNote: def.teachingNote,
  }
}

export function evaluateTransportReadiness(keyResults: TransportKeyResult[]): {
  summary: TransportInputSummary
  log: TransportSummaryOperationLog
} {
  const blockedReasons: TransportBlockedReason[] = []

  for (const result of keyResults) {
    if (!result.exists) {
      blockedReasons.push({
        resultId: result.id,
        code: 'missing_result',
        message: `${result.title}缺失：${result.missingReason ?? `请先完成${result.stageName}。`}`,
        returnPath: result.returnPath,
      })
    } else if (!result.passed) {
      blockedReasons.push({
        resultId: result.id,
        code: 'failed_result',
        message: `${result.title}未通过：${result.failedReason ?? '请返回检查。'}`,
        returnPath: result.returnPath,
      })
    } else if (!result.traceable) {
      blockedReasons.push({
        resultId: result.id,
        code: 'untraceable_result',
        message: `${result.title}不可追溯：缺少来源记录 ID。`,
        returnPath: result.returnPath,
      })
    }
  }

  const allExist = keyResults.every((r) => r.exists)
  const allPassed = keyResults.every((r) => r.passed)
  const allTraceable = keyResults.every((r) => r.traceable)
  const canEnterTransport = allExist && allPassed && allTraceable

  let status: TransportInputSummary['status'] = 'blocked'
  if (canEnterTransport) {
    status = 'ready'
  } else if (keyResults.some((r) => !r.exists)) {
    status = 'missing_required_result'
  } else if (keyResults.some((r) => !r.passed)) {
    status = 'failed_required_result'
  } else if (keyResults.some((r) => !r.traceable)) {
    status = 'untraceable_result'
  }

  const nextAction = canEnterTransport
    ? '所有关键结果已准备就绪，可以进入运输阶段。'
    : `请先完成以下事项：${blockedReasons.map((b) => b.message).join('；')}`

  const timestamp = now()

  const summary: TransportInputSummary = {
    id: `transport-summary-${Date.now()}`,
    keyResults,
    status,
    canEnterTransport,
    blockedReasons,
    nextAction,
    evaluatedAt: timestamp,
    engineVersion: ENGINE_VERSION,
  }

  return {
    summary,
    log: createTransportSummaryOperationLog(
      canEnterTransport ? 'transport_entry_allowed' : 'transport_entry_blocked',
      {
        result: canEnterTransport ? 'success' : 'blocked',
        message: canEnterTransport
          ? '所有关键结果通过，可以进入运输阶段。'
          : `运输进入被阻止：${blockedReasons.length} 项未满足。`,
        afterValue: JSON.stringify({
          status,
          blockedCount: blockedReasons.length,
        }),
      },
    ),
  }
}

export function createTransportInputSummary(
  keyResultOverrides: Partial<
    Record<
      TransportKeyResultId,
      {
        exists?: boolean
        passed?: boolean
        traceable?: boolean
        summary?: string
        missingReason?: string
        failedReason?: string
        sourceRecordId?: string
        updatedAt?: string
      }
    >
  > = {},
): TransportInputSummary {
  const keyResults = defaultKeyResultDefinitions.map((def) =>
    collectKeyResult(def.id, keyResultOverrides[def.id]),
  )
  const { summary } = evaluateTransportReadiness(keyResults)
  return summary
}

export function collectAllKeyResults(
  overrides: Partial<
    Record<
      TransportKeyResultId,
      {
        exists?: boolean
        passed?: boolean
        traceable?: boolean
        summary?: string
        missingReason?: string
        failedReason?: string
        sourceRecordId?: string
        updatedAt?: string
      }
    >
  > = {},
): TransportKeyResult[] {
  return defaultKeyResultDefinitions.map((def) =>
    collectKeyResult(def.id, overrides[def.id]),
  )
}

export function collectCompletedTransportKeyResults(): TransportKeyResult[] {
  return collectAllKeyResults(completedPriorResultOverrides)
}

export function createTransportSummaryOperationLog(
  action: TransportSummaryOperationLog['action'],
  opts: {
    resultId?: TransportKeyResultId
    result: TransportSummaryOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): TransportSummaryOperationLog {
  return {
    id: `transport-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    resultId: opts.resultId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}

export function validateTransportInputSummary(summary: unknown): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!summary || typeof summary !== 'object') {
    return { valid: false, errors: ['Summary must be an object'] }
  }

  const s = summary as Record<string, unknown>

  if (typeof s.id !== 'string' || s.id.length === 0) {
    errors.push('id must be a non-empty string')
  }

  if (!Array.isArray(s.keyResults)) {
    errors.push('keyResults must be an array')
  } else {
    const ids = (s.keyResults as Array<Record<string, unknown>>).map(
      (r) => r.id,
    )
    const unique = new Set(ids)
    if (unique.size !== ids.length) {
      errors.push('keyResults must not contain duplicate ids')
    }
    if (ids.length !== 5) {
      errors.push('keyResults must contain exactly 5 results')
    }
    const validIds = defaultKeyResultDefinitions.map((d) => d.id)
    for (const id of ids) {
      if (!validIds.includes(id as TransportKeyResultId)) {
        errors.push(`Invalid key result id: ${String(id)}`)
      }
    }
  }

  if (typeof s.canEnterTransport !== 'boolean') {
    errors.push('canEnterTransport must be a boolean')
  }

  if (!Array.isArray(s.blockedReasons)) {
    errors.push('blockedReasons must be an array')
  }

  const validStatuses = [
    'ready',
    'blocked',
    'missing_required_result',
    'failed_required_result',
    'untraceable_result',
    'invalid',
  ]
  if (!validStatuses.includes(s.status as string)) {
    errors.push(`Invalid status: ${String(s.status)}`)
  }

  return { valid: errors.length === 0, errors }
}
