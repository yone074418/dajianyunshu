import type { LashingPoint } from '../../types/lashing-points'

export const defaultLashingPointCatalog: LashingPoint[] = [
  {
    id: 'front_left',
    name: '前左绑扎点',
    role: ['front', 'left'],
    position: { x: -1.5, y: 0.3, z: 3.0 },
    selectable: true,
    selected: false,
    highlighted: false,
    description:
      '位于货物前方左侧的绑扎点。用于连接钢丝绳，约束货物向前和向左的位移。',
    teachingNote:
      '前左绑扎点是四个教学绑扎点之一。实际绑扎时需根据货物重心和车辆结构选择合适的固定位置。Day87 只做点位选择，不做钢丝绳连接。',
  },
  {
    id: 'front_right',
    name: '前右绑扎点',
    role: ['front', 'right'],
    position: { x: 1.5, y: 0.3, z: 3.0 },
    selectable: true,
    selected: false,
    highlighted: false,
    description:
      '位于货物前方右侧的绑扎点。用于连接钢丝绳，约束货物向前和向右的位移。',
    teachingNote:
      '前右绑扎点是四个教学绑扎点之一。实际绑扎时需根据货物重心和车辆结构选择合适的固定位置。Day87 只做点位选择，不做钢丝绳连接。',
  },
  {
    id: 'rear_left',
    name: '后左绑扎点',
    role: ['rear', 'left'],
    position: { x: -1.5, y: 0.3, z: -3.0 },
    selectable: true,
    selected: false,
    highlighted: false,
    description:
      '位于货物后方左侧的绑扎点。用于连接钢丝绳，约束货物向后和向左的位移。',
    teachingNote:
      '后左绑扎点是四个教学绑扎点之一。实际绑扎时需根据货物重心和车辆结构选择合适的固定位置。Day87 只做点位选择，不做钢丝绳连接。',
  },
  {
    id: 'rear_right',
    name: '后右绑扎点',
    role: ['rear', 'right'],
    position: { x: 1.5, y: 0.3, z: -3.0 },
    selectable: true,
    selected: false,
    highlighted: false,
    description:
      '位于货物后方右侧的绑扎点。用于连接钢丝绳，约束货物向后和向右的位移。',
    teachingNote:
      '后右绑扎点是四个教学绑扎点之一。实际绑扎时需根据货物重心和车辆结构选择合适的固定位置。Day87 只做点位选择，不做钢丝绳连接。',
  },
]
