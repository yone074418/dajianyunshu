import type { ExperimentOutcome } from './experiment-completion'

export type ExperimentReplayEventType =
  | 'attempt_started'
  | 'task_confirmed'
  | 'vehicle_selection_completed'
  | 'route_selection_completed'
  | 'vehicle_group_completed'
  | 'cargo_loading_completed'
  | 'lashing_completed'
  | 'transport_summary_completed'
  | 'transport_precheck_completed'
  | 'transport_success'
  | 'transport_failed'
  | 'attempt_submitted'
  | 'attempt_locked'

export type ExperimentReplayEventResult =
  | 'success'
  | 'failed'
  | 'blocked'
  | 'info'

export interface ExperimentReplayEvent {
  id: string
  attemptId: string
  eventType: ExperimentReplayEventType
  stageId: string
  title: string
  summary: string
  result: ExperimentReplayEventResult
  sourceRecordId?: string
  occurredAt: string
  metadata?: Record<string, unknown>
}

export interface ExperimentReplaySnapshot {
  id: string
  attemptId: string
  userId: string
  caseId: string
  outcome: ExperimentOutcome
  isReadonly: true
  events: ExperimentReplayEvent[]
  submittedAt: string
  lockedAt: string
  createdAt: string
}

export interface ExperimentCompletionOperationLog {
  id: string
  attemptId: string
  userId?: string
  action:
    | 'view_experiment_completion'
    | 'open_submit_confirmation'
    | 'cancel_submit_confirmation'
    | 'submit_experiment_attempt'
    | 'duplicate_submission_blocked'
    | 'experiment_attempt_locked'
    | 'submitted_attempt_mutation_blocked'
    | 'view_readonly_replay'
    | 'navigate_replay_event'
    | 'create_new_experiment_attempt'
    | 'new_attempt_creation_failed'
  result: 'success' | 'blocked' | 'failed' | 'info'
  sourceRecordId?: string
  message: string
  createdAt: string
}
