import type {
  TransportFailureAnimationStatus,
  TransportFailureAnimationState,
  TransportFailureScenario,
  TransportFailureResult,
  TransportFailureOperationLog,
} from '../../types/transport-failure'
import type { TransportPrecheckReview } from '../../types/transport-precheck'

const now = () => new Date().toISOString()

const VALID_TRANSITIONS: Record<
  TransportFailureAnimationStatus,
  TransportFailureAnimationStatus[]
> = {
  idle: ['ready', 'blocked'],
  ready: ['playing', 'blocked'],
  playing: ['paused', 'failure_triggered', 'skipped', 'error'],
  paused: ['playing', 'skipped'],
  failure_triggered: ['completed'],
  skipped: [],
  completed: [],
  blocked: [],
  error: [],
}

export function isValidFailureTransition(
  from: TransportFailureAnimationStatus,
  to: TransportFailureAnimationStatus,
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function evaluateTransportFailureEntry(
  precheckReview: TransportPrecheckReview,
): {
  canStart: boolean
  status: TransportFailureAnimationStatus
  blockedReason?: string
  log: TransportFailureOperationLog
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
      log: createTransportFailureOperationLog(
        'failure_animation_entry_blocked',
        {
          routeId: 'route_b',
          result: 'blocked',
          message: `运输前复验未通过，不能开始失败动画：${blockedReason}`,
          statusAfter: 'blocked',
        },
      ),
    }
  }

  return {
    canStart: true,
    status: 'ready',
    log: createTransportFailureOperationLog(
      'view_wrong_route_failure_animation',
      {
        routeId: 'route_b',
        result: 'info',
        message: '查看错误路线障碍失败动画页面。',
        statusAfter: 'ready',
      },
    ),
  }
}

export function createTransportFailureAnimationState(
  scenario: TransportFailureScenario,
  durationSeconds: number = 20,
): TransportFailureAnimationState {
  return {
    id: `failure-animation-${Date.now()}`,
    routeId: scenario.routeId,
    failureScenarioId: scenario.id,
    reasonCode: scenario.reasonCode,
    status: 'ready',
    progress: 0,
    elapsedSeconds: 0,
    durationSeconds,
    failureTriggeredAtProgress: scenario.triggerProgress,
    failureTriggered: false,
    canPause: false,
    canResume: false,
    canSkip: false,
    canEnterFailureResultPage: false,
  }
}

export function startFailureAnimation(state: TransportFailureAnimationState): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'playing')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态开始播放。`,
        canPause: false,
        canResume: false,
        canSkip: false,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
        routeId: state.routeId,
        failureScenarioId: state.failureScenarioId,
        reasonCode: state.reasonCode,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 开始播放。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  const timestamp = now()
  return {
    state: {
      ...state,
      status: 'playing',
      startedAt: state.startedAt ?? timestamp,
      canPause: true,
      canResume: false,
      canSkip: true,
      canEnterFailureResultPage: false,
    },
    log: createTransportFailureOperationLog('start_failure_animation', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'success',
      message: '错误路线失败动画开始播放。',
      statusBefore: state.status,
      statusAfter: 'playing',
      progress: state.progress,
    }),
  }
}

export function pauseFailureAnimation(state: TransportFailureAnimationState): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'paused')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 状态暂停。`,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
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
    },
    log: createTransportFailureOperationLog('pause_failure_animation', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'success',
      message: `失败动画已暂停，进度 ${Math.round(state.progress * 100)}%。`,
      statusBefore: state.status,
      statusAfter: 'paused',
      progress: state.progress,
    }),
  }
}

export function resumeFailureAnimation(state: TransportFailureAnimationState): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'playing')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 继续。`,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 继续。`,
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
    },
    log: createTransportFailureOperationLog('resume_failure_animation', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'success',
      message: `失败动画从进度 ${Math.round(state.progress * 100)}% 继续。`,
      statusBefore: state.status,
      statusAfter: 'playing',
      progress: state.progress,
    }),
  }
}

export function skipFailureAnimation(state: TransportFailureAnimationState): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'skipped')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 跳过。`,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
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
      progress: state.failureTriggered
        ? state.progress
        : state.failureTriggeredAtProgress,
      failureTriggered: true,
      failureTriggeredAt: state.failureTriggeredAt ?? now(),
      canPause: false,
      canResume: false,
      canSkip: false,
      canEnterFailureResultPage: true,
    },
    log: createTransportFailureOperationLog('skip_failure_animation', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'info',
      message: '学生主动跳过失败动画。',
      statusBefore: state.status,
      statusAfter: 'skipped',
      progress: state.progress,
    }),
  }
}

export function triggerTransportFailure(
  state: TransportFailureAnimationState,
): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'failure_triggered')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 触发失败。`,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
        routeId: state.routeId,
        result: 'failed',
        message: `非法状态转换：无法从 ${state.status} 触发失败。`,
        statusBefore: state.status,
        statusAfter: 'error',
      }),
    }
  }

  return {
    state: {
      ...state,
      status: 'failure_triggered',
      failureTriggered: true,
      failureTriggeredAt: now(),
      progress: state.failureTriggeredAtProgress,
      canPause: false,
      canResume: false,
      canSkip: true,
      canEnterFailureResultPage: false,
    },
    log: createTransportFailureOperationLog('transport_failure_triggered', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'failed',
      message: `到达障碍位置，触发失败：${state.reasonCode}。`,
      statusBefore: state.status,
      statusAfter: 'failure_triggered',
      progress: state.failureTriggeredAtProgress,
    }),
  }
}

export function completeFailureAnimation(
  state: TransportFailureAnimationState,
): {
  state: TransportFailureAnimationState
  log: TransportFailureOperationLog
} {
  if (!isValidFailureTransition(state.status, 'completed')) {
    return {
      state: {
        ...state,
        status: 'error',
        errorMessage: `无法从 ${state.status} 完成。`,
      },
      log: createTransportFailureOperationLog('failure_animation_error', {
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
      completedAt: now(),
      canPause: false,
      canResume: false,
      canSkip: false,
      canEnterFailureResultPage: true,
    },
    log: createTransportFailureOperationLog('complete_failure_animation', {
      routeId: state.routeId,
      failureScenarioId: state.failureScenarioId,
      reasonCode: state.reasonCode,
      result: 'info',
      message: '失败动画播放完成。',
      statusBefore: state.status,
      statusAfter: 'completed',
      progress: state.progress,
    }),
  }
}

export function updateFailureAnimationProgress(
  state: TransportFailureAnimationState,
  deltaSeconds: number,
  scenario: TransportFailureScenario,
): TransportFailureAnimationState {
  if (state.status !== 'playing') return state

  const newElapsed = state.elapsedSeconds + deltaSeconds
  const newProgress = Math.min(newElapsed / state.durationSeconds, 1)

  // Check if we've reached the failure trigger point
  if (newProgress >= scenario.triggerProgress && !state.failureTriggered) {
    return {
      ...state,
      elapsedSeconds: newElapsed,
      progress: scenario.triggerProgress,
      failureTriggered: true,
      failureTriggeredAt: now(),
      status: 'failure_triggered',
      canPause: false,
      canResume: false,
      canSkip: true,
      canEnterFailureResultPage: false,
    }
  }

  // After failure is triggered, don't progress further
  if (state.failureTriggered) {
    return state
  }

  return {
    ...state,
    elapsedSeconds: newElapsed,
    progress: newProgress,
  }
}

export function calculateFailurePositionAtProgress(
  progress: number,
  scenario: TransportFailureScenario,
): { x: number; y: number; z: number } {
  const start = { x: 0, y: 0, z: 0 }
  const end = scenario.position

  if (progress <= 0) return { ...start }
  if (progress >= scenario.triggerProgress) return { ...end }

  const t = progress / scenario.triggerProgress
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
    z: start.z + (end.z - start.z) * t,
  }
}

export function createTransportFailureResult(
  state: TransportFailureAnimationState,
  scenario: TransportFailureScenario,
): TransportFailureResult {
  return {
    id: `failure-result-${Date.now()}`,
    attemptId: state.attemptId,
    routeId: scenario.routeId,
    status: 'failed',
    failureReasonCode: scenario.reasonCode,
    obstacleType: scenario.obstacleType,
    obstacleTitle: scenario.obstacleTitle,
    failureDescription: scenario.failureDescription,
    animationOutcome: state.status === 'skipped' ? 'skipped' : 'completed',
    reachedDestination: false,
    failureProgress: state.failureTriggeredAtProgress,
    startedAt: state.startedAt,
    finishedAt: now(),
    elapsedSeconds: state.elapsedSeconds,
    returnPath: scenario.returnPath,
    correctionSuggestion: `${scenario.returnLabel}：${scenario.failureDescription}`,
    teachingNote: scenario.teachingNote,
  }
}

export function createTransportFailureOperationLog(
  action: TransportFailureOperationLog['action'],
  opts: {
    routeId: string
    attemptId?: string
    failureScenarioId?: string
    reasonCode?: string
    result: TransportFailureOperationLog['result']
    message: string
    statusBefore?: TransportFailureAnimationStatus
    statusAfter?: TransportFailureAnimationStatus
    progress?: number
    obstacleId?: string
  },
): TransportFailureOperationLog {
  return {
    id: `failure-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    routeId: opts.routeId,
    attemptId: opts.attemptId,
    failureScenarioId: opts.failureScenarioId,
    reasonCode: opts.reasonCode as TransportFailureOperationLog['reasonCode'],
    action,
    statusBefore: opts.statusBefore,
    statusAfter: opts.statusAfter,
    progress: opts.progress,
    obstacleId: opts.obstacleId,
    result: opts.result,
    message: opts.message,
    createdAt: now(),
  }
}
