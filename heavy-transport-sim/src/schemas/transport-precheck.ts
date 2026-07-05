import { z } from 'zod'

export const transportPrecheckItemIdSchema = z.enum([
  'vehicle_selection',
  'route_selection',
  'vehicle_group',
  'cargo_loading',
  'lashing',
])

export const transportPrecheckItemStatusSchema = z.enum([
  'passed',
  'risk',
  'blocked',
  'missing',
])

export const transportPrecheckSeveritySchema = z.enum([
  'info',
  'warning',
  'blocking',
])

export const transportPrecheckItemSchema = z
  .object({
    id: transportPrecheckItemIdSchema,
    title: z.string().trim().min(1),
    stageName: z.string().trim().min(1),
    sourceModule: z.string().trim().min(1),
    sourceRecordId: z.string().trim().min(1).optional(),
    status: transportPrecheckItemStatusSchema,
    severity: transportPrecheckSeveritySchema,
    passed: z.boolean(),
    riskReasons: z.array(z.string()),
    blockedReasons: z.array(z.string()),
    summary: z.string().trim().min(1),
    returnPath: z.string().optional(),
    returnLabel: z.string().trim().min(1),
    updatedAt: z.string().optional(),
    teachingNote: z.string().trim().min(1),
  })
  .refine(
    (data) => {
      if (data.status === 'risk') {
        return data.riskReasons.length > 0
      }
      return true
    },
    { message: 'riskReasons must be non-empty when status is risk' },
  )
  .refine(
    (data) => {
      if (data.status === 'blocked' || data.status === 'missing') {
        return data.blockedReasons.length > 0
      }
      return true
    },
    {
      message:
        'blockedReasons must be non-empty when status is blocked or missing',
    },
  )

export const transportPrecheckReviewStatusSchema = z.enum([
  'ready',
  'ready_with_risk',
  'blocked',
  'missing',
  'invalid',
])

export const transportPrecheckBlockedReasonSchema = z.object({
  itemId: transportPrecheckItemIdSchema,
  message: z.string().trim().min(1),
  returnPath: z.string().optional(),
})

export const transportPrecheckReviewSchema = z
  .object({
    id: z.string().trim().min(1),
    attemptId: z.string().trim().min(1).optional(),
    routeId: z.string().trim().min(1).optional(),
    items: z.array(transportPrecheckItemSchema),
    passedItems: z.array(transportPrecheckItemSchema),
    riskItems: z.array(transportPrecheckItemSchema),
    blockedItems: z.array(transportPrecheckItemSchema),
    status: transportPrecheckReviewStatusSchema,
    canStartTransportAnimation: z.boolean(),
    requiresStudentConfirmation: z.boolean(),
    confirmedAt: z.string().datetime().optional(),
    blockedReasons: z.array(transportPrecheckBlockedReasonSchema),
    nextAction: z.string().trim().min(1),
    evaluatedAt: z.string().datetime(),
    engineVersion: z.string().trim().min(1),
  })
  .refine(
    (data) => {
      const ids = data.items.map((item) => item.id)
      const unique = new Set(ids)
      return unique.size === ids.length
    },
    { message: 'items must not contain duplicate ids' },
  )
  .refine((data) => data.items.length === 5, {
    message: 'items must contain exactly 5 precheck items',
  })
  .refine(
    (data) => {
      if (data.status === 'blocked' || data.status === 'missing') {
        return data.canStartTransportAnimation === false
      }
      return true
    },
    {
      message:
        'canStartTransportAnimation must be false when status is blocked or missing',
    },
  )
  .refine(
    (data) => {
      if (data.status === 'ready_with_risk') {
        return data.requiresStudentConfirmation === true
      }
      return true
    },
    {
      message:
        'requiresStudentConfirmation must be true when status is ready_with_risk',
    },
  )

export const transportPrecheckOperationLogActionSchema = z.enum([
  'view_transport_precheck',
  'collect_transport_precheck_items',
  'evaluate_transport_precheck',
  'confirm_transport_precheck',
  'transport_precheck_blocked',
  'return_to_modify_precheck_item',
  'precheck_risk_acknowledged',
])

export const transportPrecheckOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  attemptId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  action: transportPrecheckOperationLogActionSchema,
  itemId: transportPrecheckItemIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  result: z.enum(['success', 'blocked', 'failed', 'info']),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
