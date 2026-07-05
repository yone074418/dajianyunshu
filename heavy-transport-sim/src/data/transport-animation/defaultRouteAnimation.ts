import type { CorrectRouteAnimationConfig } from '../../types/transport-animation'

/**
 * 教学简化正确路线动画配置。
 * 使用仓库唯一运输案例的推荐路线（route_a）。
 * 路线轨迹为教学简化折线，不替代真实地理坐标。
 */
export const defaultCorrectRouteAnimation: CorrectRouteAnimationConfig = {
  routeId: 'route_a',
  title: '正确路线运输动画',
  durationSeconds: 30,
  allowPause: true,
  allowSkip: true,
  resultPath: '/student/transport-result',
  teachingNote:
    '本动画为教学简化运输过程演示，不替代真实车辆动力学或道路交通仿真。',
  points: [
    {
      id: 'point_start',
      stageId: 'stage_preparation',
      position: { x: 0, y: 0, z: 0 },
      teachingMessage: '车辆在起点装载完成，准备出发。',
    },
    {
      id: 'point_road_1',
      stageId: 'stage_normal_road',
      position: { x: 10, y: 0, z: 0 },
      speedFactor: 1.0,
      teachingMessage: '车辆沿普通道路行驶。',
    },
    {
      id: 'point_road_2',
      stageId: 'stage_normal_road',
      position: { x: 20, y: 0, z: 5 },
      speedFactor: 1.0,
    },
    {
      id: 'point_curve_entry',
      stageId: 'stage_curve',
      position: { x: 25, y: 0, z: 10 },
      speedFactor: 0.6,
      teachingMessage: '进入弯道区域，减速通过。',
    },
    {
      id: 'point_curve_mid',
      stageId: 'stage_curve',
      position: { x: 28, y: 0, z: 15 },
      speedFactor: 0.5,
      teachingMessage: '弯道中段，注意转弯半径。',
    },
    {
      id: 'point_curve_exit',
      stageId: 'stage_curve',
      position: { x: 30, y: 0, z: 20 },
      speedFactor: 0.7,
      teachingMessage: '弯道通过完成。',
    },
    {
      id: 'point_slope_start',
      stageId: 'stage_slope',
      position: { x: 35, y: 0, z: 25 },
      speedFactor: 0.8,
      teachingMessage: '进入坡道路段。',
    },
    {
      id: 'point_slope_top',
      stageId: 'stage_slope',
      position: { x: 40, y: 2, z: 30 },
      speedFactor: 0.7,
      teachingMessage: '坡道顶部，牵引力满足要求。',
    },
    {
      id: 'point_slope_end',
      stageId: 'stage_slope',
      position: { x: 45, y: 1, z: 35 },
      speedFactor: 0.8,
      teachingMessage: '坡道路段通过完成。',
    },
    {
      id: 'point_bridge_start',
      stageId: 'stage_bridge',
      position: { x: 50, y: 0.5, z: 40 },
      speedFactor: 0.5,
      teachingMessage: '进入桥梁路段，减速慢行。',
    },
    {
      id: 'point_bridge_mid',
      stageId: 'stage_bridge',
      position: { x: 55, y: 0.5, z: 45 },
      speedFactor: 0.4,
      teachingMessage: '桥梁通行中，载荷在安全范围内。',
    },
    {
      id: 'point_bridge_end',
      stageId: 'stage_bridge',
      position: { x: 60, y: 0.3, z: 50 },
      speedFactor: 0.6,
      teachingMessage: '桥梁路段通过完成。',
    },
    {
      id: 'point_approach',
      stageId: 'stage_destination',
      position: { x: 70, y: 0, z: 55 },
      speedFactor: 0.8,
      teachingMessage: '接近终点。',
    },
    {
      id: 'point_end',
      stageId: 'stage_destination',
      position: { x: 80, y: 0, z: 60 },
      teachingMessage: '到达终点，运输完成。',
    },
  ],
  stages: [
    {
      id: 'stage_preparation',
      title: '起点准备',
      description: '车辆装载完成，检查绑扎和液压系统，准备出发。',
      startProgress: 0,
      endProgress: 0.05,
      teachingMessage: '出发前确认所有复验项通过，车辆状态正常。',
    },
    {
      id: 'stage_normal_road',
      title: '普通道路运输',
      description: '车辆沿普通道路行驶，速度稳定。',
      startProgress: 0.05,
      endProgress: 0.25,
      teachingMessage: '普通道路段行驶平稳，注意车速和周围环境。',
    },
    {
      id: 'stage_curve',
      title: '弯道通行',
      description: '车辆通过弯道，需要减速和注意转弯半径。',
      startProgress: 0.25,
      endProgress: 0.45,
      teachingMessage: '弯道通行需要足够的转弯半径，车辆配置已满足要求。',
    },
    {
      id: 'stage_slope',
      title: '坡道通行',
      description: '车辆通过坡道，需要足够的牵引力。',
      startProgress: 0.45,
      endProgress: 0.65,
      teachingMessage: '坡道通行考验牵引力，配车阶段已确认牵引力满足。',
    },
    {
      id: 'stage_bridge',
      title: '桥梁通行',
      description: '车辆通过桥梁，需要确认桥梁承载能力。',
      startProgress: 0.65,
      endProgress: 0.85,
      teachingMessage: '桥梁通行需要载荷在安全范围内，路线勘测已确认。',
    },
    {
      id: 'stage_destination',
      title: '终点到达',
      description: '车辆接近并到达运输目的地。',
      startProgress: 0.85,
      endProgress: 1.0,
      teachingMessage: '安全到达目的地，正确路线运输完成。',
    },
  ],
}
