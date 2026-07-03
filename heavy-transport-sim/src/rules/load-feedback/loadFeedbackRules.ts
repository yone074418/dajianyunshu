import { loadFeedbackInputSchema } from '../../schemas/load-feedback'
import type {
  HydraulicGaugeReading,
  LoadFeedbackInput,
  LoadFeedbackOperationLog,
  LoadFeedbackResult,
  LoadFeedbackStatus,
  LoadFeedbackValidationResult,
} from '../../types/load-feedback'

const now = () => new Date().toISOString()
const T_TO_KN = 9.8

export function validateLoadFeedbackInput(
  input: unknown,
): LoadFeedbackValidationResult {
  const parsed = loadFeedbackInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function normalizeReadings(
  readings: HydraulicGaugeReading[],
  totalMassT: number,
): HydraulicGaugeReading[] {
  const sum = readings.reduce((s, r) => s + r.loadT, 0)
  if (sum <= 0 || totalMassT <= 0) return readings
  const factor = totalMassT / sum
  return readings.map((r) => {
    const loadT = clampNonNegative(r.loadT * factor)
    const loadKN = loadT * T_TO_KN
    const percentage = totalMassT > 0 ? (loadT / totalMassT) * 100 : 0
    return {
      ...r,
      loadT: round2(loadT),
      loadKN: round2(loadKN),
      percentage: round2(percentage),
      displayValue: `${round2(loadT)} t`,
    }
  })
}

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

export function calculateTeachingLoadDistribution(
  input: LoadFeedbackInput,
): LoadFeedbackResult {
  const validation = loadFeedbackInputSchema.safeParse(input)
  if (!validation.success) {
    return blockedResult(
      input,
      'missing_parameter',
      validation.error.issues.map((i) => i.message).join('; '),
    )
  }

  const validInput = validation.data
  const { cargoMassT, centerOffset, vehicleDeck, hydraulicRegions } = validInput

  if (!Number.isFinite(cargoMassT) || cargoMassT <= 0) {
    return blockedResult(
      validInput,
      'invalid_parameter',
      'cargo mass must be positive',
    )
  }

  const regionCount = hydraulicRegions.length
  const baseLoadT = cargoMassT / regionCount
  const { offsetZM, offsetXM } = centerOffset
  const deckLengthFactor =
    vehicleDeck.deckLengthM > 0 ? vehicleDeck.deckLengthM : 1
  const deckWidthFactor =
    vehicleDeck.deckWidthM > 0 ? vehicleDeck.deckWidthM : 1

  const rawReadings: HydraulicGaugeReading[] = hydraulicRegions.map(
    (region) => {
      let adjustmentT = 0

      if (region.positionFactor === 'front') {
        adjustmentT = (-offsetZM / deckLengthFactor) * cargoMassT * 0.5
      } else if (region.positionFactor === 'rear') {
        adjustmentT = (offsetZM / deckLengthFactor) * cargoMassT * 0.5
      } else if (region.positionFactor === 'middle') {
        adjustmentT = (-Math.abs(offsetXM) / deckWidthFactor) * cargoMassT * 0.2
      } else if (region.positionFactor === 'left') {
        adjustmentT = (-offsetXM / deckWidthFactor) * cargoMassT * 0.3
      } else if (region.positionFactor === 'right') {
        adjustmentT = (offsetXM / deckWidthFactor) * cargoMassT * 0.3
      }

      const loadT = clampNonNegative(baseLoadT + adjustmentT)
      const loadKN = loadT * T_TO_KN
      const percentage = cargoMassT > 0 ? (loadT / cargoMassT) * 100 : 0

      return {
        regionId: region.id,
        regionName: region.name,
        loadT: round2(loadT),
        loadKN: round2(loadKN),
        percentage: round2(percentage),
        displayValue: `${round2(loadT)} t`,
        unit: 't' as const,
        trend: 'unchanged' as const,
        hint: `${region.name}: ${round2(loadT)}t (${round2(percentage)}%)`,
      }
    },
  )

  const normalized = normalizeReadings(rawReadings, cargoMassT)
  const totalLoadT = round2(normalized.reduce((s, r) => s + r.loadT, 0))
  const totalLoadKN = round2(totalLoadT * T_TO_KN)
  const loads = normalized.map((r) => r.loadT)
  const maxRegionLoadT = Math.max(...loads)
  const minRegionLoadT = Math.min(...loads)
  const imbalancePercentage =
    totalLoadT > 0
      ? round2(((maxRegionLoadT - minRegionLoadT) / totalLoadT) * 100)
      : 0

  return {
    id: `${validInput.cargoId}-load-feedback-${Date.now()}`,
    cargoId: validInput.cargoId,
    readings: normalized,
    totalLoadT,
    totalLoadKN,
    maxRegionLoadT: round2(maxRegionLoadT),
    minRegionLoadT: round2(minRegionLoadT),
    imbalancePercentage,
    offsetXM: centerOffset.offsetXM,
    offsetZM: centerOffset.offsetZM,
    absoluteOffsetM: centerOffset.absoluteOffsetM,
    status: 'valid',
    summary: `总载荷 ${totalLoadT}t，最大区域 ${round2(maxRegionLoadT)}t，最小区域 ${round2(minRegionLoadT)}t，不平衡率 ${imbalancePercentage}%`,
    teachingNote:
      '本反馈为教学简化计算，基于货物偏移量分配区域载荷。不替代真实液压压力或轴载工程校核。',
    calculatedAt: now(),
  }
}

function blockedResult(
  input: Pick<LoadFeedbackInput, 'cargoId' | 'cargoMassT' | 'hydraulicRegions'>,
  status: LoadFeedbackStatus,
  reason: string,
): LoadFeedbackResult {
  const readings: HydraulicGaugeReading[] = input.hydraulicRegions.map((r) => ({
    regionId: r.id,
    regionName: r.name,
    loadT: 0,
    loadKN: 0,
    percentage: 0,
    displayValue: '-- t',
    unit: 't' as const,
    trend: 'unchanged' as const,
    hint: reason,
  }))
  return {
    id: `${input.cargoId}-load-feedback-blocked`,
    cargoId: input.cargoId,
    readings,
    totalLoadT: 0,
    totalLoadKN: 0,
    maxRegionLoadT: 0,
    minRegionLoadT: 0,
    imbalancePercentage: 0,
    offsetXM: 0,
    offsetZM: 0,
    absoluteOffsetM: 0,
    status,
    summary: reason,
    teachingNote: reason,
    calculatedAt: now(),
  }
}

export function formatLoadFeedbackValue(
  value: number,
  unit: 't' | 'kN' | '%',
): string {
  if (!Number.isFinite(value)) return `-- ${unit}`
  return `${round2(value)} ${unit}`
}

export function createLoadFeedbackOperationLog(
  action: LoadFeedbackOperationLog['action'],
  draftId: string,
  result: LoadFeedbackResult,
  beforeValue?: string,
  afterValue?: string,
): LoadFeedbackOperationLog {
  return {
    id: `${draftId}-${action}-${Date.now()}`,
    draftId,
    action,
    beforeValue,
    afterValue,
    resultStatus: result.status,
    message:
      action === 'load_feedback_blocked'
        ? result.teachingNote
        : action === 'view_load_feedback'
          ? 'Load feedback panel viewed'
          : `Readings updated: ${result.summary}`,
    createdAt: now(),
  }
}
