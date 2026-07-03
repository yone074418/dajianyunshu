import type { CargoPlacementInput } from '../../types/cargo-placement'
import { getUniqueTransportCase } from '../../domain/transportCase'

const transportCase = getUniqueTransportCase()
const cargo = transportCase.cargo

export const defaultCargoPlacementInput: CargoPlacementInput = {
  cargoId: cargo.id,
  cargoName: cargo.name,
  cargoSizeM: {
    length: cargo.dimensions.lengthM,
    width: cargo.dimensions.widthM,
    height: cargo.dimensions.heightM,
  },
  vehicleDeck: {
    deckLengthM: 18,
    deckWidthM: 5.2,
    deckHeightM: 1.2,
  },
  initialPosition: { x: 0, y: 0, z: 0 },
  allowedArea: {
    minX: -10,
    maxX: 10,
    minZ: -4,
    maxZ: 4,
  },
  vehicleCollisionBoxes: [
    {
      id: 'rear-left-side-guard',
      label: 'Rear side guard collision zone',
      minX: -10,
      maxX: 10,
      minZ: -2.8,
      maxZ: -2.3,
    },
    {
      id: 'front-tractor-neck',
      label: 'Tractor neck forbidden zone',
      minX: 6.2,
      maxX: 10,
      minZ: -2.1,
      maxZ: 2.1,
    },
  ],
  source: 'unique_transport_case',
}
