import { z } from 'zod'
import type {
  OperationStep,
  OperationAction,
  OperationResult,
} from '../types/operation-log'

export const operationStepSchema = z
  .string()
  .refine(
    (v): v is OperationStep =>
      [
        'TASK_INTRODUCTION',
        'VEHICLE_SELECTION',
        'ROUTE_SURVEY',
        'VEHICLE_GROUP',
        'CARGO_LOADING',
        'LASHING',
        'TRANSPORT_PRECHECK',
        'TRANSPORT',
        'RESULT',
        'COMPLETION',
      ].includes(v),
    { message: 'Invalid operation step' },
  )

export const operationActionSchema = z
  .string()
  .refine(
    (v): v is OperationAction =>
      [
        'ENTER_STEP',
        'VIEW',
        'SELECT',
        'CONFIRM',
        'SUBMIT',
        'RESET',
        'UNDO',
        'CHECK',
        'PASS',
        'FAIL',
        'START',
        'PAUSE',
        'RESUME',
        'COMPLETE',
        'BLOCKED',
        'NAVIGATE',
      ].includes(v),
    { message: 'Invalid operation action' },
  )

export const operationResultSchema = z
  .string()
  .refine(
    (v): v is OperationResult =>
      [
        'SUCCESS',
        'FAILED',
        'BLOCKED',
        'WARNING',
        'CANCELLED',
        'PENDING',
        'INFO',
      ].includes(v),
    { message: 'Invalid operation result' },
  )

export const operationLogEventSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  attemptId: z.string().min(1),
  step: operationStepSchema,
  action: operationActionSchema,
  result: operationResultSchema,
  timestamp: z.string().datetime(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const createOperationLogInputSchema = z.object({
  userId: z.string().min(1),
  attemptId: z.string().min(1),
  step: operationStepSchema,
  action: operationActionSchema,
  result: operationResultSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export function validateOperationLogEvent(data: unknown) {
  return operationLogEventSchema.parse(data)
}

export function validateCreateOperationLogInput(data: unknown) {
  return createOperationLogInputSchema.parse(data)
}
