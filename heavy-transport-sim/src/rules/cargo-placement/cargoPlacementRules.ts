import { cargoPlacementInputSchema } from '../../schemas/cargo-placement'
import type {
  CargoFootprint,
  CargoPlacementDraft,
  CargoPlacementInput,
  CargoPlacementMoveResult,
  CargoPlacementOperationLog,
  CargoPlacementOperationLog as OperationLog,
  CargoPlacementValidationResult,
  CargoPlacementVector,
} from '../../types/cargo-placement'

const now = () => new Date().toISOString()
const toJson = (value: unknown) => JSON.stringify(value)

function isFinitePosition(position: CargoPlacementVector): boolean {
  return (
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    Number.isFinite(position.z)
  )
}

function cloneDraft(draft: CargoPlacementDraft): CargoPlacementDraft {
  return {
    ...draft,
    position: { ...draft.position },
    lastError: draft.lastError
      ? {
          ...draft.lastError,
          attemptedPosition: draft.lastError.attemptedPosition
            ? { ...draft.lastError.attemptedPosition }
            : undefined,
        }
      : undefined,
  }
}

export function validateCargoPlacementInput(
  input: unknown,
): CargoPlacementValidationResult {
  const parsed = cargoPlacementInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }

  const initialArea = isCargoWithinAllowedArea(
    parsed.data,
    parsed.data.initialPosition,
  )
  if (!initialArea.accepted) {
    return {
      success: false,
      errors: ['initialPosition must place the full cargo inside allowedArea'],
    }
  }

  return { success: true, data: parsed.data }
}

export function createCargoPlacementDraft(
  input: CargoPlacementInput,
): CargoPlacementDraft {
  const createdAt = now()
  return {
    id: `${input.cargoId}-placement-draft`,
    cargoId: input.cargoId,
    position: { ...input.initialPosition },
    rotationYDeg: 0,
    status: 'idle',
    createdAt,
    updatedAt: createdAt,
  }
}

export function calculateCargoFootprint(
  input: CargoPlacementInput,
  position: CargoPlacementVector,
): CargoFootprint {
  return {
    minX: position.x - input.cargoSizeM.length / 2,
    maxX: position.x + input.cargoSizeM.length / 2,
    minZ: position.z - input.cargoSizeM.width / 2,
    maxZ: position.z + input.cargoSizeM.width / 2,
  }
}

export function isCargoWithinAllowedArea(
  input: CargoPlacementInput,
  position: CargoPlacementVector,
): { accepted: boolean; footprint?: CargoFootprint; reason: string } {
  if (!isFinitePosition(position)) {
    return { accepted: false, reason: 'invalid position' }
  }

  const footprint = calculateCargoFootprint(input, position)
  const accepted =
    footprint.minX >= input.allowedArea.minX &&
    footprint.maxX <= input.allowedArea.maxX &&
    footprint.minZ >= input.allowedArea.minZ &&
    footprint.maxZ <= input.allowedArea.maxZ

  return {
    accepted,
    footprint,
    reason: accepted
      ? 'within allowed area'
      : 'cargo footprint is outside allowed area',
  }
}

export function detectCargoVehicleCollision(
  input: CargoPlacementInput,
  position: CargoPlacementVector,
): { collides: boolean; collisionBoxId?: string; reason: string } {
  if (!isFinitePosition(position)) {
    return { collides: true, reason: 'invalid position' }
  }

  const footprint = calculateCargoFootprint(input, position)
  const collisionBox = input.vehicleCollisionBoxes.find((box) => {
    const xOverlaps = footprint.minX < box.maxX && footprint.maxX > box.minX
    const zOverlaps = footprint.minZ < box.maxZ && footprint.maxZ > box.minZ
    return xOverlaps && zOverlaps
  })

  return collisionBox
    ? {
        collides: true,
        collisionBoxId: collisionBox.id,
        reason: `cargo collides with vehicle zone: ${collisionBox.label}`,
      }
    : { collides: false, reason: 'no vehicle collision' }
}

export function moveCargoWithinPlacementArea(
  draft: CargoPlacementDraft,
  input: CargoPlacementInput,
  nextPosition: CargoPlacementVector,
): CargoPlacementMoveResult {
  const previousPosition = { ...draft.position }
  const validation = validateCargoPlacementInput(input)
  if (validation.success === false) {
    return blockedResult(
      draft,
      previousPosition,
      nextPosition,
      'blocked',
      'movement_not_allowed',
      validation.errors.join('; '),
    )
  }

  if (!isFinitePosition(nextPosition)) {
    return blockedResult(
      draft,
      previousPosition,
      nextPosition,
      'blocked',
      'invalid_position',
      'invalid position',
    )
  }

  const area = isCargoWithinAllowedArea(input, nextPosition)
  if (!area.accepted) {
    return blockedResult(
      draft,
      previousPosition,
      nextPosition,
      'out_of_bounds',
      'outside_allowed_area',
      'cargo footprint is outside allowed area',
    )
  }

  const collision = detectCargoVehicleCollision(input, nextPosition)
  if (collision.collides) {
    return blockedResult(
      draft,
      previousPosition,
      nextPosition,
      'collision_blocked',
      'collision_with_vehicle',
      collision.reason,
    )
  }

  return {
    accepted: true,
    draft: {
      ...cloneDraft(draft),
      position: { ...nextPosition },
      status: 'valid',
      lastError: undefined,
      updatedAt: now(),
    },
    previousPosition,
    attemptedPosition: { ...nextPosition },
    reason: 'Movement accepted',
    feedbackType: 'success',
  }
}

function blockedResult(
  draft: CargoPlacementDraft,
  previousPosition: CargoPlacementVector,
  attemptedPosition: CargoPlacementVector,
  status: CargoPlacementDraft['status'],
  code: NonNullable<CargoPlacementDraft['lastError']>['code'],
  reason: string,
): CargoPlacementMoveResult {
  const timestamp = now()
  return {
    accepted: false,
    draft: {
      ...cloneDraft(draft),
      position: previousPosition,
      status,
      lastError: {
        code,
        message: reason,
        attemptedPosition: { ...attemptedPosition },
        createdAt: timestamp,
      },
      updatedAt: timestamp,
    },
    previousPosition,
    attemptedPosition: { ...attemptedPosition },
    reason,
    feedbackType: status === 'blocked' ? 'blocked' : 'error',
  }
}

export function resetCargoPlacement(
  draft: CargoPlacementDraft,
  input: CargoPlacementInput,
): CargoPlacementDraft {
  return {
    ...cloneDraft(draft),
    position: { ...input.initialPosition },
    status: 'idle',
    lastError: undefined,
    updatedAt: now(),
  }
}

export function createCargoPlacementOperationLog(
  action: OperationLog['action'],
  result: CargoPlacementMoveResult,
): CargoPlacementOperationLog {
  return {
    id: `${result.draft.id}-${action}-${Date.now()}`,
    draftId: result.draft.id,
    action,
    beforeValue: toJson(result.previousPosition),
    afterValue: result.accepted ? toJson(result.draft.position) : undefined,
    attemptedValue: toJson(result.attemptedPosition),
    resultStatus: result.draft.status,
    message: result.reason,
    createdAt: now(),
  }
}

export function createCargoPlacementViewLog(
  draft: CargoPlacementDraft,
): CargoPlacementOperationLog {
  return {
    id: `${draft.id}-view-${Date.now()}`,
    draftId: draft.id,
    action: 'view_cargo_placement',
    resultStatus: draft.status,
    message: 'Cargo placement scene viewed',
    createdAt: now(),
  }
}
