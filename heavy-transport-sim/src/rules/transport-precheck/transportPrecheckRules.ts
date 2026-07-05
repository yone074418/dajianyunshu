import type {
  TransportPrecheckItemId,
  TransportPrecheckItem,
  TransportPrecheckReview,
  TransportPrecheckOperationLog,
  TransportPrecheckItemStatus,
  TransportPrecheckSeverity,
} from '../../types/transport-precheck'

import type { TransportKeyResult } from '../../types/transport-summary'

const now = () => new Date().toISOString()
const ENGINE_VERSION = '1.0.0'

export const defaultPrecheckItemDefinitions: Array<{
  id: TransportPrecheckItemId
  title: string
  stageName: string
  sourceModule: string
  returnPath: string
  returnLabel: string
  teachingNote: string
}> = [
  {
    id: 'vehicle_selection',
    title: '配车结果',
    stageName: '配车阶段',
    sourceModule: 'vehicle-combinations',
    returnPath: '/student/vehicle-combinations',
    returnLabel: '返回配车',
    teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
  },
  {
    id: 'route_selection',
    title: '路线结果',
    stageName: '路线勘测阶段',
    sourceModule: 'route-survey',
    returnPath: '/student/route-survey',
    returnLabel: '返回路线勘测',
    teachingNote: '路线勘测阶段确定运输路线、检查障碍和获取路线建议。',
  },
  {
    id: 'vehicle_group',
    title: '车组结果',
    stageName: '车组配置阶段',
    sourceModule: 'trailer-selection',
    returnPath: '/student/trailer-selection',
    returnLabel: '返回车组配置',
    teachingNote: '车组配置阶段确定挂车轴线、液压支撑和最终车组方案。',
  },
  {
    id: 'cargo_loading',
    title: '装车结果',
    stageName: '货物装车阶段',
    sourceModule: 'cargo-placement',
    returnPath: '/student/cargo-placement',
    returnLabel: '返回货物装车',
    teachingNote: '货物装车阶段完成货物放置、重心检查、载荷反馈和装车评分。',
  },
  {
    id: 'lashing',
    title: '绑扎结果',
    stageName: '绑扎加固阶段',
    sourceModule: 'lashing-finish',
    returnPath: '/student/lashing-finish',
    returnLabel: '返回绑扎加固',
    teachingNote:
      '绑扎加固阶段完成工具选择、准备顺序、绑扎点选择、钢丝绳连接、规则检查和收尾操作。',
  },
]

export function collectPrecheckItem(
  keyResult: TransportKeyResult,
  opts: {
    riskReasons?: string[]
    blockedReasons?: string[]
    severity?: TransportPrecheckSeverity
  } = {},
): TransportPrecheckItem {
  const def = defaultPrecheckItemDefinitions.find((d) => d.id === keyResult.id)
  if (!def) {
    return {
      id: keyResult.id,
      title: `未知复验项: ${keyResult.id}`,
      stageName: '未知阶段',
      sourceModule: 'unknown',
      status: 'missing',
      severity: 'blocking',
      passed: false,
      riskReasons: [],
      blockedReasons: [`未知复验项 ID: ${keyResult.id}`],
      summary: '无法识别的复验项类型。',
      returnLabel: '返回',
      teachingNote: '请检查复验项 ID 是否正确。',
    }
  }

  let status: TransportPrecheckItemStatus = 'missing'
  let severity: TransportPrecheckSeverity = 'blocking'
  let passed = false
  const riskReasons: string[] = opts.riskReasons ?? []
  const blockedReasons: string[] = opts.blockedReasons ?? []

  if (!keyResult.exists) {
    status = 'missing'
    severity = 'blocking'
    passed = false
    if (blockedReasons.length === 0) {
      blockedReasons.push(`${def.title}尚未完成，请先完成${def.stageName}。`)
    }
  } else if (!keyResult.passed) {
    status = 'blocked'
    severity = 'blocking'
    passed = false
    if (blockedReasons.length === 0) {
      blockedReasons.push(
        `${def.title}未通过：${keyResult.failedReason ?? '请返回检查。'}`,
      )
    }
  } else if (!keyResult.traceable) {
    status = 'blocked'
    severity = 'blocking'
    passed = false
    if (blockedReasons.length === 0) {
      blockedReasons.push(`${def.title}不可追溯：缺少来源记录 ID。`)
    }
  } else {
    // Key result exists, passed, and traceable
    // Check for risk conditions
    if (riskReasons.length > 0) {
      status = 'risk'
      severity = opts.severity ?? 'warning'
      passed = true
    } else {
      status = 'passed'
      severity = 'info'
      passed = true
    }
  }

  return {
    id: keyResult.id,
    title: def.title,
    stageName: def.stageName,
    sourceModule: def.sourceModule,
    sourceRecordId: keyResult.sourceRecordId,
    status,
    severity,
    passed,
    riskReasons,
    blockedReasons,
    summary: keyResult.summary,
    returnPath: def.returnPath,
    returnLabel: def.returnLabel,
    updatedAt: keyResult.updatedAt,
    teachingNote: def.teachingNote,
  }
}

export function collectPrecheckItems(
  keyResults: TransportKeyResult[],
  riskOverrides: Partial<
    Record<
      TransportPrecheckItemId,
      { riskReasons?: string[]; severity?: TransportPrecheckSeverity }
    >
  > = {},
  blockedOverrides: Partial<
    Record<TransportPrecheckItemId, { blockedReasons?: string[] }>
  > = {},
): TransportPrecheckItem[] {
  return keyResults.map((kr) => {
    const riskOpts = riskOverrides[kr.id] ?? {}
    const blockedOpts = blockedOverrides[kr.id] ?? {}
    return collectPrecheckItem(kr, {
      riskReasons: riskOpts.riskReasons,
      blockedReasons: blockedOpts.blockedReasons,
      severity: riskOpts.severity,
    })
  })
}

export function classifyPrecheckItems(items: TransportPrecheckItem[]): {
  passedItems: TransportPrecheckItem[]
  riskItems: TransportPrecheckItem[]
  blockedItems: TransportPrecheckItem[]
} {
  const passedItems = items.filter((item) => item.status === 'passed')
  const riskItems = items.filter((item) => item.status === 'risk')
  const blockedItems = items.filter(
    (item) => item.status === 'blocked' || item.status === 'missing',
  )
  return { passedItems, riskItems, blockedItems }
}

export function evaluateTransportPrecheckReadiness(
  items: TransportPrecheckItem[],
  confirmed: boolean = false,
): {
  review: TransportPrecheckReview
  log: TransportPrecheckOperationLog
} {
  const { passedItems, riskItems, blockedItems } = classifyPrecheckItems(items)

  const hasBlocked = blockedItems.length > 0
  const hasRisk = riskItems.length > 0
  const allPassed = passedItems.length === items.length

  let status: TransportPrecheckReview['status'] = 'blocked'
  let canStartTransportAnimation = false
  let requiresStudentConfirmation = false

  if (hasBlocked) {
    status = 'blocked'
    canStartTransportAnimation = false
    requiresStudentConfirmation = false
  } else if (hasRisk) {
    status = 'ready_with_risk'
    requiresStudentConfirmation = true
    canStartTransportAnimation = confirmed
  } else if (allPassed) {
    status = 'ready'
    canStartTransportAnimation = true
    requiresStudentConfirmation = false
  }

  const blockedReasons = blockedItems.map((item) => ({
    itemId: item.id,
    message: item.blockedReasons.join('; '),
    returnPath: item.returnPath,
  }))

  const nextAction = hasBlocked
    ? `请先解决以下阻断项：${blockedReasons.map((b) => b.message).join('；')}`
    : hasRisk
      ? `存在风险项，请确认后继续：${riskItems.map((r) => r.riskReasons.join('; ')).join('；')}`
      : '所有复验项已通过，可以进入运输动画准备状态。'

  const timestamp = now()

  const review: TransportPrecheckReview = {
    id: `transport-precheck-${Date.now()}`,
    items,
    passedItems,
    riskItems,
    blockedItems,
    status,
    canStartTransportAnimation,
    requiresStudentConfirmation,
    blockedReasons,
    nextAction,
    evaluatedAt: timestamp,
    engineVersion: ENGINE_VERSION,
  }

  return {
    review,
    log: createTransportPrecheckOperationLog('evaluate_transport_precheck', {
      result: hasBlocked ? 'blocked' : hasRisk ? 'info' : 'success',
      message: hasBlocked
        ? `运输前复验被阻止：${blockedItems.length} 项阻断。`
        : hasRisk
          ? `运输前复验存在风险：${riskItems.length} 项风险。`
          : '运输前复验全部通过。',
      afterValue: JSON.stringify({
        status,
        blockedCount: blockedItems.length,
        riskCount: riskItems.length,
        passedCount: passedItems.length,
      }),
    }),
  }
}

export function confirmTransportPrecheck(
  review: TransportPrecheckReview,
): TransportPrecheckReview {
  if (review.status !== 'ready_with_risk') {
    return review
  }

  return {
    ...review,
    canStartTransportAnimation: true,
    confirmedAt: now(),
  }
}

export function createTransportPrecheckReview(
  keyResults: TransportKeyResult[],
  riskOverrides: Partial<
    Record<
      TransportPrecheckItemId,
      { riskReasons?: string[]; severity?: TransportPrecheckSeverity }
    >
  > = {},
  blockedOverrides: Partial<
    Record<TransportPrecheckItemId, { blockedReasons?: string[] }>
  > = {},
  confirmed: boolean = false,
): TransportPrecheckReview {
  const items = collectPrecheckItems(
    keyResults,
    riskOverrides,
    blockedOverrides,
  )
  const { review } = evaluateTransportPrecheckReadiness(items, confirmed)
  return review
}

export function createReturnToModifyLink(itemId: TransportPrecheckItemId): {
  path: string
  label: string
} {
  const def = defaultPrecheckItemDefinitions.find((d) => d.id === itemId)
  if (!def) {
    return { path: '/', label: '返回' }
  }
  return { path: def.returnPath, label: def.returnLabel }
}

export function createTransportPrecheckOperationLog(
  action: TransportPrecheckOperationLog['action'],
  opts: {
    itemId?: TransportPrecheckItemId
    result: TransportPrecheckOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): TransportPrecheckOperationLog {
  return {
    id: `transport-precheck-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    itemId: opts.itemId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}

export function validateTransportPrecheckReview(review: unknown): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!review || typeof review !== 'object') {
    return { valid: false, errors: ['Review must be an object'] }
  }

  const r = review as Record<string, unknown>

  if (typeof r.id !== 'string' || r.id.length === 0) {
    errors.push('id must be a non-empty string')
  }

  if (!Array.isArray(r.items)) {
    errors.push('items must be an array')
  } else {
    const ids = (r.items as Array<Record<string, unknown>>).map((i) => i.id)
    const unique = new Set(ids)
    if (unique.size !== ids.length) {
      errors.push('items must not contain duplicate ids')
    }
    if (ids.length !== 5) {
      errors.push('items must contain exactly 5 precheck items')
    }
    const validIds = defaultPrecheckItemDefinitions.map((d) => d.id)
    for (const id of ids) {
      if (!validIds.includes(id as TransportPrecheckItemId)) {
        errors.push(`Invalid precheck item id: ${String(id)}`)
      }
    }
  }

  if (typeof r.canStartTransportAnimation !== 'boolean') {
    errors.push('canStartTransportAnimation must be a boolean')
  }

  if (typeof r.requiresStudentConfirmation !== 'boolean') {
    errors.push('requiresStudentConfirmation must be a boolean')
  }

  const validStatuses = [
    'ready',
    'ready_with_risk',
    'blocked',
    'missing',
    'invalid',
  ]
  if (!validStatuses.includes(r.status as string)) {
    errors.push(`Invalid status: ${String(r.status)}`)
  }

  if (r.status === 'blocked' || r.status === 'missing') {
    if (r.canStartTransportAnimation !== false) {
      errors.push(
        'canStartTransportAnimation must be false when status is blocked or missing',
      )
    }
  }

  if (r.status === 'ready_with_risk') {
    if (r.requiresStudentConfirmation !== true) {
      errors.push(
        'requiresStudentConfirmation must be true when status is ready_with_risk',
      )
    }
  }

  // Validate items' riskReasons and blockedReasons
  if (Array.isArray(r.items)) {
    for (const item of r.items as Array<Record<string, unknown>>) {
      if (item.status === 'risk') {
        if (!Array.isArray(item.riskReasons) || item.riskReasons.length === 0) {
          errors.push('riskReasons must be non-empty when status is risk')
        }
      }
      if (item.status === 'blocked' || item.status === 'missing') {
        if (
          !Array.isArray(item.blockedReasons) ||
          item.blockedReasons.length === 0
        ) {
          errors.push(
            'blockedReasons must be non-empty when status is blocked or missing',
          )
        }
      }
    }
  }

  return { valid: errors.length === 0, errors }
}
