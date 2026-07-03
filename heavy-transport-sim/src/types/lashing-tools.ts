export type LashingToolId =
  | 'rubber_pad'
  | 'ladder'
  | 'safety_belt'
  | 'steel_wire_rope'
  | 'chain_hoist'
  | 'anti_wear_liner'

export type LashingToolCategory =
  | 'support'
  | 'access'
  | 'safety'
  | 'connection'
  | 'tensioning'
  | 'protection'

export type LashingTool = {
  id: LashingToolId
  name: string
  category: LashingToolCategory
  shortDescription: string
  purpose: string
  usageScenario: string
  safetyNotice: string
  commonMistakes: string[]
  relatedFutureDay: 'day86' | 'day87' | 'day88' | 'day89' | 'day90' | 'day91'
  selectable: boolean
  teachingNote: string
}

export type LashingToolSelectionState = {
  id: string
  selectedToolIds: LashingToolId[]
  activeToolId?: LashingToolId
  lastAction:
    | 'view_tool'
    | 'select_tool'
    | 'unselect_tool'
    | 'clear_selection'
    | 'blocked'
  updatedAt: string
  createdAt: string
}

export type LashingToolOperationLog = {
  id: string
  routeId?: string
  attemptId?: string
  action:
    | 'view_lashing_toolbar'
    | 'view_lashing_tool_detail'
    | 'select_lashing_tool'
    | 'unselect_lashing_tool'
    | 'clear_lashing_tool_selection'
    | 'lashing_tool_selection_blocked'
  toolId?: LashingToolId
  beforeValue?: string
  afterValue?: string
  message: string
  createdAt: string
}

export type LashingToolValidationResult =
  | { success: true; data: LashingTool }
  | { success: false; errors: string[] }
