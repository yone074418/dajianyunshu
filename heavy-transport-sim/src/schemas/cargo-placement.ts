import { z } from 'zod'

const finiteNumber = z.number().finite()
const positiveFiniteNumber = finiteNumber.positive()
const positionSchema = z.object({
  x: finiteNumber,
  y: finiteNumber,
  z: finiteNumber,
})
const areaSchema = z
  .object({
    minX: finiteNumber,
    maxX: finiteNumber,
    minZ: finiteNumber,
    maxZ: finiteNumber,
  })
  .superRefine((area, ctx) => {
    if (area.minX >= area.maxX) {
      ctx.addIssue({
        code: 'custom',
        message: 'allowedArea minX must be less than maxX',
        path: ['minX'],
      })
    }
    if (area.minZ >= area.maxZ) {
      ctx.addIssue({
        code: 'custom',
        message: 'allowedArea minZ must be less than maxZ',
        path: ['minZ'],
      })
    }
  })

export const cargoPlacementInputSchema = z.object({
  cargoId: z.string().trim().min(1),
  cargoName: z.string().trim().min(1),
  cargoSizeM: z.object({
    length: positiveFiniteNumber,
    width: positiveFiniteNumber,
    height: positiveFiniteNumber,
  }),
  vehicleDeck: z.object({
    deckLengthM: positiveFiniteNumber,
    deckWidthM: positiveFiniteNumber,
    deckHeightM: positiveFiniteNumber.optional(),
  }),
  initialPosition: positionSchema,
  allowedArea: areaSchema,
  vehicleCollisionBoxes: z.array(
    areaSchema.extend({
      id: z.string().trim().min(1),
      label: z.string().trim().min(1),
    }),
  ),
  source: z.enum([
    'final_vehicle_configuration',
    'unique_transport_case',
    'teaching_config',
    'manual_demo',
  ]),
})

export const cargoPlacementStatusSchema = z.enum([
  'idle',
  'moving',
  'valid',
  'out_of_bounds',
  'collision_blocked',
  'blocked',
])

export const cargoPlacementErrorSchema = z.object({
  code: z.enum([
    'outside_allowed_area',
    'collision_with_vehicle',
    'missing_cargo_data',
    'missing_vehicle_deck',
    'invalid_position',
    'movement_not_allowed',
  ]),
  message: z.string().trim().min(1),
  attemptedPosition: positionSchema.optional(),
  createdAt: z.string().datetime(),
})

export const cargoPlacementDraftSchema = z.object({
  id: z.string().trim().min(1),
  cargoId: z.string().trim().min(1),
  routeId: z.string().trim().min(1).optional(),
  finalVehicleConfigurationId: z.string().trim().min(1).optional(),
  position: positionSchema,
  rotationYDeg: finiteNumber.optional(),
  status: cargoPlacementStatusSchema,
  lastError: cargoPlacementErrorSchema.optional(),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
})
