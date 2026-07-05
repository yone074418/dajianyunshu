# Day88 验证记录：钢丝绳连接和夹角显示

## 1. 基本信息

- 日期：2026-07-03
- Node.js：v20.17.0
- npm：10.8.2
- 分支：`ai-codex/week13-day88-wire-rope-connection-angle`
- worktree 路径：`D:\Study\大件运输项目工作区\worktrees\week13-day88-wire-rope-connection-angle`

## 2. 任务来源

- 计划文档：`大件运输虚拟仿真实验教学系统_单人复刻126天计划.md`
- 第88天：实现钢丝绳连接和夹角显示
- 验收标准：连接两端正确，夹角随点位变化

## 3. 设计依据

- Day85 绑扎工具目录：`src/data/lashing-tools/defaultLashingToolCatalog.ts`
- Day86 准备顺序规则：`src/rules/lashing-sequence/lashingPreparationRules.ts`
- Day87 绑扎点目录：`src/data/lashing-points/defaultLashingPointCatalog.ts`
- Day87 选择规则：`src/rules/lashing-points/lashingPointRules.ts`

## 4. Day85 / Day86 / Day87 前置状态

- Day85 已完成：六类绑扎工具均可查看和选择
- Day86 已完成：橡胶垫→梯子→安全带准备顺序
- Day87 已完成：四个绑扎点（front_left, front_right, rear_left, rear_right）选择与高亮

## 5. 实现文件清单

### 新增文件

| 文件路径                                                         | 说明               |
| ---------------------------------------------------------------- | ------------------ |
| `src/types/wire-rope-connection.ts`                              | 钢丝绳连接类型定义 |
| `src/schemas/wire-rope-connection.ts`                            | Zod schema 校验    |
| `src/data/wire-rope-connection/defaultVehicleAnchors.ts`         | 车辆固定点数据     |
| `src/rules/wire-rope-connection/wireRopeConnectionRules.ts`      | 连接规则和夹角计算 |
| `src/rules/wire-rope-connection/wireRopeConnectionRules.test.ts` | 规则单元测试       |
| `src/pages/wire-rope-connection/WireRopeConnectionPage.tsx`      | 页面组件           |
| `src/pages/wire-rope-connection/WireRopeConnectionPage.test.tsx` | 页面单元测试       |
| `tests/e2e/wire-rope-connection-angle.spec.ts`                   | E2E 测试           |
| `docs/day88-wire-rope-connection-angle-verification.md`          | 本验证记录         |

### 修改文件

| 文件路径             | 说明                                      |
| -------------------- | ----------------------------------------- |
| `src/app/router.tsx` | 新增 `/student/wire-rope-connection` 路由 |

## 6. 起点来源

起点来自 Day87 四个绑扎点：

- cargo_front_left（前左绑扎点）
- cargo_front_right（前右绑扎点）
- cargo_rear_left（后左绑扎点）
- cargo_rear_right（后右绑扎点）

## 7. 终点来源

终点使用教学简化车辆固定点：

- vehicle_front_left_anchor（车辆前左固定点）
- vehicle_front_right_anchor（车辆前右固定点）
- vehicle_rear_left_anchor（车辆后左固定点）
- vehicle_rear_right_anchor（车辆后右固定点）

## 8. 夹角参考线

默认使用"车板水平面"（deck_horizontal_plane）作为参考：

```
horizontalLength = sqrt(v.x² + v.z²)
verticalLength = abs(v.y)
angleDeg = atan2(verticalLength, horizontalLength) × 180 / PI
```

## 9. 验证结果

### 连接两端正确

✅ 创建连接后，startEndpoint 和 endEndpoint 正确记录

### 缺少起点阻止

✅ 规则层返回 `missing_start_endpoint` 错误

### 缺少终点阻止

✅ 规则层返回 `missing_end_endpoint` 错误

### 起点终点相同阻止

✅ 规则层返回 `same_endpoint` 错误

### 夹角显示

✅ 连接创建后显示夹角，格式为 `XX.X°`

### 夹角单位

✅ 使用 `°` 符号

### 点位变化导致夹角变化

✅ 改变 endpoint position 后 angleDeg 变化

### 取消连接

✅ 移除连接后连接列表更新

## 10. 操作日志

| 操作     | 日志 action                   |
| -------- | ----------------------------- |
| 查看页面 | `view_wire_rope_connection`   |
| 创建连接 | `create_wire_rope_connection` |
| 取消连接 | `remove_wire_rope_connection` |
| 夹角重算 | `angle_recalculated`          |
| 连接阻止 | `connection_blocked`          |

## 11. 教学范围声明

页面明确说明：

- Day88 只做钢丝绳连接和夹角显示，不做夹角规则判定
- Day89 才做夹角、倒八字和对称性规则
- 所有连接和夹角计算均为教学简化规则

## 12. 测试覆盖

### 单元测试（62 个）

规则测试 39 个：

- getCargoEndpoints, getVehicleEndpoints, getAllAvailableEndpoints
- calculateWireRopeVector, calculateWireRopeLength
- calculateWireRopeAngleDeg（5个）
- formatWireRopeAngle（3个）
- createWireRopeConnection（8个）
- removeWireRopeConnection（3个）
- recalculateConnectionAngle（3个）
- evaluateWireRopeConnectionState（4个）
- createWireRopeConnectionState（2个）
- createWireRopeConnectionOperationLog（1个）

页面测试 23 个

### E2E 测试（16 个）

## 13. 本地验证结果

| 命令                   | 结果                 |
| ---------------------- | -------------------- |
| `npm run format:check` | ✅ 通过              |
| `npm run lint`         | ✅ 通过              |
| `npm run test:run`     | ✅ 1486 tests passed |
| `npm run test:e2e`     | ✅ 109 tests passed  |
| `npm run build`        | ✅ 构建成功          |
| `git diff --check`     | ✅ 无空白错误        |

## 14. 密钥检查

未发现真实密钥。

## 15. C 盘残留检查

worktree 在 D 盘，C 盘无项目残留。

## 16. 新增依赖

无。

## 17. 范围声明

- 未实现 Day89 夹角、倒八字和对称性规则
- 未实现 Day90-91 后续功能
- 未创建 PR
- 未合并 main
- 未部署
