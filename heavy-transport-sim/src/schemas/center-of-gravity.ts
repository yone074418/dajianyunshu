import { z } from 'zod'

const finiteNumber = z.number().finite()
const positiveFiniteNumber = finiteNumber.positive()
const vectorSchema = z.object({
  x: finiteNumber,
  y: finiteNumber,
  z: finiteNumber,
})

export const centerOfGravityHintInputSchema = z.object({
  cargoId: z.string().trim().min(1),
  cargoName: z.string().trim().min(1),
  cargoMassT: positiveFiniteNumber.optional(),
  cargoSizeM: z.object({
    length: positiveFiniteNumber,
    width: positiveFiniteNumber,
    height: positiveFiniteNumber,
  }),
  cargoPosition: vectorSchema,
  vehicleDeck: z.object({
    deckLengthM: positiveFiniteNumber,
    deckWidthM: positiveFiniteNumber,
    deckHeightM: positiveFiniteNumber.optional(),
  }),
  vehicleCenter: vectorSchema,
  unit: z.enum(['m', 'cm']),
  source: z.enum([
    'cargo_placement_draft',
    'final_vehicle_configuration',
    'unique_transport_case',
    'teaching_config',
    'manual_demo',
  ]),
})

export const centerOffsetDirectionSchema = z.enum([
  'centered',
  'left',
  'right',
  'front',
  'rear',
  'front_left',
  'front_right',
  'rear_left',
  'rear_right',
  'unknown',
])

export const centerOfGravityHintResultSchema = z.object({
  cargoCenter: vectorSchema,
  vehicleCenter: vectorSchema,
  offsetXM: finiteNumber,
  offsetZM: finiteNumber,
  absoluteOffsetM: finiteNumber,
  offsetXText: z.string(),
  offsetZText: z.string(),
  absoluteOffsetText: z.string(),
  unit: z.enum(['m', 'cm']),
  direction: centerOffsetDirectionSchema,
  directionText: z.string(),
  visualHint: z.object({
    arrowFrom: vectorSchema,
    arrowTo: vectorSchema,
    label: z.string(),
  }),
  status: z.enum([
    'valid',
    'centered',
    'missing_parameter',
    'invalid_parameter',
    'blocked',
  ]),
  teachingNote: z.string(),
  calculatedAt: z.string().datetime(),
})
