import type { LashingPreparationStep } from '../../types/lashing-sequence'

export const defaultLashingPreparationSteps: LashingPreparationStep[] = [
  {
    id: 'place_rubber_pad',
    toolId: 'rubber_pad',
    title: '放置橡胶垫',
    description:
      '在货物与车板接触区域放置橡胶垫，起到防滑、缓冲和保护接触面的作用。橡胶垫必须覆盖全部接触区域。',
    order: 1,
    status: 'available',
    prerequisiteStepIds: [],
    completionMessage: '橡胶垫已放置完成，可以进行下一步：使用梯子。',
    blockedMessage: '',
    teachingNote:
      '橡胶垫是绑扎准备的第一步。未放置橡胶垫时，不能进行后续的梯子架设和安全带佩戴操作。',
  },
  {
    id: 'setup_ladder',
    toolId: 'ladder',
    title: '使用梯子',
    description:
      '在货物侧面或需要登高的位置架设梯子，为操作人员提供安全的登高通道。梯子必须放置在平稳地面上。',
    order: 2,
    status: 'locked',
    prerequisiteStepIds: ['place_rubber_pad'],
    completionMessage: '梯子已架设完成，可以进行下一步：佩戴安全带。',
    blockedMessage: '请先放置橡胶垫，再使用梯子。',
    teachingNote:
      '梯子是绑扎准备的第二步。必须先完成橡胶垫放置，确保货物稳定后，才能架设梯子进行登高准备。',
  },
  {
    id: 'wear_safety_belt',
    toolId: 'safety_belt',
    title: '佩戴安全带',
    description:
      '在攀爬梯子进行高处作业前，操作人员必须正确穿戴安全带，挂钩挂在牢固的挂点上。',
    order: 3,
    status: 'locked',
    prerequisiteStepIds: ['place_rubber_pad', 'setup_ladder'],
    completionMessage:
      '安全带已佩戴完成。绑扎准备工作全部完成，可以进入绑扎点选择阶段。',
    blockedMessage: '请先使用梯子，再佩戴安全带。',
    teachingNote:
      '安全带是绑扎准备的最后一步。必须先完成橡胶垫放置和梯子架设，才能进行安全带佩戴。',
  },
]
