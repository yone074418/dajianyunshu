import { z } from 'zod'

const finiteNumber = z.number().finite()
const positiveFiniteNumber = finiteNumber.positive()
const vectorSchema = z.object({
  x: finiteNumber,
  y: finiteNumber,
  z: finiteNumber,
})

const hydraulicRegionConfigSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  positionFactor: z.enum([
    'front',
    'middle',
    'rear',
    'left',
    'right',
    'center',
  ]),
  baseShare: finiteNumber.min(0),
})

export const loadFeedbackInputSchema = z.object({
  cargoId: z.string().trim().min(1),
  cargoName: z.string().trim().min(1),
  cargoMassT: positiveFiniteNumber,
  cargoPosition: vectorSchema,
  cargoSizeM: z.object({
    length: positiveFiniteNumber,
    width: positiveFiniteNumber,
    height: positiveFiniteNumber,
  }),
  vehicleCenter: vectorSchema,
  vehicleDeck: z.object({
    deckLengthM: positiveFiniteNumber,
    deckWidthM: positiveFiniteNumber,
    deckHeightM: positiveFiniteNumber.optional(),
  }),
  centerOffset: z.object({
    offsetXM: finiteNumber,
    offsetZM: finiteNumber,
    absoluteOffsetM: finiteNumber,
  }),
  hydraulicRegions: z.array(hydraulicRegionConfigSchema).min(3),
  feedbackMode: z.enum([
    'teaching_hydraulic_gauge',
    'teaching_load_distribution',
    'region_percentage',
  ]),
  source: z.enum([
    'cargo_placement_draft',
    'center_of_gravity_hint',
    'hydraulic_support_regions',
    'teaching_config',
    'manual_demo',
  ]),
})

export const loadFeedbackStatusSchema = z.enum([
  'valid',
  'warning',
  'missing_parameter',
  'invalid_parameter',
  'blocked',
])

export const hydraulicGaugeReadingSchema = z.object({
  regionId: z.string(),
  regionName: z.string(),
  loadT: finiteNumber,
  loadKN: finiteNumber,
  percentage: finiteNumber,
  displayValue: z.string(),
  unit: z.enum(['t', 'kN', '%']),
  trend: z.enum(['increased', 'decreased', 'unchanged']),
  hint: z.string(),
})

export const loadFeedbackResultSchema = z.object({
  id: z.string(),
  cargoId: z.string(),
  readings: z.array(hydraulicGaugeReadingSchema).min(3),
  totalLoadT: finiteNumber,
  totalLoadKN: finiteNumber,
  maxRegionLoadT: finiteNumber,
  minRegionLoadT: finiteNumber,
  imbalancePercentage: finiteNumber,
  offsetXM: finiteNumber,
  offsetZM: finiteNumber,
  absoluteOffsetM: finiteNumber,
  status: loadFeedbackStatusSchema,
  summary: z.string(),
  teachingNote: z.string(),
  calculatedAt: z.string().datetime(),
})
