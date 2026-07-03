import { z } from 'zod'

export const lashingToolIdSchema = z.enum([
  'rubber_pad',
  'ladder',
  'safety_belt',
  'steel_wire_rope',
  'chain_hoist',
  'anti_wear_liner',
])

export const lashingToolCategorySchema = z.enum([
  'support',
  'access',
  'safety',
  'connection',
  'tensioning',
  'protection',
])

export const lashingToolSchema = z.object({
  id: lashingToolIdSchema,
  name: z.string().trim().min(1),
  category: lashingToolCategorySchema,
  shortDescription: z.string().trim().min(1),
  purpose: z.string().trim().min(1),
  usageScenario: z.string().trim().min(1),
  safetyNotice: z.string().trim().min(1),
  commonMistakes: z.array(z.string().trim().min(1)).min(1),
  relatedFutureDay: z.enum([
    'day86',
    'day87',
    'day88',
    'day89',
    'day90',
    'day91',
  ]),
  selectable: z.literal(true),
  teachingNote: z.string().trim().min(1),
})

export const lashingToolSelectionStateSchema = z.object({
  id: z.string().trim().min(1),
  selectedToolIds: z.array(lashingToolIdSchema),
  activeToolId: lashingToolIdSchema.optional(),
  lastAction: z.enum([
    'view_tool',
    'select_tool',
    'unselect_tool',
    'clear_selection',
    'blocked',
  ]),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
})

export const lashingToolOperationLogSchema = z.object({
  id: z.string().trim().min(1),
  routeId: z.string().trim().min(1).optional(),
  attemptId: z.string().trim().min(1).optional(),
  action: z.enum([
    'view_lashing_toolbar',
    'view_lashing_tool_detail',
    'select_lashing_tool',
    'unselect_lashing_tool',
    'clear_lashing_tool_selection',
    'lashing_tool_selection_blocked',
  ]),
  toolId: lashingToolIdSchema.optional(),
  beforeValue: z.string().optional(),
  afterValue: z.string().optional(),
  message: z.string().trim().min(1),
  createdAt: z.string().datetime(),
})
