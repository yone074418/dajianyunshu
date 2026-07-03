import { describe, expect, it } from 'vitest'
import {
  validateLashingTool,
  validateLashingToolCatalog,
  getLashingToolById,
  getLashingToolsByCategory,
  createLashingToolSelection,
  selectLashingTool,
  unselectLashingTool,
  toggleLashingToolSelection,
  clearLashingToolSelection,
  createLashingToolOperationLog,
  validateSelectedLashingTools,
  createLashingToolCatalog,
} from './lashingToolRules'
import { defaultLashingToolCatalog } from '../../data/lashing-tools/defaultLashingToolCatalog'
import type { LashingToolId } from '../../types/lashing-tools'

describe('lashing tool catalog', () => {
  it('exports a catalog with at least 6 tools', () => {
    expect(defaultLashingToolCatalog.length).toBeGreaterThanOrEqual(6)
  })

  it('has unique tool IDs', () => {
    const ids = defaultLashingToolCatalog.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has non-empty names for all tools', () => {
    for (const tool of defaultLashingToolCatalog) {
      expect(tool.name.trim().length).toBeGreaterThan(0)
    }
  })

  it('has purpose for all tools', () => {
    for (const tool of defaultLashingToolCatalog) {
      expect(tool.purpose.trim().length).toBeGreaterThan(0)
    }
  })

  it('has safetyNotice for all tools', () => {
    for (const tool of defaultLashingToolCatalog) {
      expect(tool.safetyNotice.trim().length).toBeGreaterThan(0)
    }
  })

  it('has relatedFutureDay for all tools', () => {
    const validDays = ['day86', 'day87', 'day88', 'day89', 'day90', 'day91']
    for (const tool of defaultLashingToolCatalog) {
      expect(validDays).toContain(tool.relatedFutureDay)
    }
  })

  it('has commonMistakes as non-empty array for all tools', () => {
    for (const tool of defaultLashingToolCatalog) {
      expect(Array.isArray(tool.commonMistakes)).toBe(true)
      expect(tool.commonMistakes.length).toBeGreaterThan(0)
    }
  })

  it('contains all six required tools', () => {
    const ids = defaultLashingToolCatalog.map((t) => t.id)
    expect(ids).toContain('rubber_pad')
    expect(ids).toContain('ladder')
    expect(ids).toContain('safety_belt')
    expect(ids).toContain('steel_wire_rope')
    expect(ids).toContain('chain_hoist')
    expect(ids).toContain('anti_wear_liner')
  })

  it('all tools are selectable', () => {
    for (const tool of defaultLashingToolCatalog) {
      expect(tool.selectable).toBe(true)
    }
  })
})

describe('lashing tool validation', () => {
  it('validates a correct tool', () => {
    const result = validateLashingTool(defaultLashingToolCatalog[0])
    expect(result.success).toBe(true)
  })

  it('rejects a tool with empty name', () => {
    const result = validateLashingTool({
      ...defaultLashingToolCatalog[0],
      name: '',
    })
    expect(result.success).toBe(false)
    if (result.success === false) {
      expect(result.errors.length).toBeGreaterThan(0)
    }
  })

  it('rejects a tool with invalid id', () => {
    const result = validateLashingTool({
      ...defaultLashingToolCatalog[0],
      id: 'invalid_tool',
    })
    expect(result.success).toBe(false)
  })

  it('rejects a tool with empty commonMistakes', () => {
    const result = validateLashingTool({
      ...defaultLashingToolCatalog[0],
      commonMistakes: [],
    })
    expect(result.success).toBe(false)
  })

  it('validates the entire catalog', () => {
    const result = validateLashingToolCatalog(defaultLashingToolCatalog)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('rejects catalog with invalid tools', () => {
    const result = validateLashingToolCatalog([
      { ...defaultLashingToolCatalog[0], name: '' },
    ])
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('getLashingToolById', () => {
  it('finds a tool by ID', () => {
    const tool = getLashingToolById('rubber_pad')
    expect(tool).toBeDefined()
    expect(tool!.name).toBe('橡胶垫')
  })

  it('returns undefined for unknown ID', () => {
    expect(getLashingToolById('unknown' as LashingToolId)).toBeUndefined()
  })
})

describe('getLashingToolsByCategory', () => {
  it('filters tools by category', () => {
    const supportTools = getLashingToolsByCategory('support')
    expect(supportTools.length).toBeGreaterThan(0)
    for (const tool of supportTools) {
      expect(tool.category).toBe('support')
    }
  })
})

describe('lashing tool selection', () => {
  it('creates initial selection state', () => {
    const state = createLashingToolSelection()
    expect(state.selectedToolIds).toEqual([])
    expect(state.lastAction).toBe('view_tool')
  })

  it('selects a tool successfully', () => {
    const state = createLashingToolSelection()
    const result = selectLashingTool(state, 'rubber_pad')
    expect(result.accepted).toBe(true)
    expect(result.state.selectedToolIds).toContain('rubber_pad')
    expect(result.state.activeToolId).toBe('rubber_pad')
  })

  it('unselects a tool successfully', () => {
    const state = createLashingToolSelection()
    const selected = selectLashingTool(state, 'rubber_pad')
    const result = unselectLashingTool(selected.state, 'rubber_pad')
    expect(result.accepted).toBe(true)
    expect(result.state.selectedToolIds).not.toContain('rubber_pad')
  })

  it('prevents duplicate selection', () => {
    const state = createLashingToolSelection()
    const first = selectLashingTool(state, 'rubber_pad')
    const second = selectLashingTool(first.state, 'rubber_pad')
    expect(second.accepted).toBe(false)
    expect(second.state.selectedToolIds.length).toBe(1)
  })

  it('prevents unselecting non-selected tool', () => {
    const state = createLashingToolSelection()
    const result = unselectLashingTool(state, 'rubber_pad')
    expect(result.accepted).toBe(false)
  })

  it('toggle selects when not selected', () => {
    const state = createLashingToolSelection()
    const result = toggleLashingToolSelection(state, 'ladder')
    expect(result.accepted).toBe(true)
    expect(result.state.selectedToolIds).toContain('ladder')
  })

  it('toggle unselects when already selected', () => {
    const state = createLashingToolSelection()
    const selected = selectLashingTool(state, 'ladder')
    const result = toggleLashingToolSelection(selected.state, 'ladder')
    expect(result.accepted).toBe(true)
    expect(result.state.selectedToolIds).not.toContain('ladder')
  })

  it('clears all selections', () => {
    const state = createLashingToolSelection()
    const s1 = selectLashingTool(state, 'rubber_pad')
    const s2 = selectLashingTool(s1.state, 'ladder')
    const result = clearLashingToolSelection(s2.state)
    expect(result.state.selectedToolIds).toEqual([])
    expect(result.state.activeToolId).toBeUndefined()
  })

  it('can select all six tools', () => {
    let state = createLashingToolSelection()
    const toolIds: LashingToolId[] = [
      'rubber_pad',
      'ladder',
      'safety_belt',
      'steel_wire_rope',
      'chain_hoist',
      'anti_wear_liner',
    ]
    for (const toolId of toolIds) {
      const result = selectLashingTool(state, toolId)
      expect(result.accepted).toBe(true)
      state = result.state
    }
    expect(state.selectedToolIds.length).toBe(6)
  })

  it('can unselect all six tools', () => {
    let state = createLashingToolSelection()
    const toolIds: LashingToolId[] = [
      'rubber_pad',
      'ladder',
      'safety_belt',
      'steel_wire_rope',
      'chain_hoist',
      'anti_wear_liner',
    ]
    for (const toolId of toolIds) {
      state = selectLashingTool(state, toolId).state
    }
    for (const toolId of toolIds) {
      const result = unselectLashingTool(state, toolId)
      expect(result.accepted).toBe(true)
      state = result.state
    }
    expect(state.selectedToolIds.length).toBe(0)
  })
})

describe('lashing tool operation log', () => {
  it('creates a log entry', () => {
    const log = createLashingToolOperationLog('view_lashing_tool_detail', {
      message: 'Viewed rubber pad detail',
      toolId: 'rubber_pad',
    })
    expect(log.action).toBe('view_lashing_tool_detail')
    expect(log.message).toBe('Viewed rubber pad detail')
    expect(log.toolId).toBe('rubber_pad')
    expect(log.createdAt).toBeTruthy()
  })

  it('generates unique log IDs', () => {
    const log1 = createLashingToolOperationLog('select_lashing_tool', {
      message: 'test',
    })
    const log2 = createLashingToolOperationLog('select_lashing_tool', {
      message: 'test',
    })
    expect(log1.id).not.toBe(log2.id)
  })

  it('select action produces correct log', () => {
    const state = createLashingToolSelection()
    const result = selectLashingTool(state, 'steel_wire_rope')
    expect(result.log.action).toBe('select_lashing_tool')
    expect(result.log.toolId).toBe('steel_wire_rope')
  })

  it('unselect action produces correct log', () => {
    const state = createLashingToolSelection()
    const selected = selectLashingTool(state, 'chain_hoist')
    const result = unselectLashingTool(selected.state, 'chain_hoist')
    expect(result.log.action).toBe('unselect_lashing_tool')
    expect(result.log.toolId).toBe('chain_hoist')
  })

  it('blocked duplicate selection produces correct log', () => {
    const state = createLashingToolSelection()
    const first = selectLashingTool(state, 'ladder')
    const second = selectLashingTool(first.state, 'ladder')
    expect(second.log.action).toBe('lashing_tool_selection_blocked')
  })
})

describe('validateSelectedLashingTools', () => {
  it('validates correct selection', () => {
    const result = validateSelectedLashingTools([
      'rubber_pad',
      'ladder',
      'safety_belt',
    ])
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('detects duplicate IDs', () => {
    const result = validateSelectedLashingTools(['rubber_pad', 'rubber_pad'])
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.includes('Duplicate'))).toBe(true)
  })

  it('detects unknown IDs', () => {
    const result = validateSelectedLashingTools([
      'rubber_pad',
      'unknown_tool' as LashingToolId,
    ])
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.includes('Unknown'))).toBe(true)
  })
})

describe('createLashingToolCatalog alias', () => {
  it('is the same reference as defaultLashingToolCatalog', () => {
    expect(createLashingToolCatalog).toBe(defaultLashingToolCatalog)
  })
})
