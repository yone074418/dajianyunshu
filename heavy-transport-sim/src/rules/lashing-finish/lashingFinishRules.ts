import type {
  LashingFinishStepId,
  LashingFinishStep,
  LashingFinishPrerequisiteCheck,
  LashingFinishState,
  LashingFinishStatus,
  LashingFinishActionResult,
  LashingFinishOperationLog,
} from '../../types/lashing-finish'

const now = () => new Date().toISOString()

export const defaultLashingFinishSteps: LashingFinishStep[] = [
  {
    id: 'tighten_chain_hoist',
    toolId: 'chain_hoist',
    title: '紧固葫芦收紧',
    description:
      '使用紧固葫芦对已连接的钢丝绳进行收紧，使绑扎系统产生足够的预紧力，将货物牢固地固定在车辆上。',
    order: 1,
    status: 'locked',
    prerequisiteLabels: [
      'Day86 准备顺序已完成',
      'Day87 四个绑扎点已选择',
      'Day88 钢丝绳连接已完成',
      'Day89 绑扎规则已通过',
    ],
    completionMessage:
      '紧固葫芦收紧完成。钢丝绳已产生预紧力，可以进行防磨衬垫放置。',
    blockedMessage:
      '请先完成所有前置步骤（准备顺序、绑扎点选择、钢丝绳连接、规则检查），再进行紧固葫芦收紧。',
    teachingNote:
      '紧固葫芦收紧是绑扎加固的关键步骤，通过收紧钢丝绳使绑扎系统产生预紧力。收紧前必须确认所有前置步骤已完成。',
  },
  {
    id: 'place_anti_wear_liner',
    toolId: 'anti_wear_liner',
    title: '防磨衬垫放置',
    description:
      '在钢丝绳与货物棱角、尖锐边缘接触处放置防磨衬垫，防止钢丝绳因摩擦而磨损或断裂。',
    order: 2,
    status: 'locked',
    prerequisiteLabels: ['紧固葫芦收紧已完成'],
    completionMessage:
      '防磨衬垫放置完成。绑扎加固收尾操作全部完成，可以进入绑扎加固周模块验收（Day91）。',
    blockedMessage: '请先完成紧固葫芦收紧，再放置防磨衬垫。',
    teachingNote:
      '防磨衬垫是绑扎收尾的最后一步，保护钢丝绳不被货物棱角磨损。必须在紧固葫芦收紧后放置。',
  },
]

export function evaluateLashingFinishPrerequisites(opts: {
  toolsAvailable: boolean
  preparationSequenceCompleted: boolean
  fourLashingPointsSelected: boolean
  wireRopeConnectionsCompleted: boolean
  lashingRulesPassed: boolean
}): LashingFinishPrerequisiteCheck[] {
  const checks: LashingFinishPrerequisiteCheck[] = []

  checks.push({
    checkId: 'tools_available',
    passed: opts.toolsAvailable,
    status: opts.toolsAvailable ? 'pass' : 'fail',
    reason: opts.toolsAvailable
      ? '紧固葫芦和防磨衬垫工具可用。'
      : '缺少紧固葫芦或防磨衬垫工具。',
    nextAction: opts.toolsAvailable
      ? ''
      : '请先在绑扎工具栏中查看紧固葫芦和防磨衬垫工具。',
  })

  checks.push({
    checkId: 'preparation_sequence_completed',
    passed: opts.preparationSequenceCompleted,
    status: opts.preparationSequenceCompleted ? 'pass' : 'fail',
    reason: opts.preparationSequenceCompleted
      ? '橡胶垫、梯子、安全带准备顺序已完成。'
      : '请先完成橡胶垫、梯子和安全带准备顺序（Day86）。',
    nextAction: opts.preparationSequenceCompleted
      ? ''
      : '请返回 Day86 完成准备顺序。',
  })

  checks.push({
    checkId: 'four_lashing_points_selected',
    passed: opts.fourLashingPointsSelected,
    status: opts.fourLashingPointsSelected ? 'pass' : 'fail',
    reason: opts.fourLashingPointsSelected
      ? '四个不同绑扎点已选择。'
      : '请先完成四个绑扎点选择（Day87）。',
    nextAction: opts.fourLashingPointsSelected
      ? ''
      : '请返回 Day87 选择四个不同绑扎点。',
  })

  checks.push({
    checkId: 'wire_rope_connections_completed',
    passed: opts.wireRopeConnectionsCompleted,
    status: opts.wireRopeConnectionsCompleted ? 'pass' : 'fail',
    reason: opts.wireRopeConnectionsCompleted
      ? '钢丝绳连接已完成。'
      : '请先完成钢丝绳连接和夹角显示（Day88）。',
    nextAction: opts.wireRopeConnectionsCompleted
      ? ''
      : '请返回 Day88 完成钢丝绳连接。',
  })

  checks.push({
    checkId: 'lashing_rules_passed',
    passed: opts.lashingRulesPassed,
    status: opts.lashingRulesPassed ? 'pass' : 'fail',
    reason: opts.lashingRulesPassed
      ? '夹角、倒八字和对称性规则已通过。'
      : '请先完成夹角、倒八字和对称性规则检查（Day89）。',
    nextAction: opts.lashingRulesPassed ? '' : '请返回 Day89 完成规则检查。',
  })

  return checks
}

export function getResolvedFinishSteps(
  completedStepIds: LashingFinishStepId[],
  prerequisitesPassed: boolean,
): LashingFinishStep[] {
  return defaultLashingFinishSteps.map((step) => {
    if (completedStepIds.includes(step.id)) {
      return { ...step, status: 'completed' as const }
    }
    if (!prerequisitesPassed) {
      return { ...step, status: 'locked' as const }
    }
    if (step.id === 'tighten_chain_hoist') {
      return { ...step, status: 'available' as const }
    }
    if (
      step.id === 'place_anti_wear_liner' &&
      completedStepIds.includes('tighten_chain_hoist')
    ) {
      return { ...step, status: 'available' as const }
    }
    return { ...step, status: 'locked' as const }
  })
}

export function completeLashingFinishStep(
  state: LashingFinishState,
  stepId: LashingFinishStepId,
): {
  state: LashingFinishState
  result: LashingFinishActionResult
  log: LashingFinishOperationLog
} {
  const allPrereqsPassed = state.prerequisiteChecks.every((c) => c.passed)

  if (!allPrereqsPassed) {
    const failedChecks = state.prerequisiteChecks
      .filter((c) => !c.passed)
      .map((c) => c.reason)
      .join('；')
    const timestamp = now()
    return {
      state: {
        ...state,
        status: 'prerequisite_blocked',
        lastBlockedReason: failedChecks,
        updatedAt: timestamp,
      },
      result: {
        accepted: false,
        status: 'prerequisite_blocked',
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        canFinish: false,
        canContinueToWeeklyAcceptance: false,
        reason: `前置条件未满足：${failedChecks}`,
        nextAction: '请先完成所有前置步骤。',
        feedbackType: 'blocked',
        updatedAt: timestamp,
      },
      log: createLashingFinishOperationLog('finish_blocked_by_prerequisite', {
        stepId,
        result: 'blocked',
        message: `前置条件未满足，无法执行 ${stepId}。`,
      }),
    }
  }

  if (state.completedStepIds.includes(stepId)) {
    const step = defaultLashingFinishSteps.find((s) => s.id === stepId)
    const timestamp = now()
    return {
      state,
      result: {
        accepted: false,
        status: state.status,
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        canFinish: state.canFinish,
        canContinueToWeeklyAcceptance: state.canContinueToWeeklyAcceptance,
        reason: `步骤"${step?.title ?? stepId}"已完成，请勿重复操作。`,
        nextAction: getNextFinishAction(state.completedStepIds),
        feedbackType: 'warning',
        updatedAt: timestamp,
      },
      log: createLashingFinishOperationLog('finish_step_blocked', {
        stepId,
        result: 'info',
        message: `步骤"${step?.title ?? stepId}"已完成，重复操作被忽略。`,
      }),
    }
  }

  if (
    stepId === 'place_anti_wear_liner' &&
    !state.completedStepIds.includes('tighten_chain_hoist')
  ) {
    const timestamp = now()
    return {
      state: {
        ...state,
        status: 'blocked',
        lastBlockedReason: '请先完成紧固葫芦收紧。',
        updatedAt: timestamp,
      },
      result: {
        accepted: false,
        status: 'blocked',
        attemptedStepId: stepId,
        completedStepIds: state.completedStepIds,
        canFinish: false,
        canContinueToWeeklyAcceptance: false,
        reason: '请先完成紧固葫芦收紧，再放置防磨衬垫。',
        nextAction: '请先执行紧固葫芦收紧步骤。',
        feedbackType: 'blocked',
        updatedAt: timestamp,
      },
      log: createLashingFinishOperationLog('finish_step_blocked', {
        stepId,
        result: 'blocked',
        message: '未完成紧固葫芦收紧，无法放置防磨衬垫。',
      }),
    }
  }

  const newCompleted = [...state.completedStepIds, stepId]
  const bothDone =
    newCompleted.includes('tighten_chain_hoist') &&
    newCompleted.includes('place_anti_wear_liner')
  const newStatus: LashingFinishStatus = bothDone ? 'completed' : 'in_progress'
  const timestamp = now()

  const step = defaultLashingFinishSteps.find((s) => s.id === stepId)
  const actionLog: LashingFinishOperationLog['action'] =
    stepId === 'tighten_chain_hoist'
      ? 'tighten_chain_hoist'
      : 'place_anti_wear_liner'

  return {
    state: {
      ...state,
      completedStepIds: newCompleted,
      currentStepId: bothDone ? undefined : getNextCurrentStepId(newCompleted),
      status: newStatus,
      canFinish: bothDone,
      canContinueToWeeklyAcceptance: bothDone,
      lastBlockedReason: undefined,
      updatedAt: timestamp,
    },
    result: {
      accepted: true,
      status: newStatus,
      attemptedStepId: stepId,
      completedStepIds: newCompleted,
      canFinish: bothDone,
      canContinueToWeeklyAcceptance: bothDone,
      reason: step?.completionMessage ?? '步骤完成。',
      nextAction: bothDone
        ? '绑扎加固收尾操作全部完成，可以进入绑扎加固周模块验收（Day91）。'
        : getNextFinishAction(newCompleted),
      feedbackType: 'success',
      updatedAt: timestamp,
    },
    log: createLashingFinishOperationLog(
      bothDone ? 'lashing_finish_completed' : actionLog,
      {
        stepId,
        result: 'success',
        message: bothDone
          ? '绑扎加固收尾操作全部完成。'
          : `完成步骤：${step?.title ?? stepId}`,
        beforeValue: JSON.stringify(state.completedStepIds),
        afterValue: JSON.stringify(newCompleted),
      },
    ),
  }
}

function getNextCurrentStepId(
  completedStepIds: LashingFinishStepId[],
): LashingFinishStepId | undefined {
  for (const step of defaultLashingFinishSteps) {
    if (!completedStepIds.includes(step.id)) {
      return step.id
    }
  }
  return undefined
}

function getNextFinishAction(completedStepIds: LashingFinishStepId[]): string {
  for (const step of defaultLashingFinishSteps) {
    if (!completedStepIds.includes(step.id)) {
      return `请进行下一步：${step.title}`
    }
  }
  return '所有收尾步骤已完成。'
}

export function createLashingFinishState(
  opts: {
    toolsAvailable?: boolean
    preparationSequenceCompleted?: boolean
    fourLashingPointsSelected?: boolean
    wireRopeConnectionsCompleted?: boolean
    lashingRulesPassed?: boolean
  } = {},
): LashingFinishState {
  const timestamp = now()
  const prerequisiteChecks = evaluateLashingFinishPrerequisites({
    toolsAvailable: opts.toolsAvailable ?? true,
    preparationSequenceCompleted: opts.preparationSequenceCompleted ?? true,
    fourLashingPointsSelected: opts.fourLashingPointsSelected ?? true,
    wireRopeConnectionsCompleted: opts.wireRopeConnectionsCompleted ?? true,
    lashingRulesPassed: opts.lashingRulesPassed ?? true,
  })

  const allPassed = prerequisiteChecks.every((c) => c.passed)
  const status: LashingFinishStatus = allPassed
    ? 'not_started'
    : 'prerequisite_blocked'

  return {
    id: `lashing-finish-${Date.now()}`,
    prerequisiteChecks,
    completedStepIds: [],
    currentStepId: allPassed ? 'tighten_chain_hoist' : undefined,
    status,
    canFinish: false,
    canContinueToWeeklyAcceptance: false,
    lastBlockedReason: allPassed
      ? undefined
      : prerequisiteChecks
          .filter((c) => !c.passed)
          .map((c) => c.reason)
          .join('；'),
    updatedAt: timestamp,
    createdAt: timestamp,
  }
}

export function resetLashingFinishState(state: LashingFinishState): {
  state: LashingFinishState
  log: LashingFinishOperationLog
} {
  const timestamp = now()
  const allPassed = state.prerequisiteChecks.every((c) => c.passed)
  return {
    state: {
      ...state,
      completedStepIds: [],
      currentStepId: allPassed ? 'tighten_chain_hoist' : undefined,
      status: allPassed ? 'not_started' : 'prerequisite_blocked',
      canFinish: false,
      canContinueToWeeklyAcceptance: false,
      lastBlockedReason: state.lastBlockedReason,
      updatedAt: timestamp,
    },
    log: createLashingFinishOperationLog('lashing_finish_reset', {
      result: 'info',
      message: '收尾操作已重置。',
      beforeValue: JSON.stringify(state.completedStepIds),
      afterValue: JSON.stringify([]),
    }),
  }
}

export function createLashingFinishOperationLog(
  action: LashingFinishOperationLog['action'],
  opts: {
    stepId?: LashingFinishStepId
    result: LashingFinishOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): LashingFinishOperationLog {
  return {
    id: `lashing-finish-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    stepId: opts.stepId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}

export function validateLashingFinishState(state: unknown): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!state || typeof state !== 'object') {
    return { valid: false, errors: ['State must be an object'] }
  }

  const s = state as Record<string, unknown>

  if (typeof s.id !== 'string' || s.id.length === 0) {
    errors.push('id must be a non-empty string')
  }

  const validStepIds = defaultLashingFinishSteps.map((step) => step.id)

  if (!Array.isArray(s.completedStepIds)) {
    errors.push('completedStepIds must be an array')
  } else {
    const seen = new Set<string>()
    for (const id of s.completedStepIds as string[]) {
      if (!validStepIds.includes(id as LashingFinishStepId)) {
        errors.push(`Invalid step ID in completedStepIds: ${id}`)
      }
      if (seen.has(id)) {
        errors.push(`Duplicate step ID in completedStepIds: ${id}`)
      }
      seen.add(id)
    }
  }

  const validStatuses = [
    'not_started',
    'prerequisite_blocked',
    'in_progress',
    'completed',
    'blocked',
  ]
  if (!validStatuses.includes(s.status as string)) {
    errors.push(`Invalid status: ${String(s.status)}`)
  }

  if (typeof s.canFinish !== 'boolean') {
    errors.push('canFinish must be a boolean')
  }

  if (typeof s.canContinueToWeeklyAcceptance !== 'boolean') {
    errors.push('canContinueToWeeklyAcceptance must be a boolean')
  }

  return { valid: errors.length === 0, errors }
}
