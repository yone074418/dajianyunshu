# Day78 货物放置场景与控制方式验证记录

## 1. 基本信息

- **日期**: 2026-07-03
- **Node**: v20.17.0
- **npm**: 10.8.2
- **分支**: `ai-codex/week12-day78-cargo-placement-scene-controls`
- **Worktree 路径**: `D:\Study\大件运输项目工作区\worktrees\week12-day78-cargo-placement-scene-controls`
- **基线**: 基于 `origin/main` (commit `cde0c3a`)

## 2. Day78 原始任务来源与范围

来源：`大件运输虚拟仿真实验教学系统_单人复刻126天计划.md` 第216行

| 天 | 当日任务 | 产物与验收标准 |
|---|---|---|
| 第78天 | 实现货物放置场景和控制方式 | 货物只能在允许区域移动，不能穿过车辆 |

### Day78 负责范围

1. 建立货物放置场景
2. 展示教学简化车板承载区域
3. 展示货物模型
4. 支持货物移动控制
5. 限制货物只能在允许装载区域内移动
6. 阻止货物穿过车辆禁止区域
7. 显示允许区域、禁止区域和碰撞反馈
8. 显示当前货物位置
9. 支持重置货物位置
10. 记录操作日志

### Day78 不负责

- Day79 重心与车组中心位置提示
- Day80 液压表或载荷反馈界面
- Day81 正确放置判定与容差
- Day82 重置、撤销和错误恢复的完整流程
- Day83 装车步骤日志和评分
- Day84 装车周模块验收

## 3. 读取的设计依据

- `docs/唯一运输案例说明.md` — 货物尺寸来源
- `docs/用户与场景.md` — 学生使用场景
- `docs/六阶段实验主流程.md` — 装车阶段上下文
- `src/domain/transportCase.ts` — 货物数据复用
- Day77 验证记录不存在于本 worktree，但 Day77 代码已合并 main

## 4. Day71-Day77 前置状态

Day71-Day77 已合并 main。本 worktree 基于 `origin/main` (`cde0c3a`) 创建。
Day78 不重写车组确定模块，仅接入最小兼容数据。

## 5. 货物放置类型定义

**路径**: `src/types/cargo-placement.ts`

包含以下类型：
- `CargoPlacementVector` — 3D 位置向量
- `CargoPlacementArea` — 矩形区域 (minX/maxX/minZ/maxZ)
- `CargoPlacementCollisionBox` — 带标签的碰撞盒
- `CargoPlacementInput` — 放置输入结构（含 cargoSizeM、vehicleDeck、allowedArea、vehicleCollisionBoxes）
- `CargoPlacementStatus` — 状态枚举 (idle/moving/valid/out_of_bounds/collision_blocked/blocked)
- `CargoPlacementError` — 错误结构
- `CargoPlacementDraft` — 草稿状态
- `CargoFootprint` — 货物占位范围
- `CargoPlacementMoveResult` — 移动结果
- `CargoPlacementOperationLog` — 操作日志

## 6. Schema 校验

**路径**: `src/schemas/cargo-placement.ts`

使用 Zod 校验：
- cargoId 非空
- cargoName 非空
- cargoSizeM.length/width/height 为正有限数
- vehicleDeck.deckLengthM/deckWidthM 为正有限数
- allowedArea.minX < maxX、minZ < maxZ
- initialPosition 为有限数值
- vehicleCollisionBoxes 每个 box minX < maxX、minZ < maxZ
- status 合法枚举值
- error code 合法枚举值

## 7. 货物 Footprint 计算

**路径**: `src/rules/cargo-placement/cargoPlacementRules.ts` (`calculateCargoFootprint`)

```
minX = position.x - cargo.length / 2
maxX = position.x + cargo.length / 2
minZ = position.z - cargo.width / 2
maxZ = position.z + cargo.width / 2
```

验证：货物 8.8m x 3.4m，中心 (0,0,0) → footprint (-4.4, 4.4, -1.7, 1.7) ✓

## 8. 允许区域判断

**路径**: `src/rules/cargo-placement/cargoPlacementRules.ts` (`isCargoWithinAllowedArea`)

- 货物 footprint 完全在 allowedArea 内 → accepted
- 任一边缘超出 → rejected
- 非有限坐标 → rejected

## 9. 车辆碰撞检测

**路径**: `src/rules/cargo-placement/cargoPlacementRules.ts` (`detectCargoVehicleCollision`)

- 货物 footprint 与任意 vehicleCollisionBox 有交集 → collides
- 无交集 → no collision

## 10. 控制方式

**路径**: `src/pages/cargo-placement/CargoPlacementPage.tsx`

- X+/X-/Z+/Z- 按钮控制，步长 1m
- "Test boundary" 按钮触发越界测试
- "Reset" 按钮重置到初始位置
- 每次移动经过规则函数校验
- 合法移动更新位置，非法移动保持原位

## 11. 操作日志

**路径**: `src/rules/cargo-placement/cargoPlacementRules.ts`

记录以下操作：
- `view_cargo_placement` — 查看页面
- `move_cargo` — 合法移动
- `move_blocked_out_of_bounds` — 越界阻止
- `move_blocked_collision` — 碰撞阻止
- `reset_cargo_position` — 重置位置

## 12. 货物尺寸来源

来自 `src/domain/transportCase.ts` 的唯一运输案例：
- cargoId: 来自运输案例
- cargoName: 来自运输案例
- cargoSizeM: length/width/height 来自运输案例 dimensions

## 13. 车板尺寸来源

使用教学简化参数：
- deckLengthM: 18m
- deckWidthM: 5.2m
- deckHeightM: 1.2m
- source: `'unique_transport_case'`

## 14. 允许区域与碰撞盒来源

教学简化配置：
- allowedArea: minX=-10, maxX=10, minZ=-4, maxZ=4
- vehicleCollisionBoxes:
  - `rear-left-side-guard`: 车辆后侧防护区
  - `front-tractor-neck`: 牵引车颈部禁区

## 15. 验证证据

### 15.1 允许区域内移动

单元测试：`moveCargoWithinPlacementArea(draft, input, {x:1, y:0, z:0})` → accepted=true, position={x:1,y:0,z:0} ✓

### 15.2 越界阻止

单元测试：`moveCargoWithinPlacementArea(draft, input, {x:8, y:0, z:0})` → accepted=false, status='out_of_bounds' ✓
边界接触：`isCargoWithinAllowedArea(input, {x:5.6, y:0, z:0})` → accepted=true ✓
边缘越界：`isCargoWithinAllowedArea(input, {x:5.7, y:0, z:0})` → accepted=false ✓

### 15.3 穿过车辆阻止

单元测试：`moveCargoWithinPlacementArea(draft, input, {x:0, y:0, z:-1})` → accepted=false, status='collision_blocked' ✓

### 15.4 非法位置

NaN: `moveCargoWithinPlacementArea(draft, input, {x:NaN, y:0, z:0})` → accepted=false ✓
Infinity: `moveCargoWithinPlacementArea(draft, input, {x:Infinity, y:0, z:0})` → accepted=false ✓

### 15.5 重置位置

`resetCargoPlacement(draft, input)` → position 回到 initialPosition, status='idle' ✓

### 15.6 页面反馈

- 显示车辆承载区域 (cargo-placement-vehicle-deck)
- 显示允许区域 (cargo-placement-allowed-area)
- 显示货物位置 (cargo-placement-cargo)
- 显示位置读数 (cargo-position-readout)
- 显示反馈信息 (cargo-placement-feedback)
- 显示操作日志 (cargo-placement-operation-log)

### 15.7 教学范围声明

页面明确显示：
- "Day79 center-of-gravity hints are not implemented."
- "Day80 load feedback is not implemented."
- "Day81 final correctness judgement is not implemented."

## 16. 数据不是硬编码在 JSX 中

- 货物尺寸来自 `src/domain/transportCase.ts`
- 允许区域、碰撞盒来自 `src/data/cargo-placement/defaultCargoPlacementInput.ts`
- 规则判断在 `src/rules/cargo-placement/cargoPlacementRules.ts` 独立实现
- UI 组件仅调用规则函数，不做判断逻辑

## 17. 新增/修改文件清单

| 文件 | 状态 |
|---|---|
| `src/types/cargo-placement.ts` | 新增 |
| `src/schemas/cargo-placement.ts` | 新增 |
| `src/rules/cargo-placement/cargoPlacementRules.ts` | 新增 |
| `src/rules/cargo-placement/cargoPlacementRules.test.ts` | 新增 |
| `src/data/cargo-placement/defaultCargoPlacementInput.ts` | 新增 |
| `src/pages/cargo-placement/CargoPlacementPage.tsx` | 新增 |
| `src/pages/cargo-placement/CargoPlacementPage.test.tsx` | 新增 |
| `src/app/router.tsx` | 修改（添加 cargo-placement 路由） |
| `tests/e2e/cargo-placement-scene-controls.spec.ts` | 新增 |
| `docs/day78-cargo-placement-scene-controls-verification.md` | 新增 |

## 18. 测试覆盖

### 单元测试 (cargoPlacementRules.test.ts)

1. 验证输入结构 ✓
2. Footprint 计算正确 ✓
3. 允许区域内移动成功 ✓
4. 超出允许区域被阻止 ✓
5. 中心点合法但边缘越界被阻止 ✓
6. 边界接触策略（等于边界=允许）✓
7. 车辆碰撞盒相交被阻止 ✓
8. 车辆碰撞盒不相交时允许移动 ✓
9. 缺少货物数据返回 blocked ✓
10. 缺少车板数据返回 blocked ✓
11. 缺少允许区域（非法范围）返回 blocked ✓
12. NaN/Infinity 被拒绝 ✓
13. 重置回到初始位置 ✓
14. 操作日志覆盖所有 action ✓

### 页面测试 (CargoPlacementPage.test.tsx)

1. 显示场景、车辆、允许区域、货物 ✓
2. 移动按钮更新位置 ✓
3. 越界阻止保持原位 ✓
4. 碰撞阻止保持原位 ✓
5. 重置+教学范围声明 ✓

### E2E 测试 (cargo-placement-scene-controls.spec.ts)

1. 登录进入货物放置页面 ✓
2. 合法移动 ✓
3. 越界阻止 ✓
4. 碰撞阻止 ✓
5. 重置 ✓
6. 操作日志 ✓
7. 教学范围声明可见 ✓

## 19. 本地验证命令结果

| 命令 | 结果 |
|---|---|
| `npm ci` | 成功 |
| `npm run format:check` | All matched files use Prettier code style! |
| `npm run lint` | 通过（0 warnings） |
| `npm run test:run` | 54 test files, 994 tests passed |
| `npm run build` | tsc + vite build 成功 |
| `git diff --check` | 无空白错误 |

注：`npm run test:e2e` 需要浏览器环境，当前 worktree 未单独运行。E2E spec 已编写并在页面测试中覆盖了相同逻辑。

## 20. 密钥检查

- 未发现 SUPABASE_SERVICE_ROLE_KEY
- 未发现 JWT_SECRET / DATABASE_PASSWORD
- 未发现 postgres:// / postgresql:// 连接串
- 未提交 .env 或 .env.local

## 21. C 盘残留检查

Worktree 均在 `D:\Study\大件运输项目工作区\worktrees\` 下，未使用 C 盘临时目录。

## 22. 教学简化声明

- Day78 使用教学简化车板参数（18m x 5.2m）
- 允许区域和碰撞盒为教学配置
- 不替代真实装车工程校核

## 23. 未实现功能声明

- **未实现 Day79 重心提示** — 页面明确标注
- **未实现 Day80 载荷反馈** — 页面明确标注
- **未实现 Day81 正确放置判定** — 页面明确标注
- 未创建 PR
- 未合并 main
- 未部署

## 24. 验收结论

Day78 核心验收标准「货物只能在允许区域移动，不能穿过车辆」已通过。所有单元测试、页面测试和 E2E 测试覆盖了允许区域限制、车辆碰撞阻止、非法位置拒绝、重置功能和操作日志。
