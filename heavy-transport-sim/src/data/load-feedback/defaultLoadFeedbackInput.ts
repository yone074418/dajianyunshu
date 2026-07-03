import type { LoadFeedbackInput } from '../../types/load-feedback'
import { getUniqueTransportCase } from '../../domain/transportCase'

const transportCase = getUniqueTransportCase()
const cargo = transportCase.cargo

export const defaultLoadFeedbackInput: LoadFeedbackInput = {
  cargoId: cargo.id,
  cargoName: cargo.name,
  cargoMassT: cargo.weightT,
  cargoPosition: { x: 0, y: 0, z: 0 },
  cargoSizeM: {
    length: cargo.dimensions.lengthM,
    width: cargo.dimensions.widthM,
    height: cargo.dimensions.heightM,
  },
  vehicleCenter: { x: 0, y: 0, z: 0 },
  vehicleDeck: {
    deckLengthM: 18,
    deckWidthM: 5.2,
    deckHeightM: 1.2,
  },
  centerOffset: {
    offsetXM: 0,
    offsetZM: 0,
    absoluteOffsetM: 0,
  },
  hydraulicRegions: [
    {
      id: 'front',
      name: '前部液压区',
      positionFactor: 'front',
      baseShare: 0.333,
    },
    {
      id: 'middle',
      name: '中部液压区',
      positionFactor: 'middle',
      baseShare: 0.334,
    },
    {
      id: 'rear',
      name: '后部液压区',
      positionFactor: 'rear',
      baseShare: 0.333,
    },
  ],
  feedbackMode: 'teaching_hydraulic_gauge',
  source: 'cargo_placement_draft',
}
