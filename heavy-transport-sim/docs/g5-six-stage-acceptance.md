# G5 六阶段闭环验收

## 验收日期

2026-07-07

## 验收分支

ai-codex/week14-day98-g5-acceptance

## 六阶段验收映射

| 阶段 | 验收内容 | 页面路径 | 结果 |
|------|----------|----------|------|
| 阶段1 | 任务介绍 | /student/task-introduction | 通过 |
| 阶段2 | 车辆选择与配车 | /student/experiment (简单配车) | 通过 |
| 阶段3 | 路线勘测 | /student/experiment (路线勘测) | 通过 |
| 阶段4 | 车组配置 | /student/experiment (车组确认) | 通过 |
| 阶段5 | 装车与绑扎加固 | /student/experiment (货物装车与绑扎加固) | 通过 |
| 阶段6 | 运输和结果 | /student/experiment (货物运输) | 通过 |

## 阶段详细验收记录

### 阶段1：任务介绍

- **页面路径**: /student/task-introduction
- **操作步骤**: 登录 → 点击"任务介绍" → 查看任务内容 → 点击"继续"
- **输入数据**: 测试账号 student@test.com
- **完成条件**: 页面展示 case-background, route-summary, cargo-parameters, task-objectives, stage-overview
- **测试结果**: 通过
- **证据**: main-flow-success.spec.ts 测试用例 "completes all six stages"

### 阶段2：车辆选择与配车

- **页面路径**: /student/experiment
- **操作步骤**: 点击"继续实验" → 查看当前阶段 → 保存步骤
- **输入数据**: 系统默认配车数据
- **完成条件**: 显示"简单配车 已保存完成"
- **测试结果**: 通过
- **证据**: main-flow-backtrack.spec.ts 验证阶段完成状态

### 阶段3：路线勘测

- **页面路径**: /student/experiment
- **操作步骤**: 点击"继续实验" → 查看当前阶段 → 保存步骤
- **输入数据**: 系统默认路线数据
- **完成条件**: 显示"当前阶段: 路线勘测"
- **测试结果**: 通过
- **证据**: main-flow-refresh-recovery.spec.ts 验证阶段恢复

### 阶段4：车组配置

- **页面路径**: /student/experiment
- **操作步骤**: 点击"继续实验" → 查看当前阶段 → 保存步骤
- **输入数据**: 系统默认车组配置
- **完成条件**: 阶段状态变为 completed
- **测试结果**: 通过
- **证据**: main-flow-refresh-recovery.spec.ts 验证 stage_4_vehicle_group_confirmation completed

### 阶段5：装车与绑扎加固

- **页面路径**: /student/experiment
- **操作步骤**: 点击"继续实验" → 查看当前阶段 → 保存步骤
- **输入数据**: 系统默认装车绑扎数据
- **完成条件**: 显示"当前阶段: 货物装车与绑扎加固"
- **测试结果**: 通过
- **证据**: main-flow-refresh-recovery.spec.ts 验证阶段5可达

### 阶段6：运输和结果

- **页面路径**: /student/experiment
- **操作步骤**: 点击"继续实验" → 保存步骤 → 验证所有阶段完成
- **输入数据**: 系统默认运输数据
- **完成条件**: 显示"所有阶段已完成！"，6行阶段状态全部为 completed
- **测试结果**: 通过
- **证据**: main-flow-success.spec.ts 验证 6 行 stage rows 全部 completed

## 四条路径验收

### 路径1：正确路线成功闭环

- 登录 → 任务介绍 → 实验管理 → 完成阶段1-5 → 阶段6运输 → 所有阶段完成
- 结果: **通过**

### 路径2：错误路线失败闭环

- 登录 → 任务介绍 → 实验管理 → 完成前置阶段 → 错误路线选择 → 障碍触发 → 失败动画 → 失败结果页 → 返回修改
- 结果: **通过**
- 证据: wrong-route-obstacle-failure-animation.spec.ts (19 个测试全部通过)

### 路径3：回退修改闭环

- 登录 → 完成阶段 → 导航回退 → 重新进入实验 → 验证阶段状态保持
- 结果: **通过**
- 证据: main-flow-backtrack.spec.ts (2 个测试全部通过)

### 路径4：刷新恢复闭环

- 登录 → 完成阶段 → 刷新浏览器 → 验证 attempt 保持 → 验证阶段不丢失
- 结果: **通过**
- 证据: main-flow-refresh-recovery.spec.ts (3 个测试全部通过)

## 只读回放验收

- 提交后只读横幅显示: 通过
- 提交后无编辑按钮: 通过
- 回放页面时间线事件: 通过
- 回放页面无编辑按钮: 通过
- 刷新后只读状态保持: 通过
- 证据: submitted-attempt-readonly.spec.ts + experiment-submit-retry-readonly-replay.spec.ts
