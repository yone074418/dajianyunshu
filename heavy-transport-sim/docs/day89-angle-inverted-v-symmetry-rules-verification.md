# Day89 验证记录：夹角、倒八字和对称性规则

## 1. 基本信息

- 日期：2026-07-03
- Node.js：v20.17.0
- npm：10.8.2
- 分支：`ai-codex/week13-day89-angle-inverted-v-symmetry-rules`
- worktree 路径：`D:\Study\大件运输项目工作区\worktrees\week13-day89-angle-inverted-v-symmetry-rules`

## 2. 任务来源

- 计划文档：`大件运输虚拟仿真实验教学系统_单人复刻126天计划.md`
- 第89天：实现夹角、倒八字和对称性规则
- 验收标准：大于60°或不满足布置规则时不可通过

## 3. 设计依据

- Day88 钢丝绳连接类型：`src/types/wire-rope-connection.ts`
- Day88 连接规则：`src/rules/wire-rope-connection/wireRopeConnectionRules.ts`
- Day87 绑扎点目录：`src/data/lashing-points/defaultLashingPointCatalog.ts`

## 4. 前置状态

- Day85 已完成：六类绑扎工具均可查看和选择
- Day86 已完成：橡胶垫→梯子→安全带准备顺序
- Day87 已完成：四个绑扎点选择与高亮
- Day88 已完成：钢丝绳连接和夹角显示

## 5. 实现文件清单

### 新增文件

| 文件路径                                                     | 说明            |
| ------------------------------------------------------------ | --------------- |
| `src/types/lashing-rules.ts`                                 | 规则类型定义    |
| `src/schemas/lashing-rules.ts`                               | Zod schema 校验 |
| `src/rules/lashing-rules/lashingArrangementRules.ts`         | 规则实现        |
| `src/rules/lashing-rules/lashingArrangementRules.test.ts`    | 规则单元测试    |
| `src/pages/lashing-rules/LashingRuleCheckPage.tsx`           | 页面组件        |
| `src/pages/lashing-rules/LashingRuleCheckPage.test.tsx`      | 页面单元测试    |
| `tests/e2e/lashing-angle-inverted-v-symmetry-rules.spec.ts`  | E2E 测试        |
| `docs/day89-angle-inverted-v-symmetry-rules-verification.md` | 本验证记录      |

### 修改文件

| 文件路径             | 说明                               |
| -------------------- | ---------------------------------- |
| `src/app/router.tsx` | 新增 `/student/lashing-rules` 路由 |

## 6. 规则配置

默认配置（`defaultLashingRuleConfig`）：

- `maxAngleDeg`: 60
- `maxLeftRightAngleDiffDeg`: 10
- `maxFrontRearAngleDiffDeg`: 10
- `minConnections`: 2
- `expectedConnectionCount`: 4
- `boundaryPolicy`: 'inclusive'

## 7. 夹角规则

- angleDeg < 60°：通过
- angleDeg = 60°（inclusive）：通过，显示边界警告
- angleDeg > 60°：失败，不可继续
- NaN / Infinity：阻断

## 8. 倒八字规则

教学简化判断：

- 至少存在一组左前到右后方向的连接
- 至少存在一组右前到左后方向的连接
- 连接必须覆盖前后两端
- 连接必须覆盖左右两侧
- 不允许所有连接集中在同一侧

## 9. 对称性规则

- 左右连接数量差值 ≤ 1
- 前后连接数量差值 ≤ 1
- 左右平均夹角差值 ≤ 10°
- 前后平均夹角差值 ≤ 10°

## 10. 验证结果

### 小于 60° 验证

✅ 规则测试：angle < 60 → passed = true

### 等于 60° 边界验证

✅ 规则测试：angle = 60（inclusive）→ passed = true, status = 'pass_with_warning'

### 大于 60° 不可通过验证

✅ 规则测试：angle > 60 → passed = false, canContinue = false

### 倒八字规则验证

✅ 通过：交叉方向连接覆盖前后左右
✅ 失败：缺少交叉方向连接

### 对称性规则验证

✅ 通过：左右/前后连接数量均衡
✅ 失败：一侧为 0 或差值过大

### 继续门控验证

✅ 所有规则通过 → canContinue = true
✅ 任意规则失败 → canContinue = false

## 11. 操作日志

| 操作         | 日志 action              |
| ------------ | ------------------------ |
| 查看页面     | `view_lashing_rules`     |
| 执行规则判定 | `evaluate_lashing_rules` |
| 夹角失败     | `angle_rule_failed`      |
| 倒八字失败   | `inverted_v_rule_failed` |
| 对称性失败   | `symmetry_rule_failed`   |
| 规则通过     | `lashing_rules_passed`   |
| 阻止继续     | `continue_blocked`       |
| 允许继续     | `continue_allowed`       |

## 12. 测试覆盖

### 单元测试（45 个）

规则测试 26 个：

- defaultLashingRuleConfig（3个）
- createDefaultLashingRuleConfig（1个）
- angle limit（7个）
- inverted V（2个）
- symmetry（3个）
- overall（6个）
- formatLashingRuleFailureReason（2个）
- createLashingRuleOperationLog（1个）
- angle boundary exclusive（1个）

页面测试 19 个

### E2E 测试（13 个）

## 13. 本地验证结果

| 命令                   | 结果                 |
| ---------------------- | -------------------- |
| `npm run format:check` | ✅ 通过              |
| `npm run lint`         | ✅ 通过              |
| `npm run test:run`     | ✅ 1531 tests passed |
| `npm run test:e2e`     | ✅ 122 tests passed  |
| `npm run build`        | ✅ 构建成功          |
| `git diff --check`     | ✅ 无空白错误        |

## 14. 密钥检查

未发现真实密钥。

## 15. C 盘残留检查

worktree 在 D 盘，C 盘无项目残留。

## 16. 新增依赖

无。

## 17. 范围声明

- 未实现 Day90 紧固葫芦和防磨衬垫收尾
- 未实现 Day91 绑扎加固周模块验收
- 未创建 PR
- 未合并 main
- 未部署
