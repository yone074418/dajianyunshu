import { z } from 'zod'

const finiteNumber = z.number().finite()

export const loadingRecoveryStatusSchema = z.enum([
  'idle',
  'changed',
  'error',
  'undo_available',
  'reset',
  'recovered',
  'blocked',
])

export const loadingSnapshotSchema = z.object({
  id: z.string().trim().min(1),
  cargoPlacementDraftId: z.string().trim().min(1),
  cargoPosition: z.object({
    x: finiteNumber,
    y: finiteNumber,
    z: finiteNumber,
  }),
  centerOffset: z
    .object({
      offsetXM: finiteNumber,
      offsetZM: finiteNumber,
      absoluteOffsetM: finiteNumber.min(0),
    })
    .optional(),
  canContinue: z.boolean().optional(),
  reason: z.string(),
  createdAt: z.string().datetime(),
})

export const loadingRecoveryErrorSchema = z.object({
  code: z.enum([
    'missing_initial_snapshot',
    'missing_current_snapshot',
    'undo_stack_empty',
    'reset_not_available',
    'recovery_target_missing',
    'cannot_restore_invalid_snapshot',
    'derived_state_recalculation_failed',
  ]),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})

export const loadingRecoveryStateSchema = z.object({
  id: z.string().trim().min(1),
  routeId: z.string().trim().min(1).optional(),
  attemptId: z.string().trim().min(1).optional(),
  initialSnapshot: loadingSnapshotSchema,
  currentSnapshot: loadingSnapshotSchema,
  lastValidSnapshot: loadingSnapshotSchema.optional(),
  undoStack: z.array(loadingSnapshotSchema),
  status: loadingRecoveryStatusSchema,
  lastError: loadingRecoveryErrorSchema.optional(),
  logsPreserved: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const loadingRecoveryOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  recoveryStateId: z.string().trim().min(1),
  routeId: z.string().trim().min(1).optional(),
  action: z.enum([
    'view_loading_recovery',
    'snapshot_created',
    'undo_last_action',
    'reset_loading_step',
    'recover_from_error',
    'restore_last_valid_state',
    'recalculate_derived_state',
    'undo_blocked',
    'reset_blocked',
    'recovery_blocked',
  ]),
  beforeSnapshotId: z.string().optional(),
  afterSnapshotId: z.string().optional(),
  resultStatus: loadingRecoveryStatusSchema,
  message: z.string(),
  createdAt: z.string().datetime(),
})
