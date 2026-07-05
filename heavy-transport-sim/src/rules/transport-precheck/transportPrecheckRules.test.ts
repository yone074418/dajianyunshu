import { describe, expect, it } from 'vitest'
import {
  collectPrecheckItem,
  collectPrecheckItems,
  classifyPrecheckItems,
  evaluateTransportPrecheckReadiness,
  confirmTransportPrecheck,
  createTransportPrecheckReview,
  createReturnToModifyLink,
  createTransportPrecheckOperationLog,
  validateTransportPrecheckReview,
  defaultPrecheckItemDefinitions,
} from './transportPrecheckRules'
import type { TransportKeyResult } from '../../types/transport-summary'
import type {
  TransportPrecheckItem,
  TransportPrecheckItemId,
} from '../../types/transport-precheck'

describe('transportPrecheckRules', () => {
  describe('defaultPrecheckItemDefinitions', () => {
    it('has 5 precheck item definitions', () => {
      expect(defaultPrecheckItemDefinitions).toHaveLength(5)
    })

    it('has unique ids', () => {
      const ids = defaultPrecheckItemDefinitions.map((d) => d.id)
      expect(new Set(ids).size).toBe(5)
    })

    it('covers all five required precheck items', () => {
      const ids = defaultPrecheckItemDefinitions.map((d) => d.id).sort()
      expect(ids).toEqual([
        'cargo_loading',
        'lashing',
        'route_selection',
        'vehicle_group',
        'vehicle_selection',
      ])
    })
  })

  describe('collectPrecheckItem', () => {
    it('returns missing status when key result does not exist', () => {
      const keyResult: TransportKeyResult = {
        id: 'vehicle_selection',
        title: '配车结果',
        stageName: '配车阶段',
        sourceModule: 'vehicle-combinations',
        exists: false,
        passed: false,
        traceable: false,
        status: 'missing',
        summary: '配车结果尚未完成。',
        teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
      }
      const item = collectPrecheckItem(keyResult)
      expect(item.status).toBe('missing')
      expect(item.passed).toBe(false)
      expect(item.severity).toBe('blocking')
      expect(item.blockedReasons.length).toBeGreaterThan(0)
    })

    it('returns blocked status when key result exists but not passed', () => {
      const keyResult: TransportKeyResult = {
        id: 'vehicle_selection',
        title: '配车结果',
        stageName: '配车阶段',
        sourceModule: 'vehicle-combinations',
        exists: true,
        passed: false,
        traceable: true,
        status: 'fail',
        summary: '配车结果未通过。',
        failedReason: '车辆配置不符合要求。',
        teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
      }
      const item = collectPrecheckItem(keyResult)
      expect(item.status).toBe('blocked')
      expect(item.passed).toBe(false)
      expect(item.severity).toBe('blocking')
      expect(item.blockedReasons.length).toBeGreaterThan(0)
    })

    it('returns blocked status when key result exists but not traceable', () => {
      const keyResult: TransportKeyResult = {
        id: 'vehicle_selection',
        title: '配车结果',
        stageName: '配车阶段',
        sourceModule: 'vehicle-combinations',
        exists: true,
        passed: true,
        traceable: false,
        status: 'blocked',
        summary: '配车结果不可追溯。',
        teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
      }
      const item = collectPrecheckItem(keyResult)
      expect(item.status).toBe('blocked')
      expect(item.passed).toBe(false)
      expect(item.severity).toBe('blocking')
      expect(item.blockedReasons.length).toBeGreaterThan(0)
    })

    it('returns passed status when all conditions are met', () => {
      const keyResult: TransportKeyResult = {
        id: 'vehicle_selection',
        title: '配车结果',
        stageName: '配车阶段',
        sourceModule: 'vehicle-combinations',
        exists: true,
        passed: true,
        traceable: true,
        status: 'pass',
        summary: '配车结果已通过。',
        teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
      }
      const item = collectPrecheckItem(keyResult)
      expect(item.status).toBe('passed')
      expect(item.passed).toBe(true)
      expect(item.severity).toBe('info')
      expect(item.riskReasons.length).toBe(0)
      expect(item.blockedReasons.length).toBe(0)
    })

    it('returns risk status when risk reasons are provided', () => {
      const keyResult: TransportKeyResult = {
        id: 'vehicle_selection',
        title: '配车结果',
        stageName: '配车阶段',
        sourceModule: 'vehicle-combinations',
        exists: true,
        passed: true,
        traceable: true,
        status: 'pass',
        summary: '配车结果已通过。',
        teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
      }
      const item = collectPrecheckItem(keyResult, {
        riskReasons: ['车辆配置接近边界值，请复查。'],
        severity: 'warning',
      })
      expect(item.status).toBe('risk')
      expect(item.passed).toBe(true)
      expect(item.severity).toBe('warning')
      expect(item.riskReasons.length).toBeGreaterThan(0)
    })
  })

  describe('collectPrecheckItems', () => {
    it('collects precheck items for all key results', () => {
      const keyResults: TransportKeyResult[] =
        defaultPrecheckItemDefinitions.map((def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          exists: true,
          passed: true,
          traceable: true,
          status: 'pass' as const,
          summary: `${def.title}已通过。`,
          teachingNote: def.teachingNote,
        }))
      const items = collectPrecheckItems(keyResults)
      expect(items).toHaveLength(5)
    })
  })

  describe('classifyPrecheckItems', () => {
    it('classifies items correctly', () => {
      const items: TransportPrecheckItem[] = [
        {
          id: 'vehicle_selection',
          title: '配车结果',
          stageName: '配车阶段',
          sourceModule: 'vehicle-combinations',
          status: 'passed',
          severity: 'info',
          passed: true,
          riskReasons: [],
          blockedReasons: [],
          summary: '配车结果已通过。',
          returnPath: '/student/vehicle-combinations',
          returnLabel: '返回配车',
          teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
        },
        {
          id: 'route_selection',
          title: '路线结果',
          stageName: '路线勘测阶段',
          sourceModule: 'route-survey',
          status: 'risk',
          severity: 'warning',
          passed: true,
          riskReasons: ['路线存在边界条件，请复查。'],
          blockedReasons: [],
          summary: '路线结果存在风险。',
          returnPath: '/student/route-survey',
          returnLabel: '返回路线勘测',
          teachingNote: '路线勘测阶段确定运输路线、检查障碍和获取路线建议。',
        },
        {
          id: 'vehicle_group',
          title: '车组结果',
          stageName: '车组配置阶段',
          sourceModule: 'trailer-selection',
          status: 'blocked',
          severity: 'blocking',
          passed: false,
          riskReasons: [],
          blockedReasons: ['车组结果未通过。'],
          summary: '车组结果未通过。',
          returnPath: '/student/trailer-selection',
          returnLabel: '返回车组配置',
          teachingNote: '车组配置阶段确定挂车轴线、液压支撑和最终车组方案。',
        },
        {
          id: 'cargo_loading',
          title: '装车结果',
          stageName: '货物装车阶段',
          sourceModule: 'cargo-placement',
          status: 'missing',
          severity: 'blocking',
          passed: false,
          riskReasons: [],
          blockedReasons: ['装车结果尚未完成。'],
          summary: '装车结果尚未完成。',
          returnPath: '/student/cargo-placement',
          returnLabel: '返回货物装车',
          teachingNote:
            '货物装车阶段完成货物放置、重心检查、载荷反馈和装车评分。',
        },
        {
          id: 'lashing',
          title: '绑扎结果',
          stageName: '绑扎加固阶段',
          sourceModule: 'lashing-finish',
          status: 'passed',
          severity: 'info',
          passed: true,
          riskReasons: [],
          blockedReasons: [],
          summary: '绑扎结果已通过。',
          returnPath: '/student/lashing-finish',
          returnLabel: '返回绑扎加固',
          teachingNote:
            '绑扎加固阶段完成工具选择、准备顺序、绑扎点选择、钢丝绳连接、规则检查和收尾操作。',
        },
      ]

      const { passedItems, riskItems, blockedItems } =
        classifyPrecheckItems(items)
      expect(passedItems).toHaveLength(2)
      expect(riskItems).toHaveLength(1)
      expect(blockedItems).toHaveLength(2)
    })
  })

  describe('evaluateTransportPrecheckReadiness', () => {
    it('returns ready status when all items passed', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: 'passed' as const,
          severity: 'info' as const,
          passed: true,
          riskReasons: [],
          blockedReasons: [],
          summary: `${def.title}已通过。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      )

      const { review } = evaluateTransportPrecheckReadiness(items)
      expect(review.status).toBe('ready')
      expect(review.canStartTransportAnimation).toBe(true)
      expect(review.requiresStudentConfirmation).toBe(false)
    })

    it('returns ready_with_risk status when risk items exist', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'risk' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'warning' : 'info',
          passed: true,
          riskReasons:
            def.id === 'vehicle_selection' ? ['车辆配置接近边界值。'] : [],
          blockedReasons: [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '存在风险' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      ) as TransportPrecheckItem[]

      const { review } = evaluateTransportPrecheckReadiness(items)
      expect(review.status).toBe('ready_with_risk')
      expect(review.requiresStudentConfirmation).toBe(true)
      expect(review.canStartTransportAnimation).toBe(false)
    })

    it('returns blocked status when blocked items exist', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'blocked' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'blocking' : 'info',
          passed: def.id !== 'vehicle_selection',
          riskReasons: [],
          blockedReasons:
            def.id === 'vehicle_selection' ? ['配车结果未通过。'] : [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '未通过' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      ) as TransportPrecheckItem[]

      const { review } = evaluateTransportPrecheckReadiness(items)
      expect(review.status).toBe('blocked')
      expect(review.canStartTransportAnimation).toBe(false)
      expect(review.requiresStudentConfirmation).toBe(false)
    })

    it('returns blocked status when missing items exist', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'missing' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'blocking' : 'info',
          passed: def.id !== 'vehicle_selection',
          riskReasons: [],
          blockedReasons:
            def.id === 'vehicle_selection' ? ['配车结果尚未完成。'] : [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '尚未完成' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      ) as TransportPrecheckItem[]

      const { review } = evaluateTransportPrecheckReadiness(items)
      expect(review.status).toBe('blocked')
      expect(review.canStartTransportAnimation).toBe(false)
      expect(review.requiresStudentConfirmation).toBe(false)
    })

    it('allows transport animation after risk confirmation', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'risk' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'warning' : 'info',
          passed: true,
          riskReasons:
            def.id === 'vehicle_selection' ? ['车辆配置接近边界值。'] : [],
          blockedReasons: [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '存在风险' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      ) as TransportPrecheckItem[]

      const { review } = evaluateTransportPrecheckReadiness(items, true)
      expect(review.status).toBe('ready_with_risk')
      expect(review.canStartTransportAnimation).toBe(true)
    })
  })

  describe('confirmTransportPrecheck', () => {
    it('confirms risk review and allows transport animation', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'risk' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'warning' : 'info',
          passed: true,
          riskReasons:
            def.id === 'vehicle_selection' ? ['车辆配置接近边界值。'] : [],
          blockedReasons: [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '存在风险' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      ) as TransportPrecheckItem[]

      const { review: initialReview } =
        evaluateTransportPrecheckReadiness(items)
      expect(initialReview.canStartTransportAnimation).toBe(false)

      const confirmedReview = confirmTransportPrecheck(initialReview)
      expect(confirmedReview.canStartTransportAnimation).toBe(true)
      expect(confirmedReview.confirmedAt).toBeTruthy()
    })

    it('does nothing if review is not ready_with_risk', () => {
      const items: TransportPrecheckItem[] = defaultPrecheckItemDefinitions.map(
        (def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: 'passed' as const,
          severity: 'info' as const,
          passed: true,
          riskReasons: [],
          blockedReasons: [],
          summary: `${def.title}已通过。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        }),
      )

      const { review: initialReview } =
        evaluateTransportPrecheckReadiness(items)
      const confirmedReview = confirmTransportPrecheck(initialReview)
      expect(confirmedReview).toEqual(initialReview)
    })
  })

  describe('createTransportPrecheckReview', () => {
    it('creates review from key results', () => {
      const keyResults: TransportKeyResult[] =
        defaultPrecheckItemDefinitions.map((def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          exists: true,
          passed: true,
          traceable: true,
          status: 'pass' as const,
          summary: `${def.title}已通过。`,
          teachingNote: def.teachingNote,
        }))

      const review = createTransportPrecheckReview(keyResults)
      expect(review.status).toBe('ready')
      expect(review.items).toHaveLength(5)
    })
  })

  describe('createReturnToModifyLink', () => {
    it('returns correct path and label', () => {
      const link = createReturnToModifyLink('vehicle_selection')
      expect(link.path).toBe('/student/vehicle-combinations')
      expect(link.label).toBe('返回配车')
    })

    it('returns default for unknown id', () => {
      const link = createReturnToModifyLink(
        'unknown' as unknown as TransportPrecheckItemId,
      )
      expect(link.path).toBe('/')
      expect(link.label).toBe('返回')
    })
  })

  describe('createTransportPrecheckOperationLog', () => {
    it('creates log with required fields', () => {
      const log = createTransportPrecheckOperationLog(
        'view_transport_precheck',
        {
          result: 'info',
          message: '查看运输前复验页面。',
        },
      )
      expect(log.id).toBeTruthy()
      expect(log.action).toBe('view_transport_precheck')
      expect(log.result).toBe('info')
      expect(log.message).toBe('查看运输前复验页面。')
      expect(log.createdAt).toBeTruthy()
    })
  })

  describe('validateTransportPrecheckReview', () => {
    it('validates correct review', () => {
      const keyResults: TransportKeyResult[] =
        defaultPrecheckItemDefinitions.map((def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          exists: true,
          passed: true,
          traceable: true,
          status: 'pass' as const,
          summary: `${def.title}已通过。`,
          teachingNote: def.teachingNote,
        }))

      const review = createTransportPrecheckReview(keyResults)
      const { valid, errors } = validateTransportPrecheckReview(review)
      expect(valid).toBe(true)
      expect(errors).toHaveLength(0)
    })

    it('fails validation for duplicate item ids', () => {
      const review = {
        id: 'test',
        items: [
          {
            id: 'vehicle_selection',
            title: '配车结果',
            stageName: '配车阶段',
            sourceModule: 'vehicle-combinations',
            status: 'passed',
            severity: 'info',
            passed: true,
            riskReasons: [],
            blockedReasons: [],
            summary: '配车结果已通过。',
            returnPath: '/student/vehicle-combinations',
            returnLabel: '返回配车',
            teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
          },
          {
            id: 'vehicle_selection', // duplicate
            title: '配车结果',
            stageName: '配车阶段',
            sourceModule: 'vehicle-combinations',
            status: 'passed',
            severity: 'info',
            passed: true,
            riskReasons: [],
            blockedReasons: [],
            summary: '配车结果已通过。',
            returnPath: '/student/vehicle-combinations',
            returnLabel: '返回配车',
            teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
          },
        ],
        passedItems: [],
        riskItems: [],
        blockedItems: [],
        status: 'ready',
        canStartTransportAnimation: true,
        requiresStudentConfirmation: false,
        blockedReasons: [],
        nextAction: '可以进入运输动画准备状态。',
        evaluatedAt: new Date().toISOString(),
        engineVersion: '1.0.0',
      }

      const { valid, errors } = validateTransportPrecheckReview(review)
      expect(valid).toBe(false)
      expect(errors).toContain('items must not contain duplicate ids')
    })

    it('fails validation for missing precheck items', () => {
      const review = {
        id: 'test',
        items: [
          {
            id: 'vehicle_selection',
            title: '配车结果',
            stageName: '配车阶段',
            sourceModule: 'vehicle-combinations',
            status: 'passed',
            severity: 'info',
            passed: true,
            riskReasons: [],
            blockedReasons: [],
            summary: '配车结果已通过。',
            returnPath: '/student/vehicle-combinations',
            returnLabel: '返回配车',
            teachingNote: '配车阶段确定适合运输大件货物的车辆类型和配置方案。',
          },
        ],
        passedItems: [],
        riskItems: [],
        blockedItems: [],
        status: 'ready',
        canStartTransportAnimation: true,
        requiresStudentConfirmation: false,
        blockedReasons: [],
        nextAction: '可以进入运输动画准备状态。',
        evaluatedAt: new Date().toISOString(),
        engineVersion: '1.0.0',
      }

      const { valid, errors } = validateTransportPrecheckReview(review)
      expect(valid).toBe(false)
      expect(errors).toContain('items must contain exactly 5 precheck items')
    })

    it('fails validation when risk item has no riskReasons', () => {
      const review = {
        id: 'test',
        items: defaultPrecheckItemDefinitions.map((def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'risk' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'warning' : 'info',
          passed: true,
          riskReasons: def.id === 'vehicle_selection' ? [] : [], // empty for risk item
          blockedReasons: [],
          summary: `${def.title}${def.id === 'vehicle_selection' ? '存在风险' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        })),
        passedItems: [],
        riskItems: [],
        blockedItems: [],
        status: 'ready_with_risk',
        canStartTransportAnimation: false,
        requiresStudentConfirmation: true,
        blockedReasons: [],
        nextAction: '存在风险项，请确认后继续。',
        evaluatedAt: new Date().toISOString(),
        engineVersion: '1.0.0',
      }

      const { valid, errors } = validateTransportPrecheckReview(review)
      expect(valid).toBe(false)
      expect(errors).toContain(
        'riskReasons must be non-empty when status is risk',
      )
    })

    it('fails validation when blocked item has no blockedReasons', () => {
      const review = {
        id: 'test',
        items: defaultPrecheckItemDefinitions.map((def) => ({
          id: def.id,
          title: def.title,
          stageName: def.stageName,
          sourceModule: def.sourceModule,
          status: def.id === 'vehicle_selection' ? 'blocked' : 'passed',
          severity: def.id === 'vehicle_selection' ? 'blocking' : 'info',
          passed: def.id !== 'vehicle_selection',
          riskReasons: [],
          blockedReasons: def.id === 'vehicle_selection' ? [] : [], // empty for blocked item
          summary: `${def.title}${def.id === 'vehicle_selection' ? '未通过' : '已通过'}。`,
          returnPath: def.returnPath,
          returnLabel: def.returnLabel,
          teachingNote: def.teachingNote,
        })),
        passedItems: [],
        riskItems: [],
        blockedItems: [],
        status: 'blocked',
        canStartTransportAnimation: false,
        requiresStudentConfirmation: false,
        blockedReasons: [],
        nextAction: '请先解决阻断项。',
        evaluatedAt: new Date().toISOString(),
        engineVersion: '1.0.0',
      }

      const { valid, errors } = validateTransportPrecheckReview(review)
      expect(valid).toBe(false)
      expect(errors).toContain(
        'blockedReasons must be non-empty when status is blocked or missing',
      )
    })
  })
})
