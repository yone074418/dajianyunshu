import type {
  TransportAnimationStatus,
  TransportAnimationPlaybackState,
  TransportAnimationOperationLog,
  CorrectRouteAnimationConfig,
  TransportRouteAnimationPoint,
} from '../../types/transport-animation'
import type { CorrectRouteTransportResult } from '../../types/transport-result'
import type { TransportPrecheckReview } from '../../types/transport-precheck'

const now = () => new Date().toISOString()

// Valid state transitions
const VALID_TRANSITIONS: Record<
  TransportAnimationStatus,
  TransportAnimationStatus[]
> = {
  idle: ['ready', 'blocked'],
  ready: ['playing', 'blocked'],
  playing: ['paused', 'skipped', 'completed', 'error'],
  paused: ['playing', 'skipped'],
  skipped: [],
  completed: [],
  blocked: [],
  error: [],
}

export function isValidTransition(
  from: TransportAnimationStatus,
  to: TransportAnimationStatus,
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function evaluateTransportAnimationEntry(
  precheckReview: TransportPrecheckReview,
): {
  canStart: boolean
  status: TransportAnimationStatus
  blockedReason?: string
  log: TransportAnimationOperationLog
} {
  if (
    precheckReview.status === 'blocked' ||
    precheckReview.status === 'missing'
  ) {
    const blockedReason = precheckReview.blockedReasons
      .map((b) => b.message)
      .join('；')
    return {
      canStart: false,
      status: 'blocked',
      blockedReason,
      log: createTransportAnimationOperationLog(
        'transport_animation_entry_blocked',
        {
          routeId: 'route_a',
          result: 'blocked',
          message: `运输前复验未通过，不能开始运输动画：${blockedReason}`,
          statusAfter: 'blocked',
        },
      ),
    }
  }

  if (
    precheckReview.status === 'ready_with_risk' &&
    !precheckReview.canStartTransportAnimation
  ) {
    return {
      canStart: false,
      status: 'blocked',
      blockedReason: '存在风险项，请先在运输前复验页面确认风险。',
      log: createTransportAnimationOperationLog(
        'transport_animation_entry_blocked',
        {
          routeId: 'route_a',
          result: 'blocked',
          message: '运输前复验存在未确认的风险项，不能开始运输动画。',
          statusAfter: 'blocked',
        },
      ),
    }
  }

  return {
    canStart: true,
    status: 'ready',
    log: createTransportAnimationOperationLog('view_correct_route_animation', {
      routeId: 'route_a',
      result: 'info',
      message: '运输前复验通过，可以开始正确路线运输动画。',
      statusAfter: 'ready',
    }),
  }
}

export function createTransportAnimationState(
  config: CorrectRouteAnimationConfig,
  precheckReview: TransportPrecheckReview,
): {
  state: TransportAnimationPlaybackState
  entryLog: TransportAnimationOperationLog
} {
  const entry = evaluateTransportAnimationEntry(precheckReview)

  const state: TransportAnimationPlaybackState = {
    id: `transport-animation-${Date.now()}`,
    routeId: config.routeId,
    status: entry.status,
    progress: 0,
    currentStageIndex: 0,
    currentStageId: config.stages[0]?.id,
    elapsedSeconds: 0,
    durationSeconds: config.durationSeconds,
    playbackRate: 1,
    canPause: false,
    canResume: false,
    canSkip: false,
    canEnterResultPage: false,
    blockedReason: entry.blockedReason,
  }

  return { state, entryLog: entry.log }
}

export function startTransportAnimation(
  state: TransportAnimationPlaybackState,
): {
  state: TransportAnimationPlaybackState
  log: TransportAnimationOperationLog
} {
  if (!isValidTransition(state.status, 'playing')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态开始播放。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportAnimationOperationLog('transport_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 开始播放。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  const timestamp = now()
  const newState: TransportAnimationPlaybackState = {
    ...state,
    status: 'playing',
    startedAt: state.startedAt ?? timestamp,
    canPause: true,
    canResume: false,
    canSkip: true,
    canEnterResultPage: false,
  }

  return {
    state: newState,
    log: createTransportAnimationOperationLog('start_transport_animation', {
      routeId: state.routeId,
      result: 'success',
      message: '运输动画开始播放。',
      statusBefore: state.status,
      statusAfter: 'playing',
      progress: state.progress,
    }),
  }
}

export function pauseTransportAnimation(
  state: TransportAnimationPlaybackState,
): {
  state: TransportAnimationPlaybackState
  log: TransportAnimationOperationLog
} {
  if (!isValidTransition(state.status, 'paused')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态暂停。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportAnimationOperationLog('transport_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 暂停。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  return {
    state: {
      ...state,
      status: 'paused',
      pausedAt: now(),
      canPause: false,
      canResume: true,
      canSkip: true,
      canEnterResultPage: false,
    },
    log: createTransportAnimationOperationLog('pause_transport_animation', {
      routeId: state.routeId,
      result: 'success',
      message: `运输动画已暂停，进度 ${Math.round(state.progress * 100)}%。`,
      statusBefore: state.status,
      statusAfter: 'paused',
      progress: state.progress,
    }),
  }
}

export function resumeTransportAnimation(
  state: TransportAnimationPlaybackState,
): {
  state: TransportAnimationPlaybackState
  log: TransportAnimationOperationLog
} {
  if (!isValidTransition(state.status, 'playing')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态继续播放。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportAnimationOperationLog('transport_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 继续播放。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  return {
    state: {
      ...state,
      status: 'playing',
      pausedAt: undefined,
      canPause: true,
      canResume: false,
      canSkip: true,
      canEnterResultPage: false,
    },
    log: createTransportAnimationOperationLog('resume_transport_animation', {
      routeId: state.routeId,
      result: 'success',
      message: `运输动画从进度 ${Math.round(state.progress * 100)}% 继续播放。`,
      statusBefore: state.status,
      statusAfter: 'playing',
      progress: state.progress,
    }),
  }
}

export function skipTransportAnimation(
  state: TransportAnimationPlaybackState,
): {
  state: TransportAnimationPlaybackState
  log: TransportAnimationOperationLog
} {
  if (!isValidTransition(state.status, 'skipped')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态跳过。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportAnimationOperationLog('transport_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 跳过。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  return {
    state: {
      ...state,
      status: 'skipped',
      skippedAt: now(),
      progress: 1,
      canPause: false,
      canResume: false,
      canSkip: false,
      canEnterResultPage: true,
    },
    log: createTransportAnimationOperationLog('skip_transport_animation', {
      routeId: state.routeId,
      result: 'info',
      message: '学生主动跳过运输动画。',
      statusBefore: state.status,
      statusAfter: 'skipped',
      progress: state.progress,
    }),
  }
}

export function completeTransportAnimation(
  state: TransportAnimationPlaybackState,
): {
  state: TransportAnimationPlaybackState
  log: TransportAnimationOperationLog
} {
  if (!isValidTransition(state.status, 'completed')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态完成。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportAnimationOperationLog('transport_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 完成。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  return {
    state: {
      ...state,
      status: 'completed',
      progress: 1,
      completedAt: now(),
      canPause: false,
      canResume: false,
      canSkip: false,
      canEnterResultPage: true,
    },
    log: createTransportAnimationOperationLog('complete_transport_animation', {
      routeId: state.routeId,
      result: 'success',
      message: '运输动画自然播放完成，车辆到达目的地。',
      statusBefore: state.status,
      statusAfter: 'completed',
      progress: 1,
    }),
  }
}

export function updateAnimationProgress(
  state: TransportAnimationPlaybackState,
  deltaSeconds: number,
  config: CorrectRouteAnimationConfig,
): TransportAnimationPlaybackState {
  if (state.status !== 'playing') return state

  const newElapsed = state.elapsedSeconds + deltaSeconds * state.playbackRate
  const newProgress = Math.min(newElapsed / config.durationSeconds, 1)

  // Find current stage
  const currentStageIndex = config.stages.findIndex(
    (stage) =>
      newProgress >= stage.startProgress && newProgress < stage.endProgress,
  )
  const stageIndex =
    currentStageIndex >= 0 ? currentStageIndex : config.stages.length - 1
  const currentStage = config.stages[stageIndex]

  return {
    ...state,
    elapsedSeconds: newElapsed,
    progress: newProgress,
    currentStageIndex: stageIndex,
    currentStageId: currentStage?.id,
  }
}

export function calculatePositionAtProgress(
  progress: number,
  points: TransportRouteAnimationPoint[],
): { x: number; y: number; z: number } {
  if (points.length === 0) return { x: 0, y: 0, z: 0 }
  if (points.length === 1) return { ...points[0].position }
  if (progress <= 0) return { ...points[0].position }
  if (progress >= 1) return { ...points[points.length - 1].position }

  // Calculate total path length using linear distance between points
  const distances: number[] = []
  let totalDistance = 0
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].position.x - points[i - 1].position.x
    const dy = points[i].position.y - points[i - 1].position.y
    const dz = points[i].position.z - points[i - 1].position.z
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
    distances.push(dist)
    totalDistance += dist
  }

  if (totalDistance === 0) return { ...points[0].position }

  const targetDistance = progress * totalDistance
  let accumulated = 0

  for (let i = 0; i < distances.length; i++) {
    if (accumulated + distances[i] >= targetDistance) {
      const segmentProgress =
        distances[i] > 0 ? (targetDistance - accumulated) / distances[i] : 0
      const p0 = points[i].position
      const p1 = points[i + 1].position
      return {
        x: p0.x + (p1.x - p0.x) * segmentProgress,
        y: p0.y + (p1.y - p0.y) * segmentProgress,
        z: p0.z + (p1.z - p0.z) * segmentProgress,
      }
    }
    accumulated += distances[i]
  }

  return { ...points[points.length - 1].position }
}

export function calculateHeading(
  current: { x: number; y: number; z: number },
  next: { x: number; y: number; z: number },
): number {
  const dx = next.x - current.x
  const dz = next.z - current.z
  return Math.atan2(dx, dz)
}

export function createTransportAnimationResult(
  state: TransportAnimationPlaybackState,
  config: CorrectRouteAnimationConfig,
): CorrectRouteTransportResult {
  const isSkipped = state.status === 'skipped'
  return {
    id: `transport-result-${Date.now()}`,
    attemptId: state.attemptId,
    routeId: config.routeId,
    status: 'success',
    animationOutcome: isSkipped ? 'skipped' : 'completed',
    reachedDestination: true,
    progress: 1,
    startedAt: state.startedAt,
    finishedAt: now(),
    elapsedSeconds: state.elapsedSeconds,
    summary: isSkipped
      ? '正确路线运输动画已跳过，运输流程完成。'
      : '正确路线运输动画自然播放完成，车辆安全到达目的地。',
    teachingNote: config.teachingNote,
  }
}

export function createTransportAnimationOperationLog(
  action: TransportAnimationOperationLog['action'],
  opts: {
    routeId: string
    attemptId?: string
    result: TransportAnimationOperationLog['result']
    message: string
    statusBefore?: TransportAnimationStatus
    statusAfter?: TransportAnimationStatus
    progress?: number
    stageId?: string
  },
): TransportAnimationOperationLog {
  return {
    id: `transport-anim-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    routeId: opts.routeId,
    attemptId: opts.attemptId,
    action,
    statusBefore: opts.statusBefore,
    statusAfter: opts.statusAfter,
    progress: opts.progress,
    stageId: opts.stageId,
    result: opts.result,
    message: opts.message,
    createdAt: now(),
  }
}
