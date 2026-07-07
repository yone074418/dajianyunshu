import { create } from 'zustand'
import type {
  QueuedOperationLog,
  OperationLogEvent,
  LogSubmitStatus,
} from '../../types/operation-log'

interface LogQueueState {
  queue: QueuedOperationLog[]
  submittedEventIds: Set<string>

  enqueue: (event: OperationLogEvent) => QueuedOperationLog | null
  enqueueBatch: (events: OperationLogEvent[]) => QueuedOperationLog[]
  getPending: () => QueuedOperationLog[]
  getFailed: () => QueuedOperationLog[]
  getRetrying: () => QueuedOperationLog[]
  getByStatus: (status: LogSubmitStatus) => QueuedOperationLog[]
  markStatus: (id: string, status: LogSubmitStatus, error?: string) => void
  markSubmitted: (ids: string[]) => void
  markFailed: (ids: string[], error: string) => void
  incrementRetry: (ids: string[]) => void
  removeByIds: (ids: string[]) => void
  clearSubmitted: () => void
  clearAll: () => void
  getQueue: () => QueuedOperationLog[]
  getQueueSize: () => number
  isEventSubmitted: (eventId: string) => boolean
}

let idCounter = 0
function generateQueueId(): string {
  return `qlog_${Date.now()}_${++idCounter}`
}

export const useLogQueueStore = create<LogQueueState>((set, get) => ({
  queue: [],
  submittedEventIds: new Set<string>(),

  enqueue: (event: OperationLogEvent): QueuedOperationLog | null => {
    const { submittedEventIds, queue } = get()
    if (submittedEventIds.has(event.id)) return null
    if (queue.some((q) => q.eventId === event.id)) return null

    const queued: QueuedOperationLog = {
      id: generateQueueId(),
      eventId: event.id,
      userId: event.userId,
      attemptId: event.attemptId,
      step: event.step,
      action: event.action,
      result: event.result,
      submitStatus: 'pending',
      retryCount: 0,
      createdAt: event.timestamp,
      metadata: event.metadata,
    }
    set((state) => ({ queue: [...state.queue, queued] }))
    return queued
  },

  enqueueBatch: (events: OperationLogEvent[]): QueuedOperationLog[] => {
    const results: QueuedOperationLog[] = []
    for (const event of events) {
      const queued = get().enqueue(event)
      if (queued) results.push(queued)
    }
    return results
  },

  getPending: () => get().queue.filter((q) => q.submitStatus === 'pending'),

  getFailed: () => get().queue.filter((q) => q.submitStatus === 'failed'),

  getRetrying: () => get().queue.filter((q) => q.submitStatus === 'retrying'),

  getByStatus: (status: LogSubmitStatus) =>
    get().queue.filter((q) => q.submitStatus === status),

  markStatus: (id: string, status: LogSubmitStatus, error?: string) => {
    set((state) => ({
      queue: state.queue.map((q) =>
        q.id === id
          ? { ...q, submitStatus: status, lastError: error ?? q.lastError }
          : q,
      ),
    }))
  },

  markSubmitted: (ids: string[]) => {
    const idSet = new Set(ids)
    const now = new Date().toISOString()
    set((state) => {
      const newSubmitted = new Set(state.submittedEventIds)
      const newQueue = state.queue.map((q) => {
        if (idSet.has(q.id)) {
          newSubmitted.add(q.eventId)
          return {
            ...q,
            submitStatus: 'submitted' as const,
            submittedAt: now,
          }
        }
        return q
      })
      return { queue: newQueue, submittedEventIds: newSubmitted }
    })
  },

  markFailed: (ids: string[], error: string) => {
    const idSet = new Set(ids)
    set((state) => ({
      queue: state.queue.map((q) =>
        idSet.has(q.id)
          ? { ...q, submitStatus: 'failed' as const, lastError: error }
          : q,
      ),
    }))
  },

  incrementRetry: (ids: string[]) => {
    const idSet = new Set(ids)
    set((state) => ({
      queue: state.queue.map((q) =>
        idSet.has(q.id)
          ? {
              ...q,
              retryCount: q.retryCount + 1,
              submitStatus: 'retrying' as const,
            }
          : q,
      ),
    }))
  },

  removeByIds: (ids: string[]) => {
    const idSet = new Set(ids)
    set((state) => ({
      queue: state.queue.filter((q) => !idSet.has(q.id)),
    }))
  },

  clearSubmitted: () => {
    set((state) => ({
      queue: state.queue.filter((q) => q.submitStatus !== 'submitted'),
    }))
  },

  clearAll: () => set({ queue: [], submittedEventIds: new Set() }),

  getQueue: () => get().queue,

  getQueueSize: () => get().queue.length,

  isEventSubmitted: (eventId: string) => get().submittedEventIds.has(eventId),
}))
