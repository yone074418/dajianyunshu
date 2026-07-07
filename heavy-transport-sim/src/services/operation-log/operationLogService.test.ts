import { describe, it, expect, beforeEach } from 'vitest'
import {
  record,
  recordEnterStep,
  recordView,
  recordSelect,
  recordConfirm,
  recordCheck,
  recordReset,
  recordUndo,
  recordStart,
  recordPause,
  recordResume,
  recordComplete,
  recordBlocked,
  getEvents,
  getEventsByAttempt,
  getEventsByStep,
  getEventCount,
  clearEvents,
} from './operationLogService'
import type {
  OperationStep,
  OperationAction,
  OperationResult,
} from '../../types/operation-log'
import {
  OPERATION_STEPS,
  OPERATION_ACTIONS,
  OPERATION_RESULTS,
} from '../../types/operation-log'

describe('operationLogService', () => {
  beforeEach(() => {
    clearEvents()
  })

  describe('record', () => {
    it('creates event with all required fields', () => {
      const event = record({
        userId: 'user-1',
        attemptId: 'attempt-1',
        step: 'TASK_INTRODUCTION',
        action: 'ENTER_STEP',
        result: 'SUCCESS',
      })

      expect(event.id).toBeTruthy()
      expect(event.userId).toBe('user-1')
      expect(event.attemptId).toBe('attempt-1')
      expect(event.step).toBe('TASK_INTRODUCTION')
      expect(event.action).toBe('ENTER_STEP')
      expect(event.result).toBe('SUCCESS')
      expect(event.timestamp).toBeTruthy()
    })

    it('generates unique IDs', () => {
      const e1 = record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      const e2 = record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      expect(e1.id).not.toBe(e2.id)
    })

    it('generates ISO timestamp', () => {
      const event = record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      expect(() => new Date(event.timestamp)).not.toThrow()
      expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    })

    it('saves metadata', () => {
      const event = record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'ROUTE_SURVEY',
        action: 'CHECK',
        result: 'FAILED',
        metadata: { reasonCode: 'HEIGHT_LIMIT', routeId: 'route-A' },
      })

      expect(event.metadata).toEqual({
        reasonCode: 'HEIGHT_LIMIT',
        routeId: 'route-A',
      })
    })

    it('rejects missing userId', () => {
      expect(() =>
        record({
          userId: '',
          attemptId: 'a1',
          step: 'TASK_INTRODUCTION',
          action: 'VIEW',
          result: 'SUCCESS',
        }),
      ).toThrow()
    })

    it('rejects missing attemptId', () => {
      expect(() =>
        record({
          userId: 'u1',
          attemptId: '',
          step: 'TASK_INTRODUCTION',
          action: 'VIEW',
          result: 'SUCCESS',
        }),
      ).toThrow()
    })

    it('rejects invalid step', () => {
      expect(() =>
        record({
          userId: 'u1',
          attemptId: 'a1',
          step: 'INVALID_STEP' as OperationStep,
          action: 'VIEW',
          result: 'SUCCESS',
        }),
      ).toThrow()
    })

    it('rejects invalid action', () => {
      expect(() =>
        record({
          userId: 'u1',
          attemptId: 'a1',
          step: 'TASK_INTRODUCTION',
          action: 'INVALID_ACTION' as OperationAction,
          result: 'SUCCESS',
        }),
      ).toThrow()
    })

    it('rejects invalid result', () => {
      expect(() =>
        record({
          userId: 'u1',
          attemptId: 'a1',
          step: 'TASK_INTRODUCTION',
          action: 'VIEW',
          result: 'INVALID_RESULT' as OperationResult,
        }),
      ).toThrow()
    })
  })

  describe('convenience methods', () => {
    it('recordEnterStep creates ENTER_STEP event', () => {
      const event = recordEnterStep('u1', 'a1', 'VEHICLE_SELECTION')
      expect(event.step).toBe('VEHICLE_SELECTION')
      expect(event.action).toBe('ENTER_STEP')
      expect(event.result).toBe('SUCCESS')
    })

    it('recordView creates VIEW event', () => {
      const event = recordView('u1', 'a1', 'ROUTE_SURVEY')
      expect(event.action).toBe('VIEW')
    })

    it('recordSelect creates SELECT event', () => {
      const event = recordSelect('u1', 'a1', 'VEHICLE_SELECTION', {
        vehicleId: 'truck-1',
      })
      expect(event.action).toBe('SELECT')
      expect(event.metadata).toEqual({ vehicleId: 'truck-1' })
    })

    it('recordConfirm creates CONFIRM event', () => {
      const event = recordConfirm('u1', 'a1', 'VEHICLE_GROUP')
      expect(event.action).toBe('CONFIRM')
    })

    it('recordCheck with FAILED result', () => {
      const event = recordCheck('u1', 'a1', 'ROUTE_SURVEY', 'FAILED', {
        rule: 'height_clearance',
      })
      expect(event.action).toBe('CHECK')
      expect(event.result).toBe('FAILED')
    })

    it('recordCheck with SUCCESS result', () => {
      const event = recordCheck('u1', 'a1', 'ROUTE_SURVEY', 'SUCCESS')
      expect(event.action).toBe('CHECK')
      expect(event.result).toBe('SUCCESS')
    })

    it('recordReset creates RESET event', () => {
      const event = recordReset('u1', 'a1', 'CARGO_LOADING')
      expect(event.action).toBe('RESET')
    })

    it('recordUndo creates UNDO event', () => {
      const event = recordUndo('u1', 'a1', 'CARGO_LOADING')
      expect(event.action).toBe('UNDO')
    })

    it('recordStart creates START event', () => {
      const event = recordStart('u1', 'a1', 'TRANSPORT')
      expect(event.action).toBe('START')
    })

    it('recordPause creates PAUSE event', () => {
      const event = recordPause('u1', 'a1', 'TRANSPORT')
      expect(event.action).toBe('PAUSE')
    })

    it('recordResume creates RESUME event', () => {
      const event = recordResume('u1', 'a1', 'TRANSPORT')
      expect(event.action).toBe('RESUME')
    })

    it('recordComplete creates COMPLETE event', () => {
      const event = recordComplete('u1', 'a1', 'TRANSPORT')
      expect(event.action).toBe('COMPLETE')
      expect(event.result).toBe('SUCCESS')
    })

    it('recordBlocked creates BLOCKED event', () => {
      const event = recordBlocked('u1', 'a1', 'LASHING')
      expect(event.action).toBe('BLOCKED')
      expect(event.result).toBe('BLOCKED')
    })
  })

  describe('queries', () => {
    it('getEvents returns all events', () => {
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'VEHICLE_SELECTION',
        action: 'SELECT',
        result: 'SUCCESS',
      })
      expect(getEvents()).toHaveLength(2)
    })

    it('getEventsByAttempt filters by attempt', () => {
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      record({
        userId: 'u1',
        attemptId: 'a2',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      expect(getEventsByAttempt('a1')).toHaveLength(1)
    })

    it('getEventsByStep filters by step', () => {
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'VEHICLE_SELECTION',
        action: 'SELECT',
        result: 'SUCCESS',
      })
      expect(getEventsByStep('TASK_INTRODUCTION')).toHaveLength(1)
    })

    it('getEventCount returns correct count', () => {
      expect(getEventCount()).toBe(0)
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      expect(getEventCount()).toBe(1)
    })

    it('clearEvents removes all events', () => {
      record({
        userId: 'u1',
        attemptId: 'a1',
        step: 'TASK_INTRODUCTION',
        action: 'VIEW',
        result: 'SUCCESS',
      })
      clearEvents()
      expect(getEventCount()).toBe(0)
    })
  })

  describe('step enum', () => {
    it('contains all required steps', () => {
      expect(OPERATION_STEPS).toContain('TASK_INTRODUCTION')
      expect(OPERATION_STEPS).toContain('VEHICLE_SELECTION')
      expect(OPERATION_STEPS).toContain('ROUTE_SURVEY')
      expect(OPERATION_STEPS).toContain('VEHICLE_GROUP')
      expect(OPERATION_STEPS).toContain('CARGO_LOADING')
      expect(OPERATION_STEPS).toContain('LASHING')
      expect(OPERATION_STEPS).toContain('TRANSPORT_PRECHECK')
      expect(OPERATION_STEPS).toContain('TRANSPORT')
      expect(OPERATION_STEPS).toContain('RESULT')
      expect(OPERATION_STEPS).toContain('COMPLETION')
    })
  })

  describe('action enum', () => {
    it('contains all required actions', () => {
      expect(OPERATION_ACTIONS).toContain('ENTER_STEP')
      expect(OPERATION_ACTIONS).toContain('SELECT')
      expect(OPERATION_ACTIONS).toContain('CONFIRM')
      expect(OPERATION_ACTIONS).toContain('SUBMIT')
      expect(OPERATION_ACTIONS).toContain('RESET')
      expect(OPERATION_ACTIONS).toContain('UNDO')
      expect(OPERATION_ACTIONS).toContain('CHECK')
      expect(OPERATION_ACTIONS).toContain('PASS')
      expect(OPERATION_ACTIONS).toContain('FAIL')
      expect(OPERATION_ACTIONS).toContain('START')
      expect(OPERATION_ACTIONS).toContain('PAUSE')
      expect(OPERATION_ACTIONS).toContain('RESUME')
      expect(OPERATION_ACTIONS).toContain('COMPLETE')
    })
  })

  describe('result enum', () => {
    it('contains all required results', () => {
      expect(OPERATION_RESULTS).toContain('SUCCESS')
      expect(OPERATION_RESULTS).toContain('FAILED')
      expect(OPERATION_RESULTS).toContain('BLOCKED')
      expect(OPERATION_RESULTS).toContain('WARNING')
      expect(OPERATION_RESULTS).toContain('CANCELLED')
      expect(OPERATION_RESULTS).toContain('PENDING')
    })
  })

  describe('validation scenarios', () => {
    it('scenario: enter experiment generates correct log', () => {
      const event = recordEnterStep('user-1', 'attempt-1', 'TASK_INTRODUCTION')
      expect(event).toMatchObject({
        step: 'TASK_INTRODUCTION',
        action: 'ENTER_STEP',
        result: 'SUCCESS',
      })
    })

    it('scenario: select vehicle generates correct log', () => {
      const event = recordSelect('user-1', 'attempt-1', 'VEHICLE_SELECTION', {
        vehicleId: 'truck-01',
      })
      expect(event).toMatchObject({
        step: 'VEHICLE_SELECTION',
        action: 'SELECT',
        result: 'SUCCESS',
      })
    })

    it('scenario: rule failure generates correct log', () => {
      const event = recordCheck(
        'user-1',
        'attempt-1',
        'ROUTE_SURVEY',
        'FAILED',
        { rule: 'height_clearance' },
      )
      expect(event).toMatchObject({
        step: 'ROUTE_SURVEY',
        action: 'CHECK',
        result: 'FAILED',
      })
    })

    it('scenario: user undo generates correct log', () => {
      const event = recordUndo('user-1', 'attempt-1', 'CARGO_LOADING')
      expect(event).toMatchObject({
        step: 'CARGO_LOADING',
        action: 'UNDO',
        result: 'SUCCESS',
      })
    })
  })
})
