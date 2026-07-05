import { z } from 'zod'

export const transportKeyResultIdSchema = z.enum([
  'vehicle_selection',
  'route_selection',
  'vehicle_group',
  'cargo_loading',
  'lashing',
])

export const transportKeyResultStatusSchema = z.enum([
  'pass',
  'fail',
  'missing',
  'blocked',
  'unknown',
])

export const transportKeyResultSchema = z.object({
  id: transportKeyResultIdSchema,
  title: z.string().trim().min(1),
  stageName: z.string().trim().min(1),
  sourceModule: z.string().trim().min(1),
  sourceRecordId: z.string().trim().min(1).optional(),
  exists: z.boolean(),
  passed: z.boolean(),
  traceable: z.boolean(),
  status: transportKeyResultStatusSchema,
  summary: z.string().trim().min(1),
  missingReason: z.string().optional(),
  failedReason: z.string().optional(),
  returnPath: z.string().optional(),
  updatedAt: z.string().optional(),
  teachingNote: z.string().trim().min(1),
})

export const transportReadinessStatusSchema = z.enum([
  'ready',
  'blocked',
  'missing_required_result',
  'failed_required_result',
  'untraceable_result',
  'invalid',
])

export const transportBlockedReasonCodeSchema = z.enum([
  'missing_result',
  'failed_result',
  'untraceable_result',
  'invalid_result',
  'source_unavailable',
])

export const transportBlockedReasonSchema = z.object({
  resultId: transportKeyResultIdSchema,
  code: transportBlockedReasonCodeSchema,
  message: z.string().trim().min(1),
  returnPath: z.string().optional(),
})

export const transportInputSummarySchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1).optional(),
    keyResults: z.array(transportKeyResultSchema),
    status: transportReadinessStatusSchema,
    canEnterTransport: z.boolean(),
    blockedReasons: z.array(transportBlockedReasonSchema),
    nextAction: z.string().trim().min(1),
    evaluatedAt: z.string().datetime(),
    engineVersion: z.string().trim().min(1),
  })
  .refine(
    (data) => {
      const ids = data.keyResults.map((r) => r.id)
      const unique = new Set(ids)
      return unique.size === ids.length
    },
    { message: 'keyResults must not contain duplicate ids' },
  )
  .refine((data) => data.keyResults.length === 5, {
    message: 'keyResults must contain exactly 5 results',
  })

export const transportSummaryOperationLogActionSchema = z.enum([
  'view_transport_input_summary',
  'collect_transport_key_results',
  'evaluate_transport_readiness',
  'transport_entry_blocked',
  'transport_entry_allowed',
  'return_to_fix_key_result',
])

export const transportSummaryOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: transportSummaryOperationLogActionSchema,
  resultId: transportKeyResultIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
