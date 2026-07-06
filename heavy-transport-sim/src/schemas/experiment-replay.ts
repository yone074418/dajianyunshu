import { z } from 'zod'
import { experimentOutcomeSchema } from './experiment-completion'

export const experimentReplayEventTypeSchema = z.enum([
  'attempt_started',
  'task_confirmed',
  'vehicle_selection_completed',
  'route_selection_completed',
  'vehicle_group_completed',
  'cargo_loading_completed',
  'lashing_completed',
  'transport_summary_completed',
  'transport_precheck_completed',
  'transport_success',
  'transport_failed',
  'attempt_submitted',
  'attempt_locked',
])

export const experimentReplayEventResultSchema = z.enum([
  'success',
  'failed',
  'blocked',
  'info',
])

export const experimentReplayEventSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1),
  eventType: experimentReplayEventTypeSchema,
  stageId: z.string().trim().min(1),
  title: z.string().trim().min(1),
  summary: z.string(),
  result: experimentReplayEventResultSchema,
  sourceRecordId: z.string().optional(),
  occurredAt: z.string().datetime(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const experimentReplaySnapshotSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    caseId: z.string().trim().min(1),
    outcome: experimentOutcomeSchema,
    isReadonly: z.literal(true),
    events: z.array(experimentReplayEventSchema),
    submittedAt: z.string().datetime(),
    lockedAt: z.string().datetime(),
    createdAt: z.string().datetime(),
  })
  .refine(
    (data) => {
      const timestamps = data.events.map((e) =>
        new Date(e.occurredAt).getTime(),
      )
      for (let i = 1; i < timestamps.length; i++) {
        if (timestamps[i] < timestamps[i - 1]) {
          return false
        }
      }
      return true
    },
    {
      message: 'Replay events must be sorted by occurredAt',
    },
  )
  .refine(
    (data) => {
      return data.events.every((e) => e.attemptId === data.attemptId)
    },
    {
      message: 'All replay events must belong to the same attempt',
    },
  )

export const experimentCompletionOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1),
  userId: z.string().optional(),
  action: z.enum([
    'view_experiment_completion',
    'open_submit_confirmation',
    'cancel_submit_confirmation',
    'submit_experiment_attempt',
    'duplicate_submission_blocked',
    'experiment_attempt_locked',
    'submitted_attempt_mutation_blocked',
    'view_readonly_replay',
    'navigate_replay_event',
    'create_new_experiment_attempt',
    'new_attempt_creation_failed',
  ]),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  sourceRecordId: z.string().optional(),
  message: z.string(),
  createdAt: z.string().datetime(),
})

export function validateExperimentReplaySnapshot(data: unknown) {
  return experimentReplaySnapshotSchema.parse(data)
}

export function validateExperimentCompletionOperationLog(data: unknown) {
  return experimentCompletionOperationLogSchema.parse(data)
}
