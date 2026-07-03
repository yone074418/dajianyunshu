import { getUniqueTransportCase } from '../../domain/transportCase'
import type { LoadingSnapshot } from '../../types/loading-recovery'

const transportCase = getUniqueTransportCase()
const cargo = transportCase.cargo

export function createDefaultInitialSnapshot(): LoadingSnapshot {
  return {
    id: 'initial-snapshot-default',
    cargoPlacementDraftId: `${cargo.id}-placement-draft`,
    cargoPosition: { x: 0, y: 0, z: 0 },
    centerOffset: { offsetXM: 0, offsetZM: 0, absoluteOffsetM: 0 },
    canContinue: true,
    reason: 'Initial cargo placement',
    createdAt: new Date().toISOString(),
  }
}

export const DEFAULT_RECOVERY_ERROR_CODES = {
  MISSING_INITIAL_SNAPSHOT: 'missing_initial_snapshot' as const,
  MISSING_CURRENT_SNAPSHOT: 'missing_current_snapshot' as const,
  UNDO_STACK_EMPTY: 'undo_stack_empty' as const,
  RECOVERY_TARGET_MISSING: 'recovery_target_missing' as const,
}
