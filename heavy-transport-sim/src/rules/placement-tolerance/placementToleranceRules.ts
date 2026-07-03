import { placementToleranceInputSchema } from '../../schemas/placement-tolerance'
import type {
  PlacementToleranceBoundaryCase,
  PlacementToleranceBoundaryPolicy,
  PlacementToleranceCheck,
  PlacementToleranceInput,
  PlacementToleranceOperationLog,
  PlacementToleranceResult,
  PlacementToleranceStatus,
  PlacementToleranceValidationResult,
} from '../../types/placement-tolerance'

const now = () => new Date().toISOString()
const ENGINE_VERSION = 'placement-tolerance-1.0.0'

export const DEFAULT_TOLERANCE: PlacementToleranceInput['tolerance'] = {
  maxOffsetXM: 0.3,
  maxOffsetZM: 0.5,
  maxAbsoluteOffsetM: 0.6,
  maxLoadImbalancePercentage: 20,
  boundaryPolicy: 'inclusive',
}

export function validatePlacementToleranceInput(
  input: unknown,
): PlacementToleranceValidationResult {
  const parsed = placementToleranceInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data }
}

function evaluateBoundary(
  actual: number,
  limit: number,
  policy: PlacementToleranceBoundaryPolicy,
  isInfinite: boolean,
): {
  boundaryCase: PlacementToleranceBoundaryCase
  status: PlacementToleranceStatus
  passed: boolean
} {
  if (isInfinite) {
    return {
      boundaryCase: 'invalid_parameter',
      status: 'blocked',
      passed: false,
    }
  }
  if (actual < limit) {
    return {
      boundaryCase: 'inside_tolerance',
      status: 'pass',
      passed: true,
    }
  }
  if (actual === limit) {
    if (policy === 'inclusive') {
      return {
        boundaryCase: 'on_boundary',
        status: 'pass_with_warning',
        passed: true,
      }
    }
    return {
      boundaryCase: 'on_boundary',
      status: 'fail',
      passed: false,
    }
  }
  return {
    boundaryCase: 'outside_tolerance',
    status: 'fail',
    passed: false,
  }
}

function checkIdToUnit(
  checkId: PlacementToleranceCheck['checkId'],
): PlacementToleranceCheck['unit'] {
  if (checkId === 'load_imbalance_tolerance') return '%'
  if (checkId === 'parameter_completeness') return ''
  return 'm'
}

export function evaluateOffsetXTolerance(
  input: PlacementToleranceInput,
): PlacementToleranceCheck {
  const { offsetXM } = input.centerOffset
  const { maxOffsetXM, boundaryPolicy } = input.tolerance
  const absOffset = Math.abs(offsetXM)

  if (!Number.isFinite(absOffset)) {
    return makeCheck(
      'offset_x_tolerance',
      null,
      maxOffsetXM,
      'invalid_parameter',
      'blocked',
      false,
      '横向偏移量不是有效数值',
    )
  }

  const { boundaryCase, status, passed } = evaluateBoundary(
    absOffset,
    maxOffsetXM,
    boundaryPolicy,
    false,
  )

  const reason =
    boundaryCase === 'inside_tolerance'
      ? `横向偏移 ${fmtM(absOffset)} 在容差 ${fmtM(maxOffsetXM)} 内`
      : boundaryCase === 'on_boundary'
        ? `横向偏移 ${fmtM(absOffset)} 恰好等于容差 ${fmtM(maxOffsetXM)} 边界`
        : `横向偏移 ${fmtM(absOffset)} 超出容差 ${fmtM(maxOffsetXM)}`

  return {
    checkId: 'offset_x_tolerance',
    status,
    passed,
    actualValue: absOffset,
    toleranceValue: maxOffsetXM,
    unit: 'm',
    boundaryCase,
    reason,
    teachingNote: '横向偏移 = |货物X - 车组中心X|，教学简化容差',
  }
}

export function evaluateOffsetZTolerance(
  input: PlacementToleranceInput,
): PlacementToleranceCheck {
  const { offsetZM } = input.centerOffset
  const { maxOffsetZM, boundaryPolicy } = input.tolerance
  const absOffset = Math.abs(offsetZM)

  if (!Number.isFinite(absOffset)) {
    return makeCheck(
      'offset_z_tolerance',
      null,
      maxOffsetZM,
      'invalid_parameter',
      'blocked',
      false,
      '纵向偏移量不是有效数值',
    )
  }

  const { boundaryCase, status, passed } = evaluateBoundary(
    absOffset,
    maxOffsetZM,
    boundaryPolicy,
    false,
  )

  const reason =
    boundaryCase === 'inside_tolerance'
      ? `纵向偏移 ${fmtM(absOffset)} 在容差 ${fmtM(maxOffsetZM)} 内`
      : boundaryCase === 'on_boundary'
        ? `纵向偏移 ${fmtM(absOffset)} 恰好等于容差 ${fmtM(maxOffsetZM)} 边界`
        : `纵向偏移 ${fmtM(absOffset)} 超出容差 ${fmtM(maxOffsetZM)}`

  return {
    checkId: 'offset_z_tolerance',
    status,
    passed,
    actualValue: absOffset,
    toleranceValue: maxOffsetZM,
    unit: 'm',
    boundaryCase,
    reason,
    teachingNote: '纵向偏移 = |货物Z - 车组中心Z|，教学简化容差',
  }
}

export function evaluateAbsoluteOffsetTolerance(
  input: PlacementToleranceInput,
): PlacementToleranceCheck {
  const { absoluteOffsetM } = input.centerOffset
  const { maxAbsoluteOffsetM, boundaryPolicy } = input.tolerance

  if (!Number.isFinite(absoluteOffsetM) || absoluteOffsetM < 0) {
    return makeCheck(
      'absolute_offset_tolerance',
      null,
      maxAbsoluteOffsetM,
      'invalid_parameter',
      'blocked',
      false,
      '总偏移量不是有效非负数值',
    )
  }

  const { boundaryCase, status, passed } = evaluateBoundary(
    absoluteOffsetM,
    maxAbsoluteOffsetM,
    boundaryPolicy,
    false,
  )

  const reason =
    boundaryCase === 'inside_tolerance'
      ? `总偏移 ${fmtM(absoluteOffsetM)} 在容差 ${fmtM(maxAbsoluteOffsetM)} 内`
      : boundaryCase === 'on_boundary'
        ? `总偏移 ${fmtM(absoluteOffsetM)} 恰好等于容差 ${fmtM(maxAbsoluteOffsetM)} 边界`
        : `总偏移 ${fmtM(absoluteOffsetM)} 超出容差 ${fmtM(maxAbsoluteOffsetM)}`

  return {
    checkId: 'absolute_offset_tolerance',
    status,
    passed,
    actualValue: absoluteOffsetM,
    toleranceValue: maxAbsoluteOffsetM,
    unit: 'm',
    boundaryCase,
    reason,
    teachingNote: '总偏移 = sqrt(横向偏移² + 纵向偏移²)，教学简化',
  }
}

export function evaluateLoadImbalanceTolerance(
  input: PlacementToleranceInput,
): PlacementToleranceCheck | null {
  const { loadFeedback, tolerance } = input
  const maxPercentage = tolerance.maxLoadImbalancePercentage

  if (maxPercentage === undefined || maxPercentage === null) {
    return null
  }

  if (!loadFeedback || loadFeedback.imbalancePercentage === undefined) {
    return makeCheck(
      'load_imbalance_tolerance',
      null,
      maxPercentage,
      'missing_parameter',
      'blocked',
      false,
      '缺少载荷不平衡百分比数据',
    )
  }

  const imbalance = loadFeedback.imbalancePercentage

  if (!Number.isFinite(imbalance) || imbalance < 0) {
    return makeCheck(
      'load_imbalance_tolerance',
      null,
      maxPercentage,
      'invalid_parameter',
      'blocked',
      false,
      '载荷不平衡百分比不是有效非负数值',
    )
  }

  const { boundaryCase, status, passed } = evaluateBoundary(
    imbalance,
    maxPercentage,
    tolerance.boundaryPolicy,
    false,
  )

  const reason =
    boundaryCase === 'inside_tolerance'
      ? `载荷不平衡 ${fmtPct(imbalance)} 在容差 ${fmtPct(maxPercentage)} 内`
      : boundaryCase === 'on_boundary'
        ? `载荷不平衡 ${fmtPct(imbalance)} 恰好等于容差 ${fmtPct(maxPercentage)} 边界`
        : `载荷不平衡 ${fmtPct(imbalance)} 超出容差 ${fmtPct(maxPercentage)}`

  return {
    checkId: 'load_imbalance_tolerance',
    status,
    passed,
    actualValue: imbalance,
    toleranceValue: maxPercentage,
    unit: '%',
    boundaryCase,
    reason,
    teachingNote: '载荷不平衡率 = (最大区域-最小区域)/总载荷×100%，教学简化',
  }
}

function parameterCompletenessCheck(
  input: PlacementToleranceInput,
): PlacementToleranceCheck {
  if (!input.cargoId || !input.cargoName) {
    return makeCheck(
      'parameter_completeness',
      null,
      null,
      'missing_parameter',
      'blocked',
      false,
      '缺少货物标识信息',
    )
  }

  if (
    !Number.isFinite(input.cargoPosition.x) ||
    !Number.isFinite(input.cargoPosition.y) ||
    !Number.isFinite(input.cargoPosition.z)
  ) {
    return makeCheck(
      'parameter_completeness',
      null,
      null,
      'invalid_parameter',
      'blocked',
      false,
      '货物位置包含非有限数值',
    )
  }

  if (
    !Number.isFinite(input.centerOffset.offsetXM) ||
    !Number.isFinite(input.centerOffset.offsetZM) ||
    !Number.isFinite(input.centerOffset.absoluteOffsetM)
  ) {
    return makeCheck(
      'parameter_completeness',
      null,
      null,
      'invalid_parameter',
      'blocked',
      false,
      '偏移量包含非有限数值',
    )
  }

  return {
    checkId: 'parameter_completeness',
    status: 'pass',
    passed: true,
    actualValue: null,
    toleranceValue: null,
    unit: '',
    boundaryCase: 'inside_tolerance',
    reason: '所有必要参数完整',
    teachingNote: '',
  }
}

export function evaluateCorrectPlacementTolerance(
  input: PlacementToleranceInput,
): PlacementToleranceResult {
  const validation = placementToleranceInputSchema.safeParse(input)
  if (!validation.success) {
    const reasons = validation.error.issues.map((i) => i.message)
    return blockedResult(
      input.cargoPlacementDraftId ?? 'unknown',
      'missing_parameter',
      reasons,
    )
  }

  const validInput = validation.data

  const paramCheck = parameterCompletenessCheck(validInput)
  if (!paramCheck.passed) {
    return blockedResult(
      validInput.cargoPlacementDraftId ?? 'unknown',
      paramCheck.boundaryCase as 'missing_parameter' | 'invalid_parameter',
      [paramCheck.reason],
    )
  }

  const checks: PlacementToleranceCheck[] = [
    paramCheck,
    evaluateOffsetXTolerance(validInput),
    evaluateOffsetZTolerance(validInput),
    evaluateAbsoluteOffsetTolerance(validInput),
  ]

  const imbalanceCheck = evaluateLoadImbalanceTolerance(validInput)
  if (imbalanceCheck) {
    checks.push(imbalanceCheck)
  }

  const failedChecks = checks.filter((c) => !c.passed)
  const warningChecks = checks.filter((c) => c.status === 'pass_with_warning')
  const hasFail = failedChecks.length > 0
  const hasWarning = warningChecks.length > 0

  let status: PlacementToleranceStatus
  let canContinue: boolean
  let mustAdjustPlacement: boolean
  let boundaryCase: PlacementToleranceBoundaryCase

  if (hasFail) {
    const blockedCheck = failedChecks.find((c) => c.status === 'blocked')
    if (blockedCheck) {
      status = 'blocked'
      boundaryCase = blockedCheck.boundaryCase
    } else {
      status = 'fail'
      boundaryCase = 'outside_tolerance'
    }
    canContinue = false
    mustAdjustPlacement = true
  } else if (hasWarning) {
    status = 'pass_with_warning'
    canContinue = true
    mustAdjustPlacement = false
    boundaryCase = 'on_boundary'
  } else {
    status = 'pass'
    canContinue = true
    mustAdjustPlacement = false
    boundaryCase = 'inside_tolerance'
  }

  const reasons = failedChecks.map((c) => c.reason)
  const summary =
    status === 'pass'
      ? '所有容差检查通过，可以继续'
      : status === 'pass_with_warning'
        ? '所有容差检查通过（边界），可以继续但请注意边界提示'
        : status === 'blocked'
          ? `参数不足，无法判定: ${reasons.join('; ')}`
          : `超出容差，需调整货物位置: ${reasons.join('; ')}`

  return {
    ruleId: 'correct_placement_tolerance',
    status,
    passed: !hasFail,
    canContinue,
    mustAdjustPlacement,
    boundaryCase,
    checks,
    summary,
    reasons,
    nextAction: canContinue
      ? '可以进入下一步操作'
      : status === 'blocked'
        ? '请补充缺失参数后重新判定'
        : '请调整货物位置至容差范围内后重新判定',
    teachingNote:
      '本判定为教学简化规则，不替代真实装车工程校核。容差值来自教学配置。',
    evaluatedAt: now(),
    engineVersion: ENGINE_VERSION,
  }
}

export function formatToleranceValue(value: number, unit: 'm' | '%'): string {
  if (!Number.isFinite(value)) return `-- ${unit}`
  if (unit === '%') return `${value.toFixed(1)}%`
  return `${value.toFixed(3)} m`
}

export function createPlacementToleranceOperationLog(
  action: PlacementToleranceOperationLog['action'],
  draftId: string,
  result: PlacementToleranceResult,
  beforeValue?: string,
  afterValue?: string,
): PlacementToleranceOperationLog {
  return {
    id: `${draftId}-${action}-${Date.now()}`,
    draftId,
    action,
    beforeValue,
    afterValue,
    resultStatus: result.status,
    message:
      action === 'placement_tolerance_blocked'
        ? `参数阻断: ${result.reasons.join('; ')}`
        : action === 'continue_blocked'
          ? `继续被阻止: ${result.reasons.join('; ')}`
          : action === 'continue_allowed'
            ? '容差判定通过，允许继续'
            : action === 'evaluate_placement_tolerance'
              ? `容差判定: ${result.summary}`
              : result.summary,
    createdAt: now(),
  }
}

function blockedResult(
  _draftId: string,
  boundaryCase: 'missing_parameter' | 'invalid_parameter',
  reasons: string[],
): PlacementToleranceResult {
  return {
    ruleId: 'correct_placement_tolerance',
    status: 'blocked',
    passed: false,
    canContinue: false,
    mustAdjustPlacement: false,
    boundaryCase,
    checks: [],
    summary: `参数不足，无法判定: ${reasons.join('; ')}`,
    reasons,
    nextAction: '请补充缺失参数后重新判定',
    teachingNote: '缺少必要数据时系统阻断判定流程',
    evaluatedAt: now(),
    engineVersion: ENGINE_VERSION,
  }
}

function makeCheck(
  checkId: PlacementToleranceCheck['checkId'],
  actualValue: number | null,
  toleranceValue: number | null,
  boundaryCase: PlacementToleranceBoundaryCase,
  status: PlacementToleranceStatus,
  passed: boolean,
  reason: string,
): PlacementToleranceCheck {
  return {
    checkId,
    status,
    passed,
    actualValue,
    toleranceValue,
    unit: checkIdToUnit(checkId),
    boundaryCase,
    reason,
    teachingNote: '',
  }
}

function fmtM(v: number): string {
  return `${v.toFixed(3)} m`
}

function fmtPct(v: number): string {
  return `${v.toFixed(1)}%`
}
