import { lashingToolSchema } from '../../schemas/lashing-tools'
import type {
  LashingTool,
  LashingToolId,
  LashingToolOperationLog,
  LashingToolSelectionState,
  LashingToolValidationResult,
} from '../../types/lashing-tools'
import { defaultLashingToolCatalog } from '../../data/lashing-tools/defaultLashingToolCatalog'

const now = () => new Date().toISOString()

export function validateLashingTool(
  tool: unknown,
): LashingToolValidationResult {
  const parsed = lashingToolSchema.safeParse(tool)
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    }
  }
  return { success: true, data: parsed.data as LashingTool }
}

export function validateLashingToolCatalog(tools: unknown[]): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []
  for (const tool of tools) {
    const result = validateLashingTool(tool)
    if (result.success === false) {
      errors.push(...result.errors)
    }
  }
  return { valid: errors.length === 0, errors }
}

export function getLashingToolById(
  toolId: LashingToolId,
): LashingTool | undefined {
  return defaultLashingToolCatalog.find((t) => t.id === toolId)
}

export function getLashingToolsByCategory(
  category: LashingTool['category'],
): LashingTool[] {
  return defaultLashingToolCatalog.filter((t) => t.category === category)
}

export function createLashingToolSelection(): LashingToolSelectionState {
  const timestamp = now()
  return {
    id: `lashing-selection-${Date.now()}`,
    selectedToolIds: [],
    lastAction: 'view_tool',
    updatedAt: timestamp,
    createdAt: timestamp,
  }
}

export function selectLashingTool(
  state: LashingToolSelectionState,
  toolId: LashingToolId,
): {
  state: LashingToolSelectionState
  log: LashingToolOperationLog
  accepted: boolean
  reason: string
} {
  const tool = getLashingToolById(toolId)
  if (!tool) {
    return {
      state,
      log: createLashingToolOperationLog('lashing_tool_selection_blocked', {
        message: `Unknown tool: ${toolId}`,
        toolId,
      }),
      accepted: false,
      reason: `Unknown tool: ${toolId}`,
    }
  }

  if (!tool.selectable) {
    return {
      state,
      log: createLashingToolOperationLog('lashing_tool_selection_blocked', {
        message: `Tool ${tool.name} is not selectable`,
        toolId,
      }),
      accepted: false,
      reason: `Tool ${tool.name} is not selectable`,
    }
  }

  if (state.selectedToolIds.includes(toolId)) {
    return {
      state,
      log: createLashingToolOperationLog('lashing_tool_selection_blocked', {
        message: `Tool ${tool.name} is already selected`,
        toolId,
      }),
      accepted: false,
      reason: `Tool ${tool.name} is already selected`,
    }
  }

  const timestamp = now()
  const newState: LashingToolSelectionState = {
    ...state,
    selectedToolIds: [...state.selectedToolIds, toolId],
    activeToolId: toolId,
    lastAction: 'select_tool',
    updatedAt: timestamp,
  }

  return {
    state: newState,
    log: createLashingToolOperationLog('select_lashing_tool', {
      message: `Selected tool: ${tool.name}`,
      toolId,
      beforeValue: JSON.stringify(state.selectedToolIds),
      afterValue: JSON.stringify(newState.selectedToolIds),
    }),
    accepted: true,
    reason: `Selected tool: ${tool.name}`,
  }
}

export function unselectLashingTool(
  state: LashingToolSelectionState,
  toolId: LashingToolId,
): {
  state: LashingToolSelectionState
  log: LashingToolOperationLog
  accepted: boolean
  reason: string
} {
  if (!state.selectedToolIds.includes(toolId)) {
    return {
      state,
      log: createLashingToolOperationLog('lashing_tool_selection_blocked', {
        message: `Tool is not currently selected`,
        toolId,
      }),
      accepted: false,
      reason: `Tool is not currently selected`,
    }
  }

  const tool = getLashingToolById(toolId)
  const timestamp = now()
  const newSelectedIds = state.selectedToolIds.filter((id) => id !== toolId)
  const newState: LashingToolSelectionState = {
    ...state,
    selectedToolIds: newSelectedIds,
    activeToolId:
      state.activeToolId === toolId ? undefined : state.activeToolId,
    lastAction: 'unselect_tool',
    updatedAt: timestamp,
  }

  return {
    state: newState,
    log: createLashingToolOperationLog('unselect_lashing_tool', {
      message: `Unselected tool: ${tool?.name ?? toolId}`,
      toolId,
      beforeValue: JSON.stringify(state.selectedToolIds),
      afterValue: JSON.stringify(newSelectedIds),
    }),
    accepted: true,
    reason: `Unselected tool: ${tool?.name ?? toolId}`,
  }
}

export function toggleLashingToolSelection(
  state: LashingToolSelectionState,
  toolId: LashingToolId,
): {
  state: LashingToolSelectionState
  log: LashingToolOperationLog
  accepted: boolean
  reason: string
} {
  if (state.selectedToolIds.includes(toolId)) {
    return unselectLashingTool(state, toolId)
  }
  return selectLashingTool(state, toolId)
}

export function clearLashingToolSelection(state: LashingToolSelectionState): {
  state: LashingToolSelectionState
  log: LashingToolOperationLog
} {
  const timestamp = now()
  const newState: LashingToolSelectionState = {
    ...state,
    selectedToolIds: [],
    activeToolId: undefined,
    lastAction: 'clear_selection',
    updatedAt: timestamp,
  }

  return {
    state: newState,
    log: createLashingToolOperationLog('clear_lashing_tool_selection', {
      message: 'Cleared all tool selections',
      beforeValue: JSON.stringify(state.selectedToolIds),
      afterValue: JSON.stringify([]),
    }),
  }
}

export function createLashingToolOperationLog(
  action: LashingToolOperationLog['action'],
  opts: {
    message: string
    toolId?: LashingToolId
    beforeValue?: string
    afterValue?: string
  },
): LashingToolOperationLog {
  return {
    id: `lashing-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    toolId: opts.toolId,
    beforeValue: opts.beforeValue,
    afterValue: opts.afterValue,
    message: opts.message,
    createdAt: now(),
  }
}

export function validateSelectedLashingTools(
  selectedToolIds: LashingToolId[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  const seen = new Set<LashingToolId>()
  for (const toolId of selectedToolIds) {
    if (seen.has(toolId)) {
      errors.push(`Duplicate tool ID: ${toolId}`)
    }
    seen.add(toolId)
    const tool = getLashingToolById(toolId)
    if (!tool) {
      errors.push(`Unknown tool ID: ${toolId}`)
    }
  }
  return { valid: errors.length === 0, errors }
}

export { defaultLashingToolCatalog as createLashingToolCatalog }
