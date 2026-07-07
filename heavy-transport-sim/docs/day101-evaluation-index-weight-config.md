# Day101 评价指标与权重配置

## 1. 目标

建立系统评分指标体系，将实验过程数据（操作日志、规则检查、运输结果等）转换为可量化的评价指标，并配置权重，为后续 AHP 评分提供基础。

## 2. 指标体系

三级结构：

```
一级指标（权重总和=1.0）
├── 实验过程质量 (0.30)
│   ├── 操作规范性 (0.40)
│   ├── 错误次数 (0.35)
│   └── 提示使用 (0.25)
├── 方案设计能力 (0.30)
│   ├── 车辆选择 (0.25)
│   ├── 路线选择 (0.30)
│   ├── 装车正确性 (0.25)
│   └── 绑扎质量 (0.20)
├── 运输安全性 (0.25)
│   ├── 障碍处理 (0.35)
│   ├── 风险管理 (0.30)
│   └── 运输结果 (0.35)
└── 学习过程表现 (0.15)
    ├── 完成时间 (0.40)
    ├── 重试次数 (0.30)
    └── 修改次数 (0.30)
```

## 3. 指标说明

| 指标ID | 名称 | 分类 | 数据来源 | 聚合方式 |
|--------|------|------|----------|----------|
| proc_op_count | 操作步骤完成数 | 过程质量 | attempt_steps | count |
| proc_step_duration | 各步骤平均耗时 | 过程质量 | attempt_steps | duration |
| proc_error_total | 总错误次数 | 过程质量 | operation_logs | count |
| proc_rule_fail | 规则检查失败次数 | 过程质量 | rule_check_results | count |
| proc_hint_count | 提示使用次数 | 过程质量 | operation_logs | count |
| scheme_vehicle_pass | 车辆配置通过率 | 方案设计 | rule_check_results | pass_rate |
| scheme_route_pass | 路线选择正确性 | 方案设计 | transport_results | binary |
| scheme_route_rules | 路线规则检查通过率 | 方案设计 | rule_check_results | pass_rate |
| scheme_loading_score | 装车操作评分 | 方案设计 | loading_score | score |
| scheme_lashing_pass | 绑扎加固通过率 | 方案设计 | rule_check_results | pass_rate |
| safe_obstacle_pass | 障碍通过情况 | 运输安全 | transport_results | binary |
| safe_precheck_pass | 运输前复验通过率 | 运输安全 | transport_precheck | pass_rate |
| safe_failure_count | 运输失败次数 | 运输安全 | transport_results | count |
| safe_transport_result | 最终运输结果 | 运输安全 | transport_results | binary |
| learn_total_time | 总完成时间 | 学习表现 | attempt_steps | duration |
| learn_retry_count | 重试次数 | 学习表现 | operation_logs | count |
| learn_modification_count | 修改次数 | 学习表现 | operation_logs | count |

## 4. 权重设计

一级指标权重来源：论文第四章评价指标体系

| 一级指标 | 权重 | 来源 |
|----------|------|------|
| 实验过程质量 | 0.30 | 论文 |
| 方案设计能力 | 0.30 | 论文 |
| 运输安全性 | 0.25 | 论文 |
| 学习过程表现 | 0.15 | 论文 |

## 5. 数据来源

| 数据来源 | 表/模块 | 可获取数据 |
|----------|---------|------------|
| operation_logs | Supabase operation_logs | 操作事件、错误、提示 |
| attempt_steps | Supabase attempt_steps | 步骤状态、耗时 |
| rule_check_results | Supabase rule_check_results | 规则检查结果 |
| transport_results | 前端模拟 | 运输成功/失败 |
| loading_score | 前端模拟 | 装车评分 |
| transport_precheck | 前端模拟 | 复验检查项 |

## 6. 版本管理

- 当前版本：v1.0
- 支持多版本注册（`registerWeightConfig`）
- 不同版本不覆盖
- 版本号格式：`vX.Y`

## 7. 校验规则

- 一级指标权重总和 = 1.0
- 各一级内二级指标权重总和 = 1.0
- 各二级内评分项权重总和 = 1.0
- 版本号不能为空
- 所有权重 > 0

## 8. 测试结果

```
Test Files: 102 passed (102)
Tests: 2265 passed (2265)
```

新增 41 个测试覆盖：
- 指标加载（全部、按分类、按子分类、按ID）
- 权重读取（一级、二级）
- 权重总和校验（一级=1、二级=1、评分项=1）
- 非法权重拒绝（一级≠1、二级≠1、缺版本）
- 版本管理（读取、注册、列表）
- 数据来源完整性
