import type {
  LashingArrangementRuleConfig,
  LashingArrangementRuleInput,
  LashingArrangementRuleInputConnection,
  LashingArrangementRuleResult,
  LashingRuleCheck,
  LashingRuleOperationLog,
  LashingRuleStatus,
} from '../../types/lashing-rules'

const now = () => new Date().toISOString()
const ENGINE_VERSION = '1.0.0'

export const defaultLashingRuleConfig: LashingArrangementRuleConfig = {
  maxAngleDeg: 60,
  maxLeftRightAngleDiffDeg: 10,
  maxFrontRearAngleDiffDeg: 10,
  minConnections: 2,
  expectedConnectionCount: 4,
  boundaryPolicy: 'inclusive',
}

function classifyPointSide(pointId: string): 'left' | 'right' | 'unknown' {
  if (pointId.includes('left')) return 'left'
  if (pointId.includes('right')) return 'right'
  return 'unknown'
}

function classifyPointEnd(pointId: string): 'front' | 'rear' | 'unknown' {
  if (pointId.includes('front')) return 'front'
  if (pointId.includes('rear')) return 'rear'
  return 'unknown'
}

function checkAngleLimit(
  connections: LashingArrangementRuleInputConnection[],
  config: LashingArrangementRuleConfig,
): LashingRuleCheck {
  if (connections.length === 0) {
    return {
      checkId: 'angle_limit',
      status: 'blocked',
      passed: false,
      unit: 'deg',
      reason: '没有钢丝绳连接，无法检查夹角。',
      teachingNote: '至少需要一根钢丝绳连接才能进行夹角检查。',
    }
  }

  const failedConnections = connections.filter((c) => {
    if (!isFinite(c.angleDeg) || isNaN(c.angleDeg)) return true
    if (config.boundaryPolicy === 'inclusive') {
      return c.angleDeg > config.maxAngleDeg
    }
    return c.angleDeg >= config.maxAngleDeg
  })

  if (failedConnections.length > 0) {
    const failedLabels = failedConnections
      .map(
        (c) =>
          `${c.labels?.startLabel ?? c.startPointId}→${c.labels?.endLabel ?? c.endPointId} (${c.angleDeg.toFixed(1)}°)`,
      )
      .join('、')
    return {
      checkId: 'angle_limit',
      status: 'fail',
      passed: false,
      actualValue: failedConnections.length,
      expectedValue: 0,
      unit: 'count',
      reason: `${failedConnections.length} 根钢丝绳夹角超过 ${config.maxAngleDeg}°：${failedLabels}`,
      teachingNote: `钢丝绳与车板水平面的夹角不应超过 ${config.maxAngleDeg}°。过大的夹角会降低绑扎效果，增加货物滑移风险。`,
    }
  }

  const maxAngle = Math.max(...connections.map((c) => c.angleDeg))
  if (
    config.boundaryPolicy === 'inclusive' &&
    maxAngle === config.maxAngleDeg
  ) {
    return {
      checkId: 'angle_limit',
      status: 'pass_with_warning',
      passed: true,
      actualValue: maxAngle,
      expectedValue: config.maxAngleDeg,
      unit: 'deg',
      reason: `最大夹角 ${maxAngle.toFixed(1)}° 正好等于上限 ${config.maxAngleDeg}°，处于边界。`,
      teachingNote: `夹角等于上限值时可以通过，但建议适当调整以获得更好的绑扎效果。`,
    }
  }

  return {
    checkId: 'angle_limit',
    status: 'pass',
    passed: true,
    actualValue: maxAngle,
    expectedValue: config.maxAngleDeg,
    unit: 'deg',
    reason: `所有钢丝绳夹角均在 ${config.maxAngleDeg}° 以内（最大 ${maxAngle.toFixed(1)}°）。`,
    teachingNote: '夹角检查通过。合理的夹角能确保绑扎力有效传递。',
  }
}

function checkInvertedVArrangement(
  connections: LashingArrangementRuleInputConnection[],
): LashingRuleCheck {
  if (connections.length < 2) {
    return {
      checkId: 'inverted_v_arrangement',
      status: 'blocked',
      passed: false,
      reason: '至少需要 2 根钢丝绳才能检查倒八字布置。',
      teachingNote: '倒八字布置要求至少有两根钢丝绳形成交叉方向的拉结。',
    }
  }

  let hasLeftFrontToRightRear = false
  let hasRightFrontToLeftRear = false
  let hasFrontToRear = false
  let hasLeftToRight = false

  for (const conn of connections) {
    const startSide = classifyPointSide(conn.startPointId)
    const startEnd = classifyPointEnd(conn.startPointId)
    const endSide = classifyPointSide(conn.endPointId)
    const endEnd = classifyPointEnd(conn.endPointId)

    if (
      startSide === 'left' &&
      startEnd === 'front' &&
      endSide === 'right' &&
      endEnd === 'rear'
    ) {
      hasLeftFrontToRightRear = true
    }
    if (
      startSide === 'right' &&
      startEnd === 'front' &&
      endSide === 'left' &&
      endEnd === 'rear'
    ) {
      hasRightFrontToLeftRear = true
    }
    if (
      startSide === 'left' &&
      startEnd === 'rear' &&
      endSide === 'right' &&
      endEnd === 'front'
    ) {
      hasRightFrontToLeftRear = true
    }
    if (
      startSide === 'right' &&
      startEnd === 'rear' &&
      endSide === 'left' &&
      endEnd === 'front'
    ) {
      hasLeftFrontToRightRear = true
    }

    if (startEnd !== 'unknown' && endEnd !== 'unknown' && startEnd !== endEnd) {
      hasFrontToRear = true
    }
    if (
      startSide !== 'unknown' &&
      endSide !== 'unknown' &&
      startSide !== endSide
    ) {
      hasLeftToRight = true
    }
  }

  const issues: string[] = []

  if (!hasLeftFrontToRightRear && !hasRightFrontToLeftRear) {
    issues.push('缺少交叉方向的钢丝绳连接（左前→右后 或 右前→左后）')
  }
  if (!hasFrontToRear) {
    issues.push('连接未覆盖前后两端')
  }
  if (!hasLeftToRight) {
    issues.push('连接未覆盖左右两侧')
  }

  const allSameSide = connections.every((c) => {
    const s1 = classifyPointSide(c.startPointId)
    const s2 = classifyPointSide(c.endPointId)
    return s1 === s2 && s1 !== 'unknown'
  })
  if (allSameSide && connections.length > 1) {
    issues.push('所有连接集中在同一侧')
  }

  if (issues.length > 0) {
    return {
      checkId: 'inverted_v_arrangement',
      status: 'fail',
      passed: false,
      reason: `倒八字布置不满足：${issues.join('；')}`,
      teachingNote:
        '倒八字布置要求钢丝绳形成交叉方向的拉结，覆盖前后左右，防止货物在各方向上发生位移。',
    }
  }

  return {
    checkId: 'inverted_v_arrangement',
    status: 'pass',
    passed: true,
    reason: '倒八字布置满足要求，钢丝绳形成交叉方向拉结。',
    teachingNote:
      '倒八字布置通过。交叉方向的钢丝绳能有效约束货物在各方向上的位移。',
  }
}

function checkSymmetry(
  connections: LashingArrangementRuleInputConnection[],
  config: LashingArrangementRuleConfig,
): LashingRuleCheck[] {
  const checks: LashingRuleCheck[] = []

  if (connections.length < 2) {
    checks.push({
      checkId: 'left_right_symmetry',
      status: 'blocked',
      passed: false,
      unit: 'count',
      reason: '至少需要 2 根钢丝绳才能检查左右对称性。',
      teachingNote: '左右对称性要求两侧的钢丝绳数量和角度基本一致。',
    })
    checks.push({
      checkId: 'front_rear_symmetry',
      status: 'blocked',
      passed: false,
      unit: 'count',
      reason: '至少需要 2 根钢丝绳才能检查前后对称性。',
      teachingNote: '前后对称性要求前后端的钢丝绳数量和角度基本一致。',
    })
    return checks
  }

  const leftConnections = connections.filter((c) => {
    const startSide = classifyPointSide(c.startPointId)
    const endSide = classifyPointSide(c.endPointId)
    return startSide === 'left' || endSide === 'left'
  })
  const rightConnections = connections.filter((c) => {
    const startSide = classifyPointSide(c.startPointId)
    const endSide = classifyPointSide(c.endPointId)
    return startSide === 'right' || endSide === 'right'
  })

  const leftCount = leftConnections.length
  const rightCount = rightConnections.length
  const countDiff = Math.abs(leftCount - rightCount)

  if (leftCount === 0 || rightCount === 0) {
    checks.push({
      checkId: 'left_right_symmetry',
      status: 'fail',
      passed: false,
      actualValue: `${leftCount}左/${rightCount}右`,
      expectedValue: '左右均衡',
      unit: 'count',
      reason: `左右连接数量不均衡：左侧 ${leftCount} 根，右侧 ${rightCount} 根。一侧为 0。`,
      teachingNote:
        '左右对称性要求两侧都有钢丝绳连接，防止货物在横向方向上受力不均。',
    })
  } else if (countDiff > 1) {
    checks.push({
      checkId: 'left_right_symmetry',
      status: 'fail',
      passed: false,
      actualValue: `${leftCount}左/${rightCount}右`,
      expectedValue: '左右差值≤1',
      unit: 'count',
      reason: `左右连接数量差异过大：左侧 ${leftCount} 根，右侧 ${rightCount} 根。`,
      teachingNote: '左右两侧的钢丝绳数量应基本一致，确保横向约束力均匀分布。',
    })
  } else {
    checks.push({
      checkId: 'left_right_symmetry',
      status: 'pass',
      passed: true,
      actualValue: `${leftCount}左/${rightCount}右`,
      expectedValue: '左右均衡',
      unit: 'count',
      reason: `左右连接数量均衡：左侧 ${leftCount} 根，右侧 ${rightCount} 根。`,
      teachingNote: '左右对称性通过。',
    })
  }

  const leftAngles = leftConnections.map((c) => c.angleDeg)
  const rightAngles = rightConnections.map((c) => c.angleDeg)
  const leftAvg = leftAngles.reduce((a, b) => a + b, 0) / leftAngles.length
  const rightAvg = rightAngles.reduce((a, b) => a + b, 0) / rightAngles.length
  const lrAngleDiff = Math.abs(leftAvg - rightAvg)

  if (
    leftCount > 0 &&
    rightCount > 0 &&
    lrAngleDiff > config.maxLeftRightAngleDiffDeg
  ) {
    const existingCheck = checks.find(
      (c) => c.checkId === 'left_right_symmetry',
    )
    if (existingCheck && existingCheck.passed) {
      existingCheck.status = 'fail'
      existingCheck.passed = false
      existingCheck.reason += ` 左右平均夹角差值 ${lrAngleDiff.toFixed(1)}° 超过阈值 ${config.maxLeftRightAngleDiffDeg}°。`
    }
  }

  const frontConnections = connections.filter((c) => {
    const startEnd = classifyPointEnd(c.startPointId)
    const endEnd = classifyPointEnd(c.endPointId)
    return startEnd === 'front' || endEnd === 'front'
  })
  const rearConnections = connections.filter((c) => {
    const startEnd = classifyPointEnd(c.startPointId)
    const endEnd = classifyPointEnd(c.endPointId)
    return startEnd === 'rear' || endEnd === 'rear'
  })

  const frontCount = frontConnections.length
  const rearCount = rearConnections.length
  const frCountDiff = Math.abs(frontCount - rearCount)

  if (frontCount === 0 || rearCount === 0) {
    checks.push({
      checkId: 'front_rear_symmetry',
      status: 'fail',
      passed: false,
      actualValue: `${frontCount}前/${rearCount}后`,
      expectedValue: '前后均衡',
      unit: 'count',
      reason: `前后连接数量不均衡：前端 ${frontCount} 根，后端 ${rearCount} 根。一侧为 0。`,
      teachingNote:
        '前后对称性要求前后端都有钢丝绳连接，防止货物在纵向方向上受力不均。',
    })
  } else if (frCountDiff > 1) {
    checks.push({
      checkId: 'front_rear_symmetry',
      status: 'fail',
      passed: false,
      actualValue: `${frontCount}前/${rearCount}后`,
      expectedValue: '前后差值≤1',
      unit: 'count',
      reason: `前后连接数量差异过大：前端 ${frontCount} 根，后端 ${rearCount} 根。`,
      teachingNote: '前后两端的钢丝绳数量应基本一致，确保纵向约束力均匀分布。',
    })
  } else {
    checks.push({
      checkId: 'front_rear_symmetry',
      status: 'pass',
      passed: true,
      actualValue: `${frontCount}前/${rearCount}后`,
      expectedValue: '前后均衡',
      unit: 'count',
      reason: `前后连接数量均衡：前端 ${frontCount} 根，后端 ${rearCount} 根。`,
      teachingNote: '前后对称性通过。',
    })
  }

  const frontAngles = frontConnections.map((c) => c.angleDeg)
  const rearAngles = rearConnections.map((c) => c.angleDeg)
  const frontAvg = frontAngles.reduce((a, b) => a + b, 0) / frontAngles.length
  const rearAvg = rearAngles.reduce((a, b) => a + b, 0) / rearAngles.length
  const frAngleDiff = Math.abs(frontAvg - rearAvg)

  if (
    frontCount > 0 &&
    rearCount > 0 &&
    frAngleDiff > config.maxFrontRearAngleDiffDeg
  ) {
    const existingCheck = checks.find(
      (c) => c.checkId === 'front_rear_symmetry',
    )
    if (existingCheck && existingCheck.passed) {
      existingCheck.status = 'fail'
      existingCheck.passed = false
      existingCheck.reason += ` 前后平均夹角差值 ${frAngleDiff.toFixed(1)}° 超过阈值 ${config.maxFrontRearAngleDiffDeg}°。`
    }
  }

  return checks
}

function checkConnectionCompleteness(
  connections: LashingArrangementRuleInputConnection[],
  config: LashingArrangementRuleConfig,
): LashingRuleCheck {
  const count = connections.length

  if (count < config.minConnections) {
    return {
      checkId: 'connection_completeness',
      status: 'blocked',
      passed: false,
      actualValue: count,
      expectedValue: config.minConnections,
      unit: 'count',
      reason: `连接数量不足：当前 ${count} 根，最少需要 ${config.minConnections} 根。`,
      teachingNote: `绑扎加固至少需要 ${config.minConnections} 根钢丝绳才能形成有效约束。`,
    }
  }

  if (count < config.expectedConnectionCount) {
    return {
      checkId: 'connection_completeness',
      status: 'pass_with_warning',
      passed: true,
      actualValue: count,
      expectedValue: config.expectedConnectionCount,
      unit: 'count',
      reason: `连接数量 ${count} 根，少于建议的 ${config.expectedConnectionCount} 根，但满足最低要求。`,
      teachingNote: `建议创建 ${config.expectedConnectionCount} 根钢丝绳连接以获得最佳绑扎效果。`,
    }
  }

  return {
    checkId: 'connection_completeness',
    status: 'pass',
    passed: true,
    actualValue: count,
    expectedValue: config.expectedConnectionCount,
    unit: 'count',
    reason: `连接数量 ${count} 根，满足要求。`,
    teachingNote: '连接数量满足要求。',
  }
}

export function evaluateLashingArrangementRules(
  input: LashingArrangementRuleInput,
): LashingArrangementRuleResult {
  const checks: LashingRuleCheck[] = []
  const failureReasons: string[] = []

  const completenessCheck = checkConnectionCompleteness(
    input.connections,
    input.config,
  )
  checks.push(completenessCheck)

  if (input.connections.length === 0) {
    return {
      ruleId: 'lashing_angle_inverted_v_symmetry',
      status: 'blocked',
      passed: false,
      canContinue: false,
      mustAdjustConnections: true,
      checks,
      failureReasons: ['没有钢丝绳连接，无法进行规则检查。'],
      nextAction: '请先创建钢丝绳连接。',
      teachingNote: '绑扎布置规则检查需要至少一根钢丝绳连接。',
      evaluatedAt: now(),
      engineVersion: ENGINE_VERSION,
    }
  }

  const hasInvalidAngle = input.connections.some(
    (c) => !isFinite(c.angleDeg) || isNaN(c.angleDeg),
  )
  if (hasInvalidAngle) {
    checks.push({
      checkId: 'parameter_completeness',
      status: 'blocked',
      passed: false,
      reason: '存在无效的夹角值（NaN 或 Infinity），无法进行规则检查。',
      teachingNote: '所有钢丝绳必须有有效的夹角值才能进行规则判定。',
    })
    return {
      ruleId: 'lashing_angle_inverted_v_symmetry',
      status: 'blocked',
      passed: false,
      canContinue: false,
      mustAdjustConnections: true,
      checks,
      failureReasons: ['存在无效的夹角值。'],
      nextAction: '请检查钢丝绳连接，确保所有夹角有效。',
      teachingNote: '存在无效夹角，无法进行规则判定。',
      evaluatedAt: now(),
      engineVersion: ENGINE_VERSION,
    }
  }

  const angleCheck = checkAngleLimit(input.connections, input.config)
  checks.push(angleCheck)
  if (!angleCheck.passed) {
    failureReasons.push(angleCheck.reason)
  }

  const invertedVCheck = checkInvertedVArrangement(input.connections)
  checks.push(invertedVCheck)
  if (!invertedVCheck.passed) {
    failureReasons.push(invertedVCheck.reason)
  }

  const symmetryChecks = checkSymmetry(input.connections, input.config)
  for (const sc of symmetryChecks) {
    checks.push(sc)
    if (!sc.passed) {
      failureReasons.push(sc.reason)
    }
  }

  const allPassed = checks.every((c) => c.passed)
  const anyFailed = checks.some((c) => c.status === 'fail')
  const anyBlocked = checks.some((c) => c.status === 'blocked')

  let status: LashingRuleStatus
  if (anyBlocked) {
    status = 'blocked'
  } else if (anyFailed) {
    status = 'fail'
  } else if (allPassed) {
    const hasWarning = checks.some((c) => c.status === 'pass_with_warning')
    status = hasWarning ? 'pass_with_warning' : 'pass'
  } else {
    status = 'fail'
  }

  const canContinue = allPassed && !anyBlocked
  const mustAdjustConnections = !canContinue

  let nextAction: string
  if (canContinue) {
    nextAction =
      '所有绑扎布置规则通过，可以进入下一步（Day90 紧固葫芦和防磨衬垫收尾）。'
  } else if (anyBlocked) {
    nextAction = '请检查连接完整性，确保所有参数有效。'
  } else {
    nextAction = `请调整钢丝绳连接：${failureReasons.join('；')}`
  }

  return {
    ruleId: 'lashing_angle_inverted_v_symmetry',
    status,
    passed: allPassed,
    canContinue,
    mustAdjustConnections,
    checks,
    failureReasons,
    nextAction,
    teachingNote:
      '绑扎布置规则检查包括夹角限制、倒八字布置和对称性三个方面。所有规则通过才能进入下一步。',
    evaluatedAt: now(),
    engineVersion: ENGINE_VERSION,
  }
}

export function formatLashingRuleFailureReason(
  result: LashingArrangementRuleResult,
): string {
  if (result.passed) {
    return '所有规则通过。'
  }
  return result.failureReasons.join('\n')
}

export function createDefaultLashingRuleConfig(): LashingArrangementRuleConfig {
  return { ...defaultLashingRuleConfig }
}

export function createLashingRuleOperationLog(
  action: LashingRuleOperationLog['action'],
  opts: {
    ruleResultId?: string
    result: LashingRuleOperationLog['result']
    message: string
    beforeValue?: string
    afterValue?: string
  },
): LashingRuleOperationLog {
  return {
    id: `lashing-rule-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    ruleResultId: opts.ruleResultId,
    result: opts.result,
    message: opts.message,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    createdAt: now(),
  }
}
