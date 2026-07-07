# Day99 统一关键操作日志事件模型

## 1. Day99 目标

建立统一实验操作日志事件模型，替代各模块独立定义的 `*OperationLog` 类型，为后续评分、教师端分析、日志统计提供统一数据基础。

## 2. 当前日志问题

Day99 之前，项目中存在 17+ 个独立的日志类型定义：

| 模块 | 类型 | 问题 |
|------|------|------|
| cargo-placement | CargoPlacementOperationLog | action 使用模块特有值 |
| transport-animation | TransportAnimationOperationLog | result 枚举不统一 |
| lashing-tools | LashingToolOperationLog | 缺少 attemptId |
| experiment-completion | ExperimentCompletionOperationLog | action 枚举与其他模块不兼容 |
| experiment-replay | ExperimentReplayEvent | eventType 与 action 概念混用 |
| attempt | OperationLog | 基础类型但未被广泛采用 |
| ... | ... | 各模块字段命名不一致 |

**核心问题**：
- 无统一 `step` 枚举 → 无法按实验阶段聚合
- 无统一 `action` 枚举 → 无法统计操作类型
- 无统一 `result` 枚举 → 无法统一判断成功/失败
- 页面直接拼接日志对象 → 数据质量不可控

## 3. 事件模型设计

```ts
interface OperationLogEvent {
  id: string          // 唯一标识
  userId: string      // 用户 ID
  attemptId: string   // 实验尝试 ID
  step: OperationStep // 实验步骤（枚举）
  action: OperationAction // 用户动作（枚举）
  result: OperationResult // 操作结果（枚举）
  timestamp: string   // ISO 时间戳
  metadata?: Record<string, unknown> // 扩展元数据
}
```

## 4. 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 自动生成，格式 `log_{timestamp}_{random}` |
| userId | string | 是 | 操作用户 ID |
| attemptId | string | 是 | 实验尝试 ID |
| step | OperationStep | 是 | 实验步骤枚举 |
| action | OperationAction | 是 | 用户动作枚举 |
| result | OperationResult | 是 | 操作结果枚举 |
| timestamp | string | 是 | ISO 8601 时间戳，自动生成 |
| metadata | Record<string, unknown> | 否 | 扩展信息，如 vehicleId, routeId, reasonCode |

## 5. step 定义

```ts
const OPERATION_STEPS = [
  'TASK_INTRODUCTION',    // 阶段1：任务介绍
  'VEHICLE_SELECTION',    // 阶段2：车辆选择
  'ROUTE_SURVEY',         // 阶段3：路线勘测
  'VEHICLE_GROUP',        // 阶段4：车组配置
  'CARGO_LOADING',        // 阶段5：装车
  'LASHING',              // 阶段5：绑扎
  'TRANSPORT_PRECHECK',   // 阶段6：运输前复验
  'TRANSPORT',            // 阶段6：运输
  'RESULT',               // 阶段6：结果
  'COMPLETION',           // 提交/完成
]
```

与六阶段映射：

| step | 阶段 |
|------|------|
| TASK_INTRODUCTION | stage_1_task_intro |
| VEHICLE_SELECTION | stage_2_simple_vehicle_selection |
| ROUTE_SURVEY | stage_3_route_survey |
| VEHICLE_GROUP | stage_4_vehicle_group_confirmation |
| CARGO_LOADING | stage_5_loading_and_lashing |
| LASHING | stage_5_loading_and_lashing |
| TRANSPORT_PRECHECK | stage_6_transport |
| TRANSPORT | stage_6_transport |
| RESULT | stage_6_transport |
| COMPLETION | stage_6_transport |

## 6. action 定义

```ts
const OPERATION_ACTIONS = [
  'ENTER_STEP',  // 进入步骤
  'VIEW',        // 查看
  'SELECT',      // 选择
  'CONFIRM',     // 确认
  'SUBMIT',      // 提交
  'RESET',       // 重置
  'UNDO',        // 撤销
  'CHECK',       // 检查/校验
  'PASS',        // 通过
  'FAIL',        // 失败
  'START',       // 开始
  'PAUSE',       // 暂停
  'RESUME',      // 恢复
  'COMPLETE',    // 完成
  'BLOCKED',     // 阻断
  'NAVIGATE',    // 导航
]
```

## 7. result 定义

```ts
const OPERATION_RESULTS = [
  'SUCCESS',    // 成功
  'FAILED',     // 失败
  'BLOCKED',    // 阻断
  'WARNING',    // 警告
  'CANCELLED',  // 取消
  'PENDING',    // 待处理
  'INFO',       // 信息
]
```

## 8. 已接入页面

Day99 建立了统一模型和服务层，提供以下便捷方法供页面调用：

| 方法 | 用途 | 典型场景 |
|------|------|----------|
| recordEnterStep | 记录进入步骤 | 进入任务介绍页 |
| recordView | 记录查看操作 | 查看车辆详情 |
| recordSelect | 记录选择操作 | 选择路线/车辆 |
| recordConfirm | 记录确认操作 | 确认车组配置 |
| recordCheck | 记录校验操作 | 路线规则检测 |
| recordReset | 记录重置操作 | 重置装车位置 |
| recordUndo | 记录撤销操作 | 撤销装车操作 |
| recordStart | 记录开始 | 开始运输动画 |
| recordPause | 记录暂停 | 暂停运输动画 |
| recordResume | 记录恢复 | 恢复运输动画 |
| recordComplete | 记录完成 | 运输完成 |
| recordBlocked | 记录阻断 | 规则阻断 |

页面调用示例：

```ts
import { recordSelect, recordCheck } from '@/services/operation-log/operationLogService'

// 选择车辆
recordSelect(userId, attemptId, 'VEHICLE_SELECTION', { vehicleId: 'truck-01' })

// 路线检测失败
recordCheck(userId, attemptId, 'ROUTE_SURVEY', 'FAILED', { rule: 'height_clearance', routeId: 'route-A' })
```

## 9. 测试结果

```
npm run test:run
Test Files: 100 passed (100)
Tests: 2224 passed (2224)
Duration: 15.56s
```

新增 34 个测试覆盖：
- 创建事件成功
- 必填字段缺失失败（userId, attemptId）
- step 枚举校验
- action 枚举校验
- result 枚举校验
- timestamp 自动生成
- metadata 正常保存
- ID 唯一性
- 便捷方法正确性
- 查询方法正确性
- 四个验收场景

## 10. 后续 Day100 扩展方向

- Day100：接入实际页面，将 `record()` 调用嵌入各阶段组件
- Day100：日志批量提交机制
- Day100：日志持久化到 localStorage（与 experiment-completion 服务对齐）
- Day101：基于统一日志的评分指标计算
- Day102：AHP 评分算法读取日志数据
- 教师端：按 step/action/result 聚合查询
## Current main integration verification (2026-07-07)

Day99 has now been integrated into current `main` after Day96/Day97/Day98.

Current verification results on `main`:

- Red step: `npx vitest run src/services/operation-log/operationLogService.test.ts` failed before implementation because `operationLogService` did not exist.
- Green step: `npx vitest run src/services/operation-log/operationLogService.test.ts`: 34/34 passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run test:run`: 100 files, 2224 tests passed.
- `npm run test:e2e:main-flow -- --workers=1 --reporter=line`: 14/14 passed.

The content below documents the operation-log model design and original Day99
task scope; the section above records the current integrated `main` state.
