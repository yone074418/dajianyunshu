# Day96 实验结束、重做和只读回放验证记录

## 基本信息

| 项目 | 值 |
|------|-----|
| 日期 | 2026-07-06 |
| 环境 | Windows 11 |
| Node 版本 | v20.17.0 |
| npm 版本 | 10.8.2 |
| 分支 | ai-codex/week14-day96-experiment-submit-retry-replay |
| 基线提交 | origin/main (cde0c3a) |
| Worktree 路径 | D:\Study\大件运输项目工作区\worktrees\week14-day96-experiment-submit-retry-replay |

## Day96 原始任务

- **来源**: 大件运输虚拟仿真实验教学系统_单人复刻126天计划.md 第96天
- **标题**: 实现实验结束、重做和只读回放
- **验收标准**: 已提交实验不可篡改，可创建新尝试

## 范围边界

### Day96 负责

1. 读取 Day94 正确路线运输结果
2. 读取 Day95 错误路线运输失败结果
3. 支持成功结果和失败结果结束实验
4. 支持学生确认提交当前实验尝试
5. 提交前进行完整性检查
6. 防止重复提交
7. 提交后锁定当前尝试
8. 已提交实验不能继续修改
9. 已提交实验不能返回前置步骤覆盖结果
10. 已提交实验只能以只读方式查看
11. 支持只读回放关键步骤
12. 回放时禁止执行、修改、删除、重置和重新提交
13. 支持从已提交实验创建新的独立尝试
14. 新尝试必须使用新的 attempt ID
15. 新尝试不得覆盖旧尝试
16. 新尝试不得继承旧尝试的可编辑状态
17. 旧尝试的日志、结果、时间和提交状态保持不变
18. 记录结束实验、提交、锁定、回放、新建尝试等操作日志
19. 增加测试验证已提交实验不可篡改，可创建新尝试
20. 创建 Day96 验证记录

### Day96 不负责

1. Day97 编写完整端到端主流程自动化测试
2. Day98 G5 六阶段闭环验收
3. Day99 统一全系统关键操作日志事件模型
4. Day100 日志批量提交、重试和幂等
5. Day101—Day105 自动评分
6. 教师评分、成绩导出
7. 复杂视频回放、逐帧录制
8. 数据库大规模迁移、新 RLS 策略重构
9. 部署或生产发布

## 前置状态

### Day94 正确路线结果

- Day94 已完成，正确路线运输动画已实现
- 运输结果类型: `correct_route_success`
- 状态: 可从 Day94 获取运输成功结果

### Day95 错误路线结果

- Day95 已完成，错误路线障碍失败动画已实现
- 运输结果类型: `wrong_route_failure`
- 状态: 可从 Day95 获取运输失败结果

## 实现详情

### 实验尝试状态机

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

状态定义:
- `draft` → `in_progress` → `transport_completed`/`transport_failed` → `ready_to_submit` → `submitting` → `submitted` → `locked`

状态转换规则:
- `draft` → `in_progress`
- `in_progress` → `transport_completed`/`transport_failed`/`ready_to_submit`
- `transport_completed`/`transport_failed` → `ready_to_submit`
- `ready_to_submit` → `submitting`
- `submitting` → `submitted`/`error`/`ready_to_submit`
- `submitted` → `locked`
- `locked` → 无（不可转换）

### 实验提交规则

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

提交完整性检查:
1. attempt ID 存在
2. 用户 ID 存在
3. 案例 ID 存在
4. 当前用户拥有该 attempt
5. 当前 attempt 未提交
6. 当前 attempt 未锁定
7. 运输结果存在
8. 运输结果类型合法
9. 成功结果满足 `reachedDestination = true`
10. 失败结果满足 `reachedDestination = false`
11. `expectedVersion` 与当前版本一致
12. 不存在提交中的重复请求

### 三层不可篡改保护

#### 第一层：页面保护

**实现位置**: `src/pages/experiment-completion/ExperimentCompletionPage.tsx`

已提交实验页面:
- 不显示可编辑输入框
- 不显示执行操作按钮
- 不显示保存或重新提交按钮
- 显示"该实验已提交，当前内容仅供查看"

#### 第二层：状态和规则保护

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

- `isAttemptEditable()` 函数拒绝已提交/锁定状态的编辑
- `markTransportCompleted()` 检查 attempt 是否可编辑
- `rejectSubmittedAttemptMutation()` 拦截已提交尝试的修改请求

#### 第三层：服务层保护

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

- 提交前读取当前提交状态
- 已提交或锁定时返回明确错误
- 使用 `expectedVersion` 乐观锁检查
- 重复提交返回 `already_submitted`
- 新尝试创建新记录，不覆盖旧记录

### 重复提交防护

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

- `clientSubmissionId` 用于防止前端重复提交
- `clientSubmissionIds` Set 跟踪已使用的 submission ID
- 相同 `clientSubmissionId` 的重复请求返回 `already_submitted`

### 新尝试创建

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

- 生成新的 attempt ID
- 保留相同 user ID 和 case ID
- `parentAttemptId` 指向旧尝试
- `retrySequence` 比旧尝试增加 1
- 状态为 `draft`
- `isSubmitted = false`
- `isReadonly = false`

### 只读回放

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

回放数据结构:
- `ExperimentReplaySnapshot` 包含只读回放数据
- `ExperimentReplayEvent` 记录关键步骤事件
- 事件按时间排序
- 回放快照必须只读

回放事件类型:
- `attempt_started` - 实验开始
- `task_confirmed` - 任务确认
- `vehicle_selection_completed` - 配车完成
- `route_selection_completed` - 路线选择完成
- `vehicle_group_completed` - 车组确定完成
- `cargo_loading_completed` - 装车完成
- `lashing_completed` - 绑扎完成
- `transport_summary_completed` - 运输前汇总完成
- `transport_precheck_completed` - 运输前复验完成
- `transport_success` - 运输成功
- `transport_failed` - 运输失败
- `attempt_submitted` - 实验提交
- `attempt_locked` - 实验锁定

### 操作日志

**实现位置**: `src/services/experiment-completion/experimentCompletionService.ts`

日志动作:
- `view_experiment_completion` - 查看实验结束页面
- `open_submit_confirmation` - 打开提交确认
- `cancel_submit_confirmation` - 取消提交
- `submit_experiment_attempt` - 确认提交
- `duplicate_submission_blocked` - 重复提交被阻止
- `experiment_attempt_locked` - attempt 锁定
- `submitted_attempt_mutation_blocked` - 提交后修改被阻止
- `view_readonly_replay` - 查看只读回放
- `navigate_replay_event` - 切换回放事件
- `create_new_experiment_attempt` - 创建新尝试
- `new_attempt_creation_failed` - 创建新尝试失败

## 页面路径

| 页面 | 路径 |
|------|------|
| 实验结束页 | `/student/experiments/:attemptId/completed` |
| 只读回放页 | `/student/experiments/:attemptId/replay` |
| 创建新尝试页 | `/student/experiments/:parentAttemptId/new-attempt` |

## 数据校验

**实现位置**: `src/schemas/experiment-completion.ts`, `src/schemas/experiment-replay.ts`

- `experimentAttemptSchema` - 实验尝试校验
- `experimentSubmissionInputSchema` - 提交输入校验
- `createNewAttemptInputSchema` - 新尝试输入校验
- `experimentReplaySnapshotSchema` - 回放快照校验
- `experimentCompletionOperationLogSchema` - 操作日志校验

## 类型定义

| 文件 | 内容 |
|------|------|
| `src/types/experiment-completion.ts` | 实验尝试状态、提交输入/输出、新尝试输入/输出 |
| `src/types/experiment-replay.ts` | 回放事件、快照、操作日志 |
| `src/types/attempt.ts` | 阶段 ID、尝试状态（已有） |

## 测试结果

### 单元测试

```
Test Files  55 passed (55)
Tests  1030 passed (1030)
```

新增测试覆盖:
1. ExperimentAttempt 类型/schema 可以导入 ✅
2. ExperimentSubmissionInput 可以校验 ✅
3. ExperimentReplaySnapshot 可以校验 ✅
4. 成功运输结果可以进入 ready_to_submit ✅
5. 失败运输结果可以进入 ready_to_submit ✅
6. 缺少运输结果时不能提交 ✅
7. 提交成功后状态为 submitted ✅
8. 提交成功后 isSubmitted 为 true ✅
9. 提交成功后 isReadonly 为 true ✅
10. 提交成功后存在 submittedAt ✅
11. 提交成功后存在 lockedAt ✅
12. 已提交 attempt 不能修改运输结果 ✅
13. 已提交 attempt 不能恢复为 in_progress ✅
14. 已提交 attempt 再次提交返回 already_submitted ✅
15. 相同 clientSubmissionId 不会创建重复记录 ✅
16. expectedVersion 不一致时返回 conflict ✅
17. 已提交实验只能进入只读回放 ✅
18. 只读回放不能修改数据 ✅
19. 回放事件按时间排序 ✅
20. 回放显示运输结果 ✅
21. 回放显示实验提交和锁定事件 ✅
22. 创建新尝试成功 ✅
23. 新尝试 ID 与旧尝试不同 ✅
24. 新尝试 parentAttemptId 指向旧尝试 ✅
25. 新尝试 retrySequence 增加 ✅
26. 新尝试 isSubmitted 为 false ✅
27. 新尝试 isReadonly 为 false ✅
28. 创建新尝试不会修改旧尝试 ✅

### 格式检查

```
All matched files use Prettier code style!
```

### Lint 检查

```
0 errors, 0 warnings
```

### 构建结果

```
✓ built in 4.09s
```

## 数据库说明

本次未接入真实 Supabase 数据库。使用内存仓储（mock repository）实现，包含 localStorage 持久化。

限制:
- 未验证真实数据库不可篡改约束
- 未验证 RLS 策略
- 未验证原子更新和条件更新

替代方案:
- 内存 Map 存储 attempt、transportResult、submission
- localStorage 持久化数据
- 保留未来切换 Supabase 的接口

## 教学简化声明

1. 本次实现使用 mock repository，未接入真实数据库
2. 使用 mock auth 进行用户认证
3. 回放为关键步骤只读回放，非逐帧视频回放
4. 未实现 Day97 完整端到端主流程自动化测试
5. 未执行 Day98 G5 验收
6. 未提前统一 Day99 全系统日志事件模型

## 新增或修改文件清单

### 新增文件

| 文件 | 说明 |
|------|------|
| `src/types/experiment-completion.ts` | 实验完成相关类型定义 |
| `src/types/experiment-replay.ts` | 实验回放相关类型定义 |
| `src/schemas/experiment-completion.ts` | 实验完成 Zod 校验 |
| `src/schemas/experiment-completion.test.ts` | 实验完成校验测试 |
| `src/schemas/experiment-replay.ts` | 实验回放 Zod 校验 |
| `src/schemas/experiment-replay.test.ts` | 实验回放校验测试 |
| `src/services/experiment-completion/experimentCompletionService.ts` | 实验完成核心服务 |
| `src/services/experiment-completion/experimentCompletionService.test.ts` | 实验完成服务测试 |
| `src/pages/experiment-completion/ExperimentCompletionPage.tsx` | 实验结束页面 |
| `src/pages/experiment-replay/ExperimentReplayPage.tsx` | 只读回放页面 |
| `src/pages/new-attempt/NewAttemptPage.tsx` | 创建新尝试页面 |

### 修改文件

| 文件 | 说明 |
|------|------|
| `src/app/router.tsx` | 添加实验结束、回放和新尝试路由 |

## 新增依赖

无新增依赖。使用项目现有的 zod、zustand、react-router-dom 等。

## E2E 测试说明

**文件**: `tests/e2e/experiment-submit-retry-readonly-replay.spec.ts`

覆盖 7 个场景：

1. ✅ 无 attempt 时访问结束页显示错误
2. ✅ 提交后页面显示只读横幅
3. ✅ 提交后页面不显示编辑按钮
4. ✅ 只读回放页面显示只读横幅和时间线
5. ✅ 只读回放页面无编辑按钮
6. ✅ 创建新尝试生成不同 ID
7. ✅ 刷新后仍保持只读状态

E2E 测试使用 mock auth（student@test.com）和 localStorage 模拟已提交实验数据。

注意：完整端到端主流程自动化测试（含真实运输动画流程）由 Day97 补齐。

## 安全检查

### 密钥检查

未提交任何密钥、连接串或敏感信息。

### 构建产物检查

未提交 `dist`、`node_modules`、`playwright-report`、`test-results`。

## 结论

Day96 核心功能已实现并通过验证:

1. ✅ 实验尝试状态机已建立
2. ✅ 成功和失败结果可提交
3. ✅ 提交确认流程已实现
4. ✅ 提交完整性检查已实现
5. ✅ 重复提交防护已实现
6. ✅ 提交后锁定已实现
7. ✅ 三层不可篡改保护已建立
8. ✅ 实验结束页已实现
9. ✅ 只读回放已实现
10. ✅ 创建新尝试已实现
11. ✅ 操作日志已实现
12. ✅ 单元测试全部通过
13. ✅ 格式检查通过
14. ✅ Lint 检查通过
15. ✅ 构建通过
16. ✅ E2E 测试已创建（7 个场景）
17. ✅ 未提交密钥
18. ✅ 未提交构建产物

**注意**: 本次使用 mock repository，未验证真实数据库约束。完整端到端主流程自动化测试由 Day97 补齐。
## Current main integration verification (2026-07-07)

This Day96 task has now been integrated into current `main`.

Current verification results on `main`:

- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run test:run`: 99 files, 2190 tests passed.
- `npx playwright test tests/e2e/experiment-submit-retry-readonly-replay.spec.ts --workers=1 --reporter=line`: 14/14 passed.
- `npm run test:e2e:main-flow -- --workers=1 --reporter=line`: 14/14 passed.
- Existing E2E regression groups were run in chunks; no stable regression was
  found after re-running the one grouped-run timeout at file level.
