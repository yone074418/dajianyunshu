import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

let passed = 0
let failed = 0
let warnings = 0

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`)
    passed++
  } else {
    console.log(`  ❌ ${label}${detail ? ` — ${detail}` : ''}`)
    failed++
  }
}

function warn(label, detail = '') {
  console.log(`  ⚠️  ${label}${detail ? ` — ${detail}` : ''}`)
  warnings++
}

function fileExists(rel) {
  return existsSync(join(root, rel))
}

function fileContains(rel, text) {
  if (!fileExists(rel)) return false
  return readFileSync(join(root, rel), 'utf-8').includes(text)
}

console.log('=== 第13周 绑扎加固模块静态验收 ===\n')

// 1. Day85 verification records
console.log('1. Day85 验证记录')
check('Day85 验证记录存在', fileExists('docs/day85-lashing-toolbar-tools-verification.md'))

// 2. Day86 verification records
console.log('2. Day86 验证记录')
check('Day86 验证记录存在', fileExists('docs/day86-lashing-preparation-sequence-verification.md'))

// 3. Day87 verification records
console.log('3. Day87 验证记录')
check('Day87 验证记录存在', fileExists('docs/day87-lashing-point-selection-highlight-verification.md'))

// 4. Day88 verification records
console.log('4. Day88 验证记录')
check('Day88 验证记录存在', fileExists('docs/day88-wire-rope-connection-angle-verification.md'))

// 5. Day89 verification records
console.log('5. Day89 验证记录')
check('Day89 验证记录存在', fileExists('docs/day89-angle-inverted-v-symmetry-rules-verification.md'))

// 6. Day90 verification records
console.log('6. Day90 验证记录')
check('Day90 验证记录存在', fileExists('docs/day90-chain-hoist-anti-wear-finish-verification.md'))

// 7. Lashing tool catalog
console.log('7. 绑扎工具目录')
check('工具目录文件存在', fileExists('src/data/lashing-tools/defaultLashingToolCatalog.ts'))
check('包含 rubber_pad', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'rubber_pad'))
check('包含 ladder', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'ladder'))
check('包含 safety_belt', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'safety_belt'))
check('包含 steel_wire_rope', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'steel_wire_rope'))
check('包含 chain_hoist', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'chain_hoist'))
check('包含 anti_wear_liner', fileContains('src/data/lashing-tools/defaultLashingToolCatalog.ts', 'anti_wear_liner'))

// 8. Tool selection rules
console.log('8. 工具选择逻辑')
check('工具规则文件存在', fileExists('src/rules/lashing-tools/lashingToolRules.ts'))
check('工具类型定义存在', fileExists('src/types/lashing-tools.ts'))

// 9. Preparation sequence rules
console.log('9. 准备顺序规则')
check('顺序规则文件存在', fileExists('src/rules/lashing-sequence/lashingPreparationRules.ts'))
check('顺序类型定义存在', fileExists('src/types/lashing-sequence.ts'))
check('包含跳步阻止逻辑', fileContains('src/rules/lashing-sequence/lashingPreparationRules.ts', 'prerequisiteStepIds'))

// 10. Lashing point selection
console.log('10. 绑扎点选择')
check('绑扎点目录存在', fileExists('src/data/lashing-points/defaultLashingPointCatalog.ts'))
check('绑扎点规则存在', fileExists('src/rules/lashing-points/lashingPointRules.ts'))
check('包含 front_left', fileContains('src/data/lashing-points/defaultLashingPointCatalog.ts', 'front_left'))
check('包含 front_right', fileContains('src/data/lashing-points/defaultLashingPointCatalog.ts', 'front_right'))
check('包含 rear_left', fileContains('src/data/lashing-points/defaultLashingPointCatalog.ts', 'rear_left'))
check('包含 rear_right', fileContains('src/data/lashing-points/defaultLashingPointCatalog.ts', 'rear_right'))
check('包含重复选择阻止', fileContains('src/rules/lashing-points/lashingPointRules.ts', '已经选择过'))

// 11. Wire rope connection
console.log('11. 钢丝绳连接')
check('连接规则存在', fileExists('src/rules/wire-rope-connection/wireRopeConnectionRules.ts'))
check('连接类型定义存在', fileExists('src/types/wire-rope-connection.ts'))
check('包含夹角计算', fileContains('src/rules/wire-rope-connection/wireRopeConnectionRules.ts', 'calculateWireRopeAngleDeg'))
check('夹角不是固定值', fileContains('src/rules/wire-rope-connection/wireRopeConnectionRules.ts', 'atan2'))

// 12. Lashing rules (angle, inverted-V, symmetry)
console.log('12. 夹角、倒八字、对称性规则')
check('规则文件存在', fileExists('src/rules/lashing-rules/lashingArrangementRules.ts'))
check('规则类型定义存在', fileExists('src/types/lashing-rules.ts'))
check('包含夹角限制检查', fileContains('src/rules/lashing-rules/lashingArrangementRules.ts', 'checkAngleLimit'))
check('包含倒八字检查', fileContains('src/rules/lashing-rules/lashingArrangementRules.ts', 'checkInvertedVArrangement'))
check('包含对称性检查', fileContains('src/rules/lashing-rules/lashingArrangementRules.ts', 'checkSymmetry'))
check('包含 60° 边界', fileContains('src/rules/lashing-rules/lashingArrangementRules.ts', 'maxAngleDeg'))

// 13. Lashing finish
console.log('13. 收尾操作')
check('收尾规则存在', fileExists('src/rules/lashing-finish/lashingFinishRules.ts'))
check('收尾类型定义存在', fileExists('src/types/lashing-finish.ts'))
check('包含前置条件检查', fileContains('src/rules/lashing-finish/lashingFinishRules.ts', 'evaluateLashingFinishPrerequisites'))
check('包含紧固葫芦步骤', fileContains('src/rules/lashing-finish/lashingFinishRules.ts', 'tighten_chain_hoist'))
check('包含防磨衬垫步骤', fileContains('src/rules/lashing-finish/lashingFinishRules.ts', 'place_anti_wear_liner'))

// 14. Routes
console.log('14. 路由配置')
check('绑扎工具路由', fileContains('src/app/router.tsx', 'lashing-tools'))
check('准备顺序路由', fileContains('src/app/router.tsx', 'lashing-sequence'))
check('绑扎点选择路由', fileContains('src/app/router.tsx', 'lashing-points'))
check('钢丝绳连接路由', fileContains('src/app/router.tsx', 'wire-rope-connection'))
check('规则检查路由', fileContains('src/app/router.tsx', 'lashing-rules'))
check('收尾操作路由', fileContains('src/app/router.tsx', 'lashing-finish'))

// 15. Test files
console.log('15. 测试文件')
check('工具规则测试', fileExists('src/rules/lashing-tools/lashingToolRules.test.ts'))
check('顺序规则测试', fileExists('src/rules/lashing-sequence/lashingPreparationRules.test.ts'))
check('绑扎点规则测试', fileExists('src/rules/lashing-points/lashingPointRules.test.ts'))
check('连接规则测试', fileExists('src/rules/wire-rope-connection/wireRopeConnectionRules.test.ts'))
check('布置规则测试', fileExists('src/rules/lashing-rules/lashingArrangementRules.test.ts'))
check('收尾规则测试', fileExists('src/rules/lashing-finish/lashingFinishRules.test.ts'))

// 16. E2E tests
console.log('16. E2E 测试')
check('工具栏 E2E', fileExists('tests/e2e/lashing-toolbar-tools.spec.ts'))
check('准备顺序 E2E', fileExists('tests/e2e/lashing-preparation-sequence.spec.ts'))
check('绑扎点 E2E', fileExists('tests/e2e/lashing-point-selection-highlight.spec.ts'))
check('连接 E2E', fileExists('tests/e2e/wire-rope-connection-angle.spec.ts'))
check('规则 E2E', fileExists('tests/e2e/lashing-angle-inverted-v-symmetry-rules.spec.ts'))
check('收尾 E2E', fileExists('tests/e2e/chain-hoist-anti-wear-finish.spec.ts'))

// 17. No secrets
console.log('17. 安全检查')
check('无 .env.local 被跟踪', !fileExists('.env.local'))

// 18. Schema files
console.log('18. Schema 校验')
check('工具 schema', fileExists('src/schemas/lashing-tools.ts'))
check('顺序 schema', fileExists('src/schemas/lashing-sequence.ts'))
check('绑扎点 schema', fileExists('src/schemas/lashing-points.ts'))
check('连接 schema', fileExists('src/schemas/wire-rope-connection.ts'))
check('规则 schema', fileExists('src/schemas/lashing-rules.ts'))
check('收尾 schema', fileExists('src/schemas/lashing-finish.ts'))

console.log(`\n=== 验收结果 ===`)
console.log(`通过: ${passed}`)
console.log(`失败: ${failed}`)
console.log(`警告: ${warnings}`)

if (failed > 0) {
  console.log(`\n❌ 存在 ${failed} 项未通过`)
  process.exit(1)
} else {
  console.log(`\n✅ 所有静态检查通过`)
}
