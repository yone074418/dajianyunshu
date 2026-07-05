import type { LashingTool } from '../../types/lashing-tools'

export const defaultLashingToolCatalog: LashingTool[] = [
  {
    id: 'rubber_pad',
    name: '橡胶垫',
    category: 'support',
    shortDescription:
      '放置在货物与车板或支撑点之间，起到防滑、缓冲和保护接触面的作用。',
    purpose:
      '防止货物在运输过程中因振动或惯性发生滑动，同时缓冲货物与车板之间的冲击力，保护接触面不被压伤或刮伤。',
    usageScenario:
      '货物装车完成后，在货物底部与车板接触区域放置橡胶垫，确保货物稳定。',
    safetyNotice:
      '橡胶垫必须覆盖货物与车板的全部接触区域，不能有遗漏。垫子不能有破损或严重老化。',
    commonMistakes: [
      '只在部分接触区域放置橡胶垫，导致受力不均',
      '使用破损或老化的橡胶垫，防滑效果下降',
      '在货物已绑扎后再补放橡胶垫，操作困难且不安全',
    ],
    relatedFutureDay: 'day86',
    selectable: true,
    teachingNote:
      '本系统中橡胶垫用于教学演示，帮助学生理解防滑缓冲原理。Day86 将检查橡胶垫的前置放置顺序。',
  },
  {
    id: 'ladder',
    name: '梯子',
    category: 'access',
    shortDescription: '用于模拟进入高处或货物侧面进行绑扎准备的辅助工具。',
    purpose:
      '为操作人员提供安全的登高通道，使其能够到达货物侧面或顶部进行绑扎点定位和钢丝绳连接。',
    usageScenario:
      '需要在货物侧面或顶部进行绑扎操作时，先架设梯子作为登高通道。',
    safetyNotice:
      '梯子必须放置在平稳地面上，使用前检查梯子结构完好。高处作业时必须配合安全带使用。',
    commonMistakes: [
      '梯子未放稳就开始攀爬',
      '未检查梯子结构完好就使用',
      '高处作业时不配合安全带',
    ],
    relatedFutureDay: 'day86',
    selectable: true,
    teachingNote:
      '本系统中梯子用于教学演示，帮助学生理解登高作业准备流程。Day86 将检查梯子使用顺序。',
  },
  {
    id: 'safety_belt',
    name: '安全带',
    category: 'safety',
    shortDescription: '用于模拟高处作业前的安全防护准备。',
    purpose:
      '在高处作业时为操作人员提供坠落保护，是绑扎作业中不可或缺的安全防护装备。',
    usageScenario:
      '操作人员需要攀爬到货物侧面或顶部进行绑扎前，必须先正确穿戴安全带。',
    safetyNotice:
      '安全带穿戴前必须检查各部件完好，挂钩必须挂在牢固的挂点上。未完成安全防护时不能继续高处操作。',
    commonMistakes: [
      '未检查安全带部件就穿戴',
      '挂钩未挂牢就开始作业',
      '未完成安全防护就开始高处操作',
    ],
    relatedFutureDay: 'day86',
    selectable: true,
    teachingNote:
      '本系统中安全带用于教学演示，帮助学生理解安全防护准备流程。Day86 将检查安全带穿戴顺序。',
  },
  {
    id: 'steel_wire_rope',
    name: '钢丝绳',
    category: 'connection',
    shortDescription:
      '用于连接货物绑扎点与车辆固定点，是绑扎加固的核心连接工具。',
    purpose:
      '将货物通过绑扎点与车辆固定点连接起来，形成约束力，防止货物在运输过程中发生位移或倾覆。',
    usageScenario:
      '完成橡胶垫放置和安全准备后，使用钢丝绳连接货物绑扎点与车辆固定点。',
    safetyNotice:
      '钢丝绳不能有断丝、锈蚀或变形。连接时必须确保两端都已牢固固定。钢丝绳与货物棱角接触处必须加防磨衬垫。',
    commonMistakes: [
      '使用有断丝或锈蚀的钢丝绳',
      '只连接一端就开始收紧',
      '钢丝绳直接接触货物棱角未加防磨衬垫',
      '连接角度过大（超过60度）导致绑扎力不足',
    ],
    relatedFutureDay: 'day88',
    selectable: true,
    teachingNote:
      '本系统中钢丝绳用于教学演示，帮助学生理解绑扎连接原理。Day88 将实现两端连接和夹角显示。',
  },
  {
    id: 'chain_hoist',
    name: '紧固葫芦',
    category: 'tensioning',
    shortDescription: '用于模拟钢丝绳连接后的收紧操作，使绑扎绳产生预紧力。',
    purpose:
      '通过收紧钢丝绳，使绑扎系统产生足够的预紧力，将货物牢固地固定在车辆上。',
    usageScenario:
      '钢丝绳两端连接完成后，使用紧固葫芦对钢丝绳进行收紧，使绑扎系统达到设计预紧力。',
    safetyNotice:
      '收紧前必须确认钢丝绳两端都已正确连接。收紧时不能用力过猛，防止钢丝绳断裂。收紧完成后必须锁定紧固葫芦。',
    commonMistakes: [
      '钢丝绳未连接就开始收紧',
      '收紧时用力过猛导致钢丝绳断裂',
      '收紧完成后未锁定紧固葫芦',
      '未检查前置步骤完成就开始收紧',
    ],
    relatedFutureDay: 'day90',
    selectable: true,
    teachingNote:
      '本系统中紧固葫芦用于教学演示，帮助学生理解预紧力原理。Day90 将检查只有前置步骤完成后才能进行收紧。',
  },
  {
    id: 'anti_wear_liner',
    name: '防磨衬垫',
    category: 'protection',
    shortDescription: '用于模拟钢丝绳与货物棱角、接触面之间的防磨保护。',
    purpose:
      '在钢丝绳与货物棱角或尖锐接触面之间放置衬垫，防止钢丝绳因摩擦而磨损或断裂。',
    usageScenario:
      '钢丝绳连接过程中，在钢丝绳与货物棱角、尖锐边缘接触处放置防磨衬垫。',
    safetyNotice:
      '防磨衬垫必须覆盖所有钢丝绳与货物棱角的接触点。衬垫不能有破损或滑脱风险。',
    commonMistakes: [
      '遗漏部分接触点未放置防磨衬垫',
      '衬垫放置不牢固，运输中滑脱',
      '在钢丝绳收紧后才补放防磨衬垫',
    ],
    relatedFutureDay: 'day90',
    selectable: true,
    teachingNote:
      '本系统中防磨衬垫用于教学演示，帮助学生理解防磨保护原理。Day90 将作为收尾操作之一。',
  },
]
