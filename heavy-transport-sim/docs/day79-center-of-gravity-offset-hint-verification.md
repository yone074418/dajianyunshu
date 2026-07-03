# Day79 重心与车组中心位置提示验证记录

## 1. 基本信息

- **日期**: 2026-07-03
- **Node**: v20.17.0
- **npm**: 10.8.2
- **分支**: `ai-codex/week12-day79-center-of-gravity-offset-hint`
- **Worktree 路径**: `D:\Study\大件运输项目工作区\worktrees\week12-day79-center-of-gravity-offset-hint`
- **基线**: 基于 `origin/main` (commit `cde0c3a`) + cherry-pick Day78 代码

## 2. Day79 原始任务来源与范围

来源：`大件运输虚拟仿真实验教学系统_单人复刻126天计划.md` 第217行

| 天 | 当日任务 | 产物与验收标准 |
|---|---|---|
| 第79天 | 实现重心与车组中心位置提示 | 偏移量实时显示且单位明确 |

### Day79 负责范围

1. 读取 Day78 货物放置草稿和货物当前位置
2. 计算货物重心点
3. 计算车组中心点
4. 计算横向/纵向偏移量
5. 实时显示偏移量，单位明确 (m/cm)
6. 显示偏移方向
7. 偏移可视化（箭头/连线）

### Day79 不负责

- Day80 液压表或载荷反馈界面
- Day81 正确放置判定与容差
- 真实重心工程校核
- 自动判断放置是否正确

## 3. Day78 前置状态

Day78 已完成并通过验收，代码通过 cherry-pick 引入本 worktree。
Day78 提供：货物放置草稿、位置状态、移动/碰撞/重置逻辑。

## 4. 坐标系定义

本项目 Day79 教学坐标系：
- **X 为横向**，正值表示右偏
- **Z 为纵向**，正值表示后偏
- 偏移量 = 货物位置 - 车组中心

## 5. 实现文件清单

| 文件 | 说明 |
|---|---|
| `src/types/center-of-gravity.ts` | 类型定义（Input/Result/OperationLog/Direction） |
| `src/schemas/center-of-gravity.ts` | Zod 校验 |
| `src/rules/center-of-gravity/centerOfGravityRules.ts` | 规则引擎（重心计算、偏移计算、方向判断、格式化） |
| `src/rules/center-of-gravity/centerOfGravityRules.test.ts` | 36 个单元测试 |
| `src/data/center-of-gravity/defaultCenterOfGravityInput.ts` | 默认输入数据 |
| `src/pages/center-of-gravity/CenterOfGravityPage.tsx` | 页面（集成 Day78 货物放置 + Day79 偏移提示） |
| `src/pages/center-of-gravity/CenterOfGravityPage.test.tsx` | 9 个页面测试 |
| `src/app/router.tsx` | 添加 `/student/center-of-gravity` 路由 |

## 6. 核心规则函数

| 函数 | 路径 | 说明 |
|---|---|---|
| `validateCenterOfGravityInput` | centerOfGravityRules.ts | 输入校验 |
| `calculateCargoCenterOfGravity` | centerOfGravityRules.ts | 货物重心 = 货物位置 |
| `calculateVehicleCenterPoint` | centerOfGravityRules.ts | 车组中心 = vehicleCenter |
| `calculateCenterOffset` | centerOfGravityRules.ts | 横向/纵向/总偏移量 |
| `formatCenterOffset` | centerOfGravityRules.ts | 格式化带单位 |
| `getOffsetDirection` | centerOfGravityRules.ts | 方向判断（居中/左/右/前/后/组合） |
| `getDirectionText` | centerOfGravityRules.ts | 方向中文文字 |
| `calculateCenterOfGravityHint` | centerOfGravityRules.ts | 完整提示计算 |
| `createCenterOfGravityOperationLog` | centerOfGravityRules.ts | 操作日志 |

## 7. 验证证据

### 7.1 横向偏移计算

- 输入: cargoPosition={x:3,y:0,z:0}, vehicleCenter={x:0,y:0,z:0}
- 结果: offsetXM=3, direction='right' ✓

### 7.2 纵向偏移计算

- 输入: cargoPosition={x:0,y:0,z:4}, vehicleCenter={x:0,y:0,z:0}
- 结果: offsetZM=4, direction='rear' ✓

### 7.3 对角偏移计算

- 输入: cargoPosition={x:3,y:0,z:4}
- 结果: absoluteOffsetM=5 (3-4-5 三角形) ✓

### 7.4 单位显示

- m: `formatCenterOffset(1.234, 'm')` → '1.234 m' ✓
- cm: `formatCenterOffset(1.234, 'cm')` → '123.4 cm' ✓

### 7.5 方向判断

- 居中: offsetXM=0.01, offsetZM=0.02 → 'centered' ✓
- 右偏: offsetXM=0.5 → 'right' ✓
- 左偏: offsetXM=-0.5 → 'left' ✓
- 前偏: offsetZM=-0.5 → 'front' ✓
- 后偏: offsetZM=0.5 → 'rear' ✓
- 右前偏: offsetXM=0.5, offsetZM=-0.5 → 'front_right' ✓
- 左后偏: offsetXM=-0.5, offsetZM=0.5 → 'rear_left' ✓

### 7.6 实时更新

- 初始位置: offset=0, direction='centered' ✓
- 移动后: offset 更新, direction 更新 ✓
- 重置后: offset 回到 0, direction='centered' ✓

### 7.7 缺参数处理

- 空 cargoId → status='missing_parameter' ✓
- NaN 位置 → status 为 blocked 类型 ✓
- Infinity 位置 → status 为 blocked 类型 ✓

### 7.8 页面验证

- 显示横向偏移量带单位 ✓
- 显示纵向偏移量带单位 ✓
- 显示总偏移量带单位 ✓
- 显示偏移方向文字 ✓
- 显示车组中心标记 ✓
- 显示货物重心标记 ✓
- 显示偏移箭头/连线 ✓
- 移动后偏移实时更新 ✓
- 重置后偏移恢复 ✓
- 单位切换 (m/cm) ✓
- Day80 未实现声明 ✓
- Day81 未实现声明 ✓
- 坐标系说明 ✓

## 8. 测试覆盖

### 单元测试 (36 个)

1. 输入校验通过 ✓
2. 空 cargoId 拒绝 ✓
3. 非法 unit 拒绝 ✓
4. 货物重心计算 ✓
5. 非零位置重心计算 ✓
6. 车组中心计算 ✓
7. 非零车组中心计算 ✓
8. 零偏移计算 ✓
9. 正 X 偏移 ✓
10. 负 X 偏移 ✓
11. 正 Z 偏移 ✓
12. 负 Z 偏移 ✓
13. 对角偏移 ✓
14. m 单位格式化 ✓
15. cm 单位格式化 ✓
16. 非有限值格式化 ✓
17. 居中方向 ✓
18. 右偏方向 ✓
19. 左偏方向 ✓
20. 后偏方向 ✓
21. 前偏方向 ✓
22. 右前偏方向 ✓
23. 左后偏方向 ✓
24. 非有限方向 ✓
25. 方向文字 ✓
26. 居中提示结果 ✓
27. 偏移提示结果 ✓
28. 位置变化后更新 ✓
29. cm 单位结果 ✓
30. 缺参数阻止 ✓
31. NaN 位置阻止 ✓
32. Infinity 位置阻止 ✓
33. 教学声明 ✓
34. 操作日志创建 ✓
35. 查看日志 ✓
36. 可视化箭头 ✓

### 页面测试 (9 个)

1. 页面显示偏移信息 ✓
2. X+ 按钮更新偏移 ✓
3. Z+ 按钮更新偏移 ✓
4. 重置后偏移恢复 ✓
5. 单位切换 ✓
6. 碰撞阻止偏移不变 ✓
7. 教学范围声明 ✓
8. 坐标系说明 ✓
9. 操作日志记录 ✓

## 9. 本地验证结果

| 命令 | 结果 |
|---|---|
| `npm run format:check` | ✓ All matched files use Prettier code style! |
| `npm run lint` | ✓ 0 errors, 0 warnings |
| `npm run test:run` | ✓ 56 files, 1039 tests passed |
| `npm run test:e2e` | ✓ 13 tests passed |
| `npm run build` | ✓ tsc + vite build 成功 |
| `git diff --check` | ✓ 无空白错误 |

## 10. 密钥检查

- 未发现 SUPABASE_SERVICE_ROLE_KEY
- 未发现 JWT_SECRET / DATABASE_PASSWORD
- 未发现 postgres:// / postgresql:// 连接串

## 11. C 盘残留检查

所有 worktree 均在 `D:\Study\大件运输项目工作区\worktrees\` 下，未使用 C 盘临时目录。

## 12. 新增依赖

无新增依赖。

## 13. 未实现功能声明

- **未实现 Day80 液压表或载荷反馈** — 页面明确标注
- **未实现 Day81 正确放置判定** — 页面明确标注
- 未创建 PR
- 未合并 main
- 未部署

## 14. 验收结论

Day79 核心验收标准「偏移量实时显示且单位明确」已通过。横向/纵向/总偏移量均带单位显示，方向判断正确，货物移动后偏移实时更新，重置后恢复。
