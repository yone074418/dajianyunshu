import { centerOfGravityHintInputSchema } from '../../schemas/center-of-gravity'
import type {
  CenterOfGravityHintInput,
  CenterOfGravityHintResult,
  CenterOfGravityOperationLog,
  CenterOfGravityValidationResult,
  CenterOfGravityVector,
  CenterOffsetDirection,
} from '../../types/center-of-gravity'

const now = () => new Date().toISOString()

const TOLERANCE_M = 0.05

export function validateCenterOfGravityInput(
  input: unknown,
): CenterOfGravityValidationResult {
  const parsed = centerOfGravityHintInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data }
}

function isFiniteVector(v: CenterOfGravityVector): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
}

export function calculateCargoCenterOfGravity(
  input: CenterOfGravityHintInput,
): CenterOfGravityVector {
  return { ...input.cargoPosition }
}

export function calculateVehicleCenterPoint(
  input: CenterOfGravityHintInput,
): CenterOfGravityVector {
  return { ...input.vehicleCenter }
}

export function calculateCenterOffset(input: CenterOfGravityHintInput): {
  offsetXM: number
  offsetZM: number
  absoluteOffsetM: number
} {
  const cargoCenter = calculateCargoCenterOfGravity(input)
  const vehicleCenter = calculateVehicleCenterPoint(input)
  const offsetXM = cargoCenter.x - vehicleCenter.x
  const offsetZM = cargoCenter.z - vehicleCenter.z
  const absoluteOffsetM = Math.sqrt(offsetXM * offsetXM + offsetZM * offsetZM)
  return { offsetXM, offsetZM, absoluteOffsetM }
}

export function formatCenterOffset(valueM: number, unit: 'm' | 'cm'): string {
  if (!Number.isFinite(valueM)) return `-- ${unit}`
  const value = unit === 'cm' ? valueM * 100 : valueM
  return `${value.toFixed(unit === 'cm' ? 1 : 3)} ${unit}`
}

export function getOffsetDirection(
  offsetXM: number,
  offsetZM: number,
  toleranceM: number = TOLERANCE_M,
): CenterOffsetDirection {
  if (!Number.isFinite(offsetXM) || !Number.isFinite(offsetZM)) {
    return 'unknown'
  }

  const absX = Math.abs(offsetXM)
  const absZ = Math.abs(offsetZM)
  const isCenteredX = absX <= toleranceM
  const isCenteredZ = absZ <= toleranceM

  if (isCenteredX && isCenteredZ) return 'centered'

  const xDir =
    offsetXM > toleranceM ? 'right' : offsetXM < -toleranceM ? 'left' : null
  const zDir =
    offsetZM > toleranceM ? 'rear' : offsetZM < -toleranceM ? 'front' : null

  if (xDir && zDir) {
    if (xDir === 'right' && zDir === 'rear') return 'rear_right'
    if (xDir === 'right' && zDir === 'front') return 'front_right'
    if (xDir === 'left' && zDir === 'rear') return 'rear_left'
    if (xDir === 'left' && zDir === 'front') return 'front_left'
  }

  if (xDir === 'right') return 'right'
  if (xDir === 'left') return 'left'
  if (zDir === 'rear') return 'rear'
  if (zDir === 'front') return 'front'

  return 'centered'
}

export function getDirectionText(direction: CenterOffsetDirection): string {
  const map: Record<CenterOffsetDirection, string> = {
    centered: '居中',
    left: '左偏',
    right: '右偏',
    front: '前偏',
    rear: '后偏',
    front_left: '左前偏',
    front_right: '右前偏',
    rear_left: '左后偏',
    rear_right: '右后偏',
    unknown: '未知',
  }
  return map[direction]
}

export function calculateCenterOfGravityHint(
  input: CenterOfGravityHintInput,
): CenterOfGravityHintResult {
  const validation = centerOfGravityHintInputSchema.safeParse(input)
  if (!validation.success) {
    return blockedHintResult(
      input,
      'missing_parameter',
      validation.error.issues.map((i) => i.message).join('; '),
    )
  }

  const validInput = validation.data

  if (!isFiniteVector(validInput.cargoPosition)) {
    return blockedHintResult(
      validInput,
      'invalid_parameter',
      'cargo position contains non-finite values',
    )
  }

  if (!isFiniteVector(validInput.vehicleCenter)) {
    return blockedHintResult(
      validInput,
      'invalid_parameter',
      'vehicle center contains non-finite values',
    )
  }

  const cargoCenter = calculateCargoCenterOfGravity(validInput)
  const vehicleCenter = calculateVehicleCenterPoint(validInput)
  const { offsetXM, offsetZM, absoluteOffsetM } =
    calculateCenterOffset(validInput)
  const unit = validInput.unit
  const direction = getOffsetDirection(offsetXM, offsetZM)
  const directionText = getDirectionText(direction)
  const isCentered = direction === 'centered'

  return {
    cargoCenter,
    vehicleCenter,
    offsetXM,
    offsetZM,
    absoluteOffsetM,
    offsetXText: formatCenterOffset(offsetXM, unit),
    offsetZText: formatCenterOffset(offsetZM, unit),
    absoluteOffsetText: formatCenterOffset(absoluteOffsetM, unit),
    unit,
    direction,
    directionText,
    visualHint: {
      arrowFrom: { ...vehicleCenter },
      arrowTo: { ...cargoCenter },
      label: isCentered
        ? `居中 (偏移 ${formatCenterOffset(absoluteOffsetM, unit)})`
        : `${directionText} (横向 ${formatCenterOffset(offsetXM, unit)}, 纵向 ${formatCenterOffset(offsetZM, unit)})`,
    },
    status: isCentered ? 'centered' : 'valid',
    teachingNote:
      '本提示为教学简化计算，以货物位置作为重心点，以车板中心作为车组中心。不替代真实工程重心校核。',
    calculatedAt: now(),
  }
}

function blockedHintResult(
  input: Pick<
    CenterOfGravityHintInput,
    'cargoPosition' | 'vehicleCenter' | 'unit'
  >,
  status: 'missing_parameter' | 'invalid_parameter',
  reason: string,
): CenterOfGravityHintResult {
  const unit = input.unit
  const zero = { x: 0, y: 0, z: 0 }
  return {
    cargoCenter: { ...input.cargoPosition },
    vehicleCenter: { ...input.vehicleCenter },
    offsetXM: 0,
    offsetZM: 0,
    absoluteOffsetM: 0,
    offsetXText: `-- ${unit}`,
    offsetZText: `-- ${unit}`,
    absoluteOffsetText: `-- ${unit}`,
    unit,
    direction: 'unknown',
    directionText: '未知',
    visualHint: { arrowFrom: zero, arrowTo: zero, label: reason },
    status,
    teachingNote: reason,
    calculatedAt: now(),
  }
}

export function createCenterOfGravityOperationLog(
  action: CenterOfGravityOperationLog['action'],
  draftId: string,
  result: CenterOfGravityHintResult,
  beforeValue?: string,
  afterValue?: string,
): CenterOfGravityOperationLog {
  return {
    id: `${draftId}-${action}-${Date.now()}`,
    draftId,
    action,
    beforeValue,
    afterValue,
    resultStatus: result.status,
    message:
      action === 'center_hint_blocked'
        ? result.teachingNote
        : action === 'view_center_of_gravity_hint'
          ? 'Center of gravity hint panel viewed'
          : `Offset: X=${result.offsetXText}, Z=${result.offsetZText}, direction=${result.directionText}`,
    createdAt: now(),
  }
}
