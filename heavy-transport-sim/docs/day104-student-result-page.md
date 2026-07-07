# Day104 学生实验结果展示

## 1. 页面目标

实现学生实验结果展示页面，展示实验评分、评分明细、运输结果、实验表现和改进建议。基于 Day103 评分模型获取数据，通过服务层获取实验结果。

## 2. 数据来源

| 数据 | 来源 | 说明 |
|------|------|------|
| 评分结果 | `calculateStudentScore()` (Day103) | 总分、分类得分、指标得分 |
| 实验尝试 | `localStorage` (experiment_attempt_*) | 尝试状态、提交时间 |
| 步骤记录 | `localStorage` (attempt_steps_*) | 完成阶段、耗时 |
| 操作日志 | `localStorage` (operation_logs_*) | 错误、提示、修改次数 |
| 运输结果 | `localStorage` (transport_result_*) | 成功/失败、失败原因 |

## 3. 页面结构

```
student/result/:attemptId
├── ScoreSummary          — 总成绩卡片（分数 + 等级）
├── TransportResultSummary — 运输结果（成功/失败、原因）
├── PerformanceSummaryView — 实验表现（耗时、错误、提示等）
├── ScoreDetailView       — 评分明细（4个一级分类 × 17个指标）
├── SuggestionsView       — 改进建议
└── ActionPanel           — 操作按钮（查看回放、返回首页）
```

## 4. 成绩展示

- 总分 0-100，分为5个等级：优秀(≥90)、良好(≥80)、中等(≥70)、及格(≥60)、不及格(<60)
- 每个等级对应不同颜色：绿、浅绿、橙、深橙、红
- 数据来自 `calculateStudentScore()`，不从页面计算

## 5. 明细展示

- 一级分类：实验过程质量(30%)、方案设计能力(30%)、运输安全性(25%)、学习过程表现(15%)
- 每个分类下列出所有指标：指标名称、得分、贡献分、评分说明
- 权重来自 `evaluation-weight.ts`，不写死

## 6. 权限控制

- 路由保护：`AuthGuard` + `RoleGuard` 确保登录学生才能访问
- 数据权限：`validateResultAccess()` 校验 `attempt.userId === currentUser.id`
- 错误处理：无权访问时显示错误提示，不显示数据

## 7. 测试结果

```
Test Files: 109 passed (109)
Tests: 2393+ passed
```

新增测试覆盖：
- `resultService.test.ts`：成绩等级、颜色、建议生成、权限校验、结果获取
- `StudentResultPage.test.tsx`：加载态、成绩展示、运输结果、评分明细、错误态、失败展示

## 8. 后续 Day105 接口说明

Day105 可通过以下方式使用结果页面：

```
/student/result/:attemptId
```

页面通过 `getExperimentResult(attemptId, userId)` 获取数据，返回：
- `ExperimentResultView` 包含 attempt、scoreResult、performance、transportSummary
- 或 `{ error: string }` 表示获取失败

后续教师端可复用 `ScoreDetailView`、`CategorySection`、`EvaluationItemRow` 组件。
