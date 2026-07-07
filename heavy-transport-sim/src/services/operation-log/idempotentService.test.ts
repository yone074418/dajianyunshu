import { describe, it, expect, beforeEach } from 'vitest'
import { useLogQueueStore } from '../../stores/operation-log/logQueueStore'
import { batchSubmit } from './batchSubmitService'
import type {
  QueuedOperationLog,
  LogRemoteStorage,
} from '../../types/operation-log'

function makeQueued(eventId: string): QueuedOperationLog {
  return {
    id: `q_${Math.random().toString(36).slice(2)}`,
    eventId,
    userId: 'user-1',
    attemptId: 'attempt-1',
    step: 'TASK_INTRODUCTION',
    action: 'ENTER_STEP',
    result: 'SUCCESS',
    submitStatus: 'pending',
    retryCount: 0,
    createdAt: new Date().toISOString(),
  }
}

describe('idempotent submission', () => {
  beforeEach(() => {
    useLogQueueStore.getState().clearAll()
  })

  it('prevents duplicate eventId in queue', () => {
    const store = useLogQueueStore.getState()
    store.enqueue({
      id: 'same-event',
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION',
      action: 'VIEW',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })
    const second = store.enqueue({
      id: 'same-event',
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION',
      action: 'VIEW',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    expect(second).toBeNull()
    expect(store.getQueue()).toHaveLength(1)
  })

  it('rejects already submitted eventId', () => {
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
    store.markSubmitted([pending[0].id])

    const duplicate = store.enqueue({
      id: 'evt-1',
      userId: 'u1',
      attemptId: 'a1',
      step: 'TASK_INTRODUCTION',
      action: 'VIEW',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    expect(duplicate).toBeNull()
  })

  it('remote storage returns already_submitted for duplicate eventId', async () => {
    const submittedIds = new Set<string>()
    const storage: LogRemoteStorage = {
      async batchSubmit(logs) {
        const successIds: string[] = []
        const alreadySubmittedIds: string[] = []
        for (const log of logs) {
          if (submittedIds.has(log.eventId)) {
            alreadySubmittedIds.push(log.id)
          } else {
            submittedIds.add(log.eventId)
            successIds.push(log.id)
          }
        }
        return { successIds, failedIds: [], alreadySubmittedIds }
      },
    }

    const log = makeQueued('evt-idem-1')

    // First submission
    const result1 = await batchSubmit([log], storage)
    expect(result1.successIds).toHaveLength(1)
    expect(result1.alreadySubmittedIds).toHaveLength(0)

    // Second submission with same eventId
    const log2 = makeQueued('evt-idem-1')
    const result2 = await batchSubmit([log2], storage)
    expect(result2.successIds).toHaveLength(0)
    expect(result2.alreadySubmittedIds).toHaveLength(1)
  })

  it('different eventIds are not treated as duplicates', () => {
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
    store.enqueue({
      id: 'evt-2',
      userId: 'u1',
      attemptId: 'a1',
      step: 'VEHICLE_SELECTION',
      action: 'SELECT',
      result: 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    expect(store.getQueue()).toHaveLength(2)
  })

  it('duplicate submission does not affect score count', async () => {
    const submittedIds = new Set<string>()
    const storage: LogRemoteStorage = {
      async batchSubmit(logs) {
        const successIds: string[] = []
        const alreadySubmittedIds: string[] = []
        for (const log of logs) {
          if (submittedIds.has(log.eventId)) {
            alreadySubmittedIds.push(log.id)
          } else {
            submittedIds.add(log.eventId)
            successIds.push(log.id)
          }
        }
        return { successIds, failedIds: [], alreadySubmittedIds }
      },
    }

    // Submit same event 3 times
    for (let i = 0; i < 3; i++) {
      const log = makeQueued('evt-score-test')
      await batchSubmit([log], storage)
    }

    // Only 1 should be recorded
    expect(submittedIds.size).toBe(1)
  })
})
