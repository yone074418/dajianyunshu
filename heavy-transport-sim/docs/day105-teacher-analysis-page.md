# Day105 教师端分析页面

## 1. 页面目标

实现教师端实验分析页面，展示学生实验概览、成绩分布、分类平均分、错误分析和学生列表，帮助教师发现教学问题、辅助教学决策。

## 2. 数据来源

| 数据 | 来源 | 说明 |
|------|------|------|
| 实验尝试 | `localStorage` (experiment_attempt_*) | 所有学生的实验尝试 |
| 操作日志 | `localStorage` (operation_logs_*) | 各尝试的操作日志 |
| 步骤记录 | `localStorage` (attempt_steps_*) | 各尝试的步骤状态 |
| 运输结果 | `localStorage` (transport_result_*) | 各尝试的运输结果 |
| 评分计算 | `calculateStudentScore()` (Day103) | 复用评分模型 |

页面不直接读取存储，通过 `teacherAnalysisService` 获取数据。

## 3. 页面结构

```
teacher/analysis
├── ExperimentOverview — 实验概览（人数、完成、成功、失败、平均分、平均耗时）
├── ScoreDistribution — 成绩分布（5个分数段的人数和百分比）
├── CategoryAverages — 分类平均分（4个一级指标的平均得分）
├── ErrorAnalysis — 错误分析（6个步骤的操作错误和规则检查失败次数）
├── StudentListView — 学生列表（姓名、实验次数、最高成绩、状态）
└── AnalysisEmpty — 空状态提示
```

## 4. 权限设计

- 路由保护：`AuthGuard` + `RoleGuard` 确保只有 `teacher` 或 `admin` 角色可访问
- `getRequiredRole('/teacher/*')` 返回 `'teacher'`，学生访问会被重定向到 `/403`
- 服务层 `validateTeacherAccess()` 二次校验角色

## 5. 数据分析内容

### 实验概览
- 实验总人数、完成数量、成功数量、失败数量
- 平均成绩、平均耗时

### 成绩分布
- 5个分数段：90-100、80-89、70-79、60-69、0-59
- 每段人数和百分比，柱状图展示

### 分类平均分
- 4个一级指标：实验过程质量(30%)、方案设计能力(30%)、运输安全性(25%)、学习过程表现(15%)
- 表格展示分类名、权重、平均分

### 错误分析
- 6个实验步骤的错误统计
- 操作错误次数（action=FAIL）和规则检查失败次数（action=CHECK, result=FAILED）

### 学生列表
- 学生名称、实验次数、最高成绩、完成状态
- 状态标签：已完成(绿)、进行中(橙)、未开始(灰)

## 6. 测试结果

```
Test Files: 111+ passed
Tests: 2421+ passed
```

新增测试覆盖：
- `teacherAnalysisService.test.ts`：权限校验（教师/学生/管理员）、空数据、学生聚合、成功/失败统计、分类平均分、错误分析
- `TeacherAnalysisPage.test.tsx`：数据展示、空状态、学生列表、成绩分布、分类平均分、错误分析、学生权限拒绝

## 7. 后续扩展方向

- 接入 Supabase 真实数据库查询
- 按班级筛选学生
- 按时间范围筛选
- 导出分析报告（Excel/PDF）
- 指标趋势分析（多次实验对比）
- 单学生详情钻取
