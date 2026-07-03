import type { LoadingStepScoringConfig } from '../../types/loading-score'

export const defaultScoringConfig: LoadingStepScoringConfig = {
  baseScore: 100,
  maxScore: 100,
  minScore: 0,
  timeLimitSeconds: 600,
  overtimePenalty: 5,
  resetPenalty: 5,
  undoPenalty: 2,
  outOfBoundsPenalty: 5,
  collisionPenalty: 8,
  toleranceFailPenalty: 10,
  recoveryPenalty: 3,
  finalPositionRequired: true,
  tolerancePassRequired: true,
}
