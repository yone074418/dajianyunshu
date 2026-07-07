import { create } from 'zustand'
import type {
  OperationLogEvent,
  CreateOperationLogInput,
  OperationStep,
  OperationAction,
  OperationResult,
} from '../../types/operation-log'
import { validateCreateOperationLogInput } from '../../schemas/operation-log'

function generateId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

interface OperationLogState {
  events: OperationLogEvent[]
  addEvent: (input: CreateOperationLogInput) => OperationLogEvent
  getEvents: () => OperationLogEvent[]
  getEventsByAttempt: (attemptId: string) => OperationLogEvent[]
  getEventsByStep: (step: OperationStep) => OperationLogEvent[]
  getEventsByAction: (action: OperationAction) => OperationLogEvent[]
  getEventsByResult: (result: OperationResult) => OperationLogEvent[]
  clearEvents: () => void
  getEventCount: () => number
}

export const useOperationLogStore = create<OperationLogState>((set, get) => ({
  events: [],

  addEvent: (input: CreateOperationLogInput): OperationLogEvent => {
    const validated = validateCreateOperationLogInput(input)
    const event: OperationLogEvent = {
      id: generateId(),
      userId: validated.userId,
      attemptId: validated.attemptId,
      step: validated.step as OperationStep,
      action: validated.action as OperationAction,
      result: validated.result as OperationResult,
      timestamp: now(),
      metadata: validated.metadata,
    }

    set((state) => ({ events: [...state.events, event] }))
    return event
  },

  getEvents: () => get().events,

  getEventsByAttempt: (attemptId: string) =>
    get().events.filter((e) => e.attemptId === attemptId),

  getEventsByStep: (step: OperationStep) =>
    get().events.filter((e) => e.step === step),

  getEventsByAction: (action: OperationAction) =>
    get().events.filter((e) => e.action === action),

  getEventsByResult: (result: OperationResult) =>
    get().events.filter((e) => e.result === result),

  clearEvents: () => set({ events: [] }),

  getEventCount: () => get().events.length,
}))
