import type { WireRopeEndpoint } from '../../types/wire-rope-connection'

export const defaultVehicleAnchorPoints: WireRopeEndpoint[] = [
  {
    id: 'vehicle_front_left_anchor',
    pointId: 'vehicle_front_left_anchor',
    type: 'vehicle_anchor_point',
    label: '车辆前左固定点',
    position: { x: -2.0, y: 0.0, z: 4.0 },
  },
  {
    id: 'vehicle_front_right_anchor',
    pointId: 'vehicle_front_right_anchor',
    type: 'vehicle_anchor_point',
    label: '车辆前右固定点',
    position: { x: 2.0, y: 0.0, z: 4.0 },
  },
  {
    id: 'vehicle_rear_left_anchor',
    pointId: 'vehicle_rear_left_anchor',
    type: 'vehicle_anchor_point',
    label: '车辆后左固定点',
    position: { x: -2.0, y: 0.0, z: -4.0 },
  },
  {
    id: 'vehicle_rear_right_anchor',
    pointId: 'vehicle_rear_right_anchor',
    type: 'vehicle_anchor_point',
    label: '车辆后右固定点',
    position: { x: 2.0, y: 0.0, z: -4.0 },
  },
]
