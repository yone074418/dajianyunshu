export type ExperimentAttemptStatus =
  | 'draft'
  | 'in_progress'
  | 'transport_completed'
  | 'transport_failed'
  | 'ready_to_submit'
  | 'submitting'
  | 'submitted'
  | 'locked'
  | 'archived'
  | 'error'

export type ExperimentOutcome = 'success' | 'failed'

export type TransportResultStatus = 'success' | 'failed'

export type TransportResultType =
  | 'correct_route_success'
  | 'wrong_route_failure'

export interface TransportResult {
  id: string
  status: TransportResultStatus
  routeId: string
  animationOutcome?: 'completed' | 'skipped'
  reachedDestination: boolean
  failureReasonCode?: string
  failureReason?: string
  finishedAt: string
}

export interface ExperimentAttempt {
  id: string
  userId: string
  caseId: string
  status: ExperimentAttemptStatus
  outcome?: ExperimentOutcome
  currentStageId?: string
  startedAt: string
  updatedAt: string
  submittedAt?: string
  lockedAt?: string
  parentAttemptId?: string
  retrySequence: number
  isReadonly: boolean
  isSubmitted: boolean
  transportResultId?: string
  transportResultType?: TransportResultType
  version: number
}

export interface ExperimentSubmissionInput {
  attemptId: string
  userId: string
  caseId: string
  transportResult: {
    id: string
    status: TransportResultStatus
    routeId: string
    animationOutcome?: 'completed' | 'skipped'
    reachedDestination: boolean
    failureReasonCode?: string
    finishedAt: string
  }
  completedStageIds: string[]
  operationLogCount: number
  submittedBy: string
  clientSubmissionId: string
  expectedVersion: number
}

export type ExperimentSubmissionStatus =
  | 'submitted'
  | 'already_submitted'
  | 'blocked'
  | 'conflict'
  | 'failed'

export interface ExperimentSubmissionResult {
  submissionId: string
  attemptId: string
  status: ExperimentSubmissionStatus
  outcome?: ExperimentOutcome
  submittedAt?: string
  lockedAt?: string
  isReadonly: boolean
  newVersion?: number
  message: string
}

export interface CreateNewAttemptInput {
  userId: string
  caseId: string
  parentAttemptId: string
  parentRetrySequence: number
}

export type CreateNewAttemptStatus = 'created' | 'blocked' | 'failed'

export interface CreateNewAttemptResult {
  status: CreateNewAttemptStatus
  attempt?: ExperimentAttempt
  message: string
}
