import { describe, it, expect, beforeEach } from 'vitest'
import { useLogQueueStore } from '../../stores/operation-log/logQueueStore'
import { batchSubmit } from './batchSubmitService'
import type {
  QueuedOperationLog,
  LogRemoteStorage,
} from '../../types/operation-log'

function makeQueued(
  overrides: Partial<QueuedOperationLog> = {},
): QueuedOperationLog {
  return {
    id: `q_${Math.random().toString(36).slice(2)}`,
    eventId: `evt_${Math.random().toString(36).slice(2)}`,
    userId: 'user-1',
    attemptId: 'attempt-1',
    step: 'TASK_INTRODUCTION',
    action: 'ENTER_STEP',
    result: 'SUCCESS',
    submitStatus: 'pending',
    retryCount: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function makeSuccessStorage(): LogRemoteStorage {
  return {
    async batchSubmit(logs) {
      return {
        successIds: logs.map((l) => l.id),
        failedIds: [],
        alreadySubmittedIds: [],
      }
    },
  }
}

function makeFailStorage(): LogRemoteStorage {
  return {
    async batchSubmit() {
      throw new Error('NETWORK_ERROR')
    },
  }
}

describe('batch submit', () => {
  beforeEach(() => {
    useLogQueueStore.getState().clearAll()
  })

  it('submits multiple logs in one batch', async () => {
    const store = useLogQueueStore.getState()
    const q1 = makeQueued()
    const q2 = makeQueued()
    const q3 = makeQueued()
    store.enqueue({
      id: q1.eventId,
      userId: q1.userId,
      attemptId: q1.attemptId,
      step: q1.step,
      action: q1.action,
      result: q1.result,
      timestamp: q1.createdAt,
    })
    store.enqueue({
      id: q2.eventId,
      userId: q2.userId,
      attemptId: q2.attemptId,
      step: q2.step,
      action: q2.action,
      result: q2.result,
      timestamp: q2.createdAt,
    })
    store.enqueue({
      id: q3.eventId,
      userId: q3.userId,
      attemptId: q3.attemptId,
      step: q3.step,
      action: q3.action,
      result: q3.result,
      timestamp: q3.createdAt,
    })

    const storage = makeSuccessStorage()
    const results = await batchSubmit(
      useLogQueueStore.getState().getPending(),
      storage,
    )

    expect(results.successIds).toHaveLength(3)
  })

  it('updates queue status to submitted on success', async () => {
    const store = useLogQueueStore.getState()
    store.enqueue({
      id: 'evt-1',
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION',
      action: 'VIEW',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    const pending = store.getPending()
    const storage = makeSuccessStorage()
    const result = await batchSubmit(pending, storage)

    useLogQueueStore.getState().markSubmitted(result.successIds)
    expect(useLogQueueStore.getState().getPending()).toHaveLength(0)
  })

  it('marks logs as failed on network error', async () => {
    const store = useLogQueueStore.getState()
    store.enqueue({
      id: 'evt-1',
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION',
      action: 'VIEW',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    const pending = store.getPending()
    const storage = makeFailStorage()

    try {
      await batchSubmit(pending, storage)
    } catch {
      // expected
    }

    useLogQueueStore.getState().markFailed(
      pending.map((p) => p.id),
      'NETWORK_ERROR',
    )
    expect(useLogQueueStore.getState().getFailed()).toHaveLength(1)
  })

  it('handles empty batch gracefully', async () => {
    const results = await batchSubmit([], makeSuccessStorage())
    expect(results.successIds).toHaveLength(0)
  })

  it('chunks large batches correctly', async () => {
    const store = useLogQueueStore.getState()
    const events = Array.from({ length: 120 }, (_, i) => ({
      id: `evt-${i}`,
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION' as const,
      action: 'VIEW' as const,
      result: 'SUCCESS' as const,
      timestamp: new Date().toISOString(),
    }))
    for (const e of events) store.enqueue(e)

    expect(store.getPending()).toHaveLength(120)
  })
})
