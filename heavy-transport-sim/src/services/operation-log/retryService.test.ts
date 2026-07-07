import { describe, it, expect, beforeEach } from 'vitest'
import { useLogQueueStore } from '../../stores/operation-log/logQueueStore'
import {
  getRetryableLogs,
  getRetryDelay,
  hasRetryableLogs,
  getPermanentlyFailedLogs,
} from './retryService'

describe('retry service', () => {
  beforeEach(() => {
    useLogQueueStore.getState().clearAll()
  })

  describe('getRetryableLogs', () => {
    it('returns failed logs under max retry count', () => {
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
      store.markFailed([pending[0].id], 'timeout')

      const retryable = getRetryableLogs({ maxRetryCount: 3, baseDelayMs: 100 })
      expect(retryable).toHaveLength(1)
    })

    it('excludes logs that exceeded max retries', () => {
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
      store.markFailed([pending[0].id], 'timeout')
      // Simulate 3 retries
      for (let i = 0; i < 3; i++) {
        store.incrementRetry([pending[0].id])
        store.markFailed([pending[0].id], 'timeout')
      }

      const retryable = getRetryableLogs({ maxRetryCount: 3, baseDelayMs: 100 })
      expect(retryable).toHaveLength(0)
    })
  })

  describe('getRetryDelay', () => {
    it('returns base delay for first retry', () => {
      expect(getRetryDelay(0, 1000)).toBe(1000)
    })

    it('uses exponential backoff', () => {
      expect(getRetryDelay(1, 1000)).toBe(2000)
      expect(getRetryDelay(2, 1000)).toBe(4000)
      expect(getRetryDelay(3, 1000)).toBe(8000)
    })
  })

  describe('hasRetryableLogs', () => {
    it('returns false when no failed logs', () => {
      expect(hasRetryableLogs()).toBe(false)
    })

    it('returns true when failed logs exist', () => {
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
      store.markFailed(
        store.getPending().map((q) => q.id),
        'error',
      )
      expect(hasRetryableLogs()).toBe(true)
    })
  })

  describe('getPermanentlyFailedLogs', () => {
    it('returns logs that exceeded max retries', () => {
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
      store.markFailed([pending[0].id], 'error')
      for (let i = 0; i < 3; i++) {
        store.incrementRetry([pending[0].id])
        store.markFailed([pending[0].id], 'error')
      }

      const permanent = getPermanentlyFailedLogs({
        maxRetryCount: 3,
        baseDelayMs: 100,
      })
      expect(permanent).toHaveLength(1)
      expect(permanent[0].retryCount).toBeGreaterThanOrEqual(3)
    })
  })

  describe('retry flow', () => {
    it('increments retry count when marking for retry', () => {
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
      store.markFailed([pending[0].id], 'timeout')
      store.incrementRetry([pending[0].id])

      const updated = store.getQueue().find((q) => q.id === pending[0].id)
      expect(updated?.retryCount).toBe(1)
      expect(updated?.submitStatus).toBe('retrying')
    })

    it('preserves original createdAt through retries', () => {
      const store = useLogQueueStore.getState()
      const originalTime = '2026-07-07T10:00:00.000Z'
      store.enqueue({
        id: 'evt-1',
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
        timestamp: originalTime,
      })
      const pending = store.getPending()
      store.markFailed([pending[0].id], 'timeout')
      store.incrementRetry([pending[0].id])

      const updated = store.getQueue().find((q) => q.id === pending[0].id)
      expect(updated?.createdAt).toBe(originalTime)
    })
  })
})
