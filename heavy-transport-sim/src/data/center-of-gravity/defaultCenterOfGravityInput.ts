import type { CenterOfGravityHintInput } from '../../types/center-of-gravity'
import { getUniqueTransportCase } from '../../domain/transportCase'

const transportCase = getUniqueTransportCase()
const cargo = transportCase.cargo

export const defaultCenterOfGravityInput: CenterOfGravityHintInput = {
  cargoId: cargo.id,
  cargoName: cargo.name,
  cargoMassT: cargo.weightT,
  cargoSizeM: {
    length: cargo.dimensions.lengthM,
    width: cargo.dimensions.widthM,
    height: cargo.dimensions.heightM,
  },
  cargoPosition: { x: 0, y: 0, z: 0 },
  vehicleDeck: {
    deckLengthM: 18,
    deckWidthM: 5.2,
    deckHeightM: 1.2,
  },
  vehicleCenter: { x: 0, y: 0, z: 0 },
  unit: 'm',
  source: 'cargo_placement_draft',
}
