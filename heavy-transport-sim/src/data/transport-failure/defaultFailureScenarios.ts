import type { TransportFailureScenario } from '../../types/transport-failure'

export const defaultFailureScenarios: TransportFailureScenario[] = [
  {
    id: 'failure_height_clearance',
    reasonCode: 'height_clearance_failed',
    obstacleType: 'height_limit',
    routeId: 'route_b',
    routeTitle: '错误路线B（限高不足）',
    obstacleId: 'obstacle_height_limit_1',
    obstacleTitle: '限高架',
    failureTitle: '限高不足，车辆无法通过',
    failureDescription:
      '车辆总高度超过道路限高架允许高度，无法安全通过。需要降低车辆高度或更换路线。',
    position: { x: 25, y: 0, z: 15 },
    triggerProgress: 0.3,
    ruleSummary: {
      actualValue: 4.8,
      limitValue: 4.2,
      unit: '米',
      formulaSummary: '车辆总高 4.8m > 限高 4.2m，超出 0.6m',
    },
    animationCue: 'stop_before_obstacle',
    returnPath: '/student/vehicle-combinations',
    returnLabel: '返回配车调整高度',
    teachingNote:
      '限高检查是路线勘测的重要环节。车辆总高必须小于道路限高才能安全通过。',
  },
  {
    id: 'failure_circular_curve',
    reasonCode: 'circular_curve_failed',
    obstacleType: 'circular_curve',
    routeId: 'route_c',
    routeTitle: '错误路线C（弯道不足）',
    obstacleId: 'obstacle_circular_curve_1',
    obstacleTitle: '圆弧弯道',
    failureTitle: '圆弧弯道转弯半径不足',
    failureDescription:
      '弯道转弯半径小于车辆所需最小转弯半径，车辆无法安全通过弯道。需要调整车组配置或选择其他路线。',
    position: { x: 40, y: 0, z: 30 },
    triggerProgress: 0.45,
    ruleSummary: {
      actualValue: 12,
      requiredValue: 18,
      unit: '米',
      formulaSummary: '弯道半径 12m < 所需最小半径 18m，不足 6m',
    },
    animationCue: 'stop_inside_curve',
    returnPath: '/student/route-survey',
    returnLabel: '返回路线勘测',
    teachingNote:
      '圆弧弯道通过性取决于车辆转弯半径与弯道半径的匹配。半挂车需要更大的转弯空间。',
  },
  {
    id: 'failure_right_angle_curve',
    reasonCode: 'right_angle_curve_failed',
    obstacleType: 'right_angle_curve',
    routeId: 'route_c',
    routeTitle: '错误路线C（直交弯道不足）',
    obstacleId: 'obstacle_right_angle_1',
    obstacleTitle: '直交弯道',
    failureTitle: '直交弯道出口宽度不足',
    failureDescription:
      '直交弯道出口宽度小于车辆转弯所需宽度，车辆无法完成直角转弯。需要调整车辆配置或选择其他路线。',
    position: { x: 55, y: 0, z: 45 },
    triggerProgress: 0.55,
    ruleSummary: {
      actualValue: 6.5,
      requiredValue: 8.2,
      unit: '米',
      formulaSummary: '出口宽度 6.5m < 所需宽度 8.2m，不足 1.7m',
    },
    animationCue: 'stop_at_curve_exit',
    returnPath: '/student/route-survey',
    returnLabel: '返回路线勘测',
    teachingNote:
      '直交弯道需要考虑车辆转弯扫掠空间，出口宽度不足会导致车辆无法完成转向。',
  },
  {
    id: 'failure_slope_traction',
    reasonCode: 'slope_traction_failed',
    obstacleType: 'slope',
    routeId: 'route_b',
    routeTitle: '错误路线B（坡道牵引力不足）',
    obstacleId: 'obstacle_slope_1',
    obstacleTitle: '陡坡',
    failureTitle: '坡道牵引力不足',
    failureDescription:
      '车辆有效牵引力小于坡道行驶阻力，车辆无法安全爬坡。需要增加牵引车或调整车组重量。',
    position: { x: 60, y: 3, z: 50 },
    triggerProgress: 0.65,
    ruleSummary: {
      actualValue: 85,
      requiredValue: 120,
      unit: 'kN',
      formulaSummary: '有效牵引力 85kN < 总阻力 120kN，不足 35kN',
    },
    animationCue: 'stall_on_slope',
    returnPath: '/student/vehicle-combinations',
    returnLabel: '返回配车增加牵引力',
    teachingNote:
      '坡道通行需要足够的牵引力。牵引力不足时车辆可能在坡道中停滞或后溜。',
  },
  {
    id: 'failure_bridge_capacity',
    reasonCode: 'bridge_capacity_failed',
    obstacleType: 'bridge',
    routeId: 'route_b',
    routeTitle: '错误路线B（桥梁承载不足）',
    obstacleId: 'obstacle_bridge_1',
    obstacleTitle: '桥梁',
    failureTitle: '桥梁承载能力不满足',
    failureDescription:
      '车辆总重超过桥梁教学限载标准，无法安全通过桥梁。需要减轻载荷或选择其他路线。',
    position: { x: 75, y: 0.5, z: 58 },
    triggerProgress: 0.8,
    ruleSummary: {
      actualValue: 85,
      limitValue: 60,
      unit: '吨',
      formulaSummary: '车辆总重 85t > 桥梁限载 60t，超出 25t',
    },
    animationCue: 'stop_before_bridge',
    returnPath: '/student/route-survey',
    returnLabel: '返回路线选择',
    teachingNote:
      '桥梁承载检查是路线勘测的关键环节。超载可能导致桥梁结构损坏或安全事故。',
  },
]

export function mapFailureReasonToScenario(
  reasonCode: string,
): TransportFailureScenario {
  const scenario = defaultFailureScenarios.find(
    (s) => s.reasonCode === reasonCode,
  )
  if (scenario) return scenario

  // Unknown failure reason - return generic scenario
  return {
    id: 'failure_unknown',
    reasonCode: 'unknown_failure',
    obstacleType: 'unknown',
    routeId: 'route_unknown',
    routeTitle: '未知路线',
    obstacleTitle: '未知障碍',
    failureTitle: '未知失败原因',
    failureDescription: '无法识别的失败原因。请联系教师或检查实验数据。',
    position: { x: 50, y: 0, z: 50 },
    triggerProgress: 0.5,
    ruleSummary: {},
    animationCue: 'show_generic_failure',
    returnPath: '/student/transport-precheck',
    returnLabel: '返回运输前复验',
    teachingNote: '遇到未知失败原因时，请检查各阶段数据是否完整正确。',
  }
}
