import type { PlacementToleranceInput } from '../../types/placement-tolerance'
import { getUniqueTransportCase } from '../../domain/transportCase'

const transportCase = getUniqueTransportCase()
const cargo = transportCase.cargo

export const defaultPlacementToleranceInput: PlacementToleranceInput = {
  cargoPlacementDraftId: `${cargo.id}-placement-draft`,
  cargoId: cargo.id,
  cargoName: cargo.name,
  cargoPosition: { x: 0, y: 0, z: 0 },
  centerOffset: {
    offsetXM: 0,
    offsetZM: 0,
    absoluteOffsetM: 0,
  },
  loadFeedback: {
    imbalancePercentage: 0,
    maxRegionLoadT: cargo.weightT / 3,
    minRegionLoadT: cargo.weightT / 3,
  },
  tolerance: {
    maxOffsetXM: 0.3,
    maxOffsetZM: 0.5,
    maxAbsoluteOffsetM: 0.6,
    maxLoadImbalancePercentage: 20,
    boundaryPolicy: 'inclusive',
  },
  source: 'teaching_config',
}

export const defaultToleranceConfig = defaultPlacementToleranceInput.tolerance
