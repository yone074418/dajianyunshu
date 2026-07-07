# Day103 学生实验评分规则

## 1. 目标

基于 Day101 评价指标体系和 Day102 AHP 权重计算结果，建立学生实验评分计算模型，将实验过程数据转换为可量化的总分和明细。

## 2. 数据来源

| 指标 | 数据来源 | 说明 |
|------|----------|------|
| 操作步骤完成数 | attempt_steps | 统计 status=passed 的步骤数 |
| 各步骤平均耗时 | attempt_steps | 计算 passed 步骤的平均耗时 |
| 总错误次数 | operation_logs | action=FAIL 的次数 |
| 规则检查失败次数 | rule_check_results | is_success=false 的次数 |
| 提示使用次数 | operation_logs | action=VIEW, step=HINT 的次数 |
| 车辆配置通过率 | rule_check_results | step_number=2 的通过率 |
| 路线选择正确性 | transport_results | 是否选择正确路线（二值） |
| 路线规则检查通过率 | rule_check_results | step_number=3 的通过率 |
| 装车操作评分 | loading_score | 装车模块输出分数（0-100） |
| 绑扎加固通过率 | rule_check_results | step_number=5 的通过率 |
| 障碍通过情况 | transport_results | 是否到达目的地（二值） |
| 运输前复验通过率 | transport_precheck | 复验检查项通过率 |
| 运输失败次数 | transport_results | 运输失败的次数 |
| 最终运输结果 | transport_results | 是否成功到达（二值） |
| 总完成时间 | attempt_steps | 开始到完成的总耗时 |
| 重试次数 | operation_logs | action=RESET 的次数 |
| 修改次数 | operation_logs | action=UNDO 的次数 |

## 3. 指标评分规则

每个指标通过评分函数将原始数据转换为 0-100 分：

### 正向指标（值越高越好）
- **操作步骤完成数**：passed 步骤数 / 6 × 100
- **车辆配置通过率**：通过率 × 100
- **路线选择正确性**：正确=100，错误=0
- **路线规则检查通过率**：通过率 × 100
- **装车操作评分**：直接使用 0-100 分数
- **绑扎加固通过率**：通过率 × 100
- **障碍通过情况**：到达=100，未到达=0
- **运输前复验通过率**：通过率 × 100
- **最终运输结果**：成功=100，失败=0

### 反向指标（值越低越好）
- **各步骤平均耗时**：300秒内满分，3600秒以上为0
- **总错误次数**：0次=100，20次以上=0
- **规则检查失败次数**：0次=100，10次以上=0
- **提示使用次数**：0次=100，15次以上=0
- **运输失败次数**：0次=100，5次以上=0
- **总完成时间**：1800秒内满分，7200秒以上=0
- **重试次数**：0次=100，10次以上=0
- **修改次数**：0次=100，15次以上=0

## 4. 权重使用方式

权重来自 Day101 配置（`evaluation-weight.ts`），不从页面写死：

```
总分 = Σ (指标得分 × 指标权重 × 二级权重 × 一级权重)
```

权重层级：
1. 一级指标权重（4个，总和=1.0）
2. 二级指标权重（13个，各一级内总和=1.0）
3. 评分项权重（17个，各二级内总和=1.0）

## 5. 总分计算

```typescript
totalScore = Σ categoryScores[i].score

categoryScores[i].score = Σ items[j].contribution
items[j].contribution = normalizedScore × indexWeight × subCategoryWeight × categoryWeight
```

总分范围：0-100，经过 clamp 限制。

## 6. 异常处理

| 情况 | 错误码 | 说明 |
|------|--------|------|
| 无实验记录 | NO_DATA | attemptId 为空 |
| 日志缺失 | INCOMPLETE_DATA | steps/operationLogs/transportResult/ruleChecks 为空 |
| 权重不存在 | WEIGHT_NOT_FOUND | 指定版本不存在 |
| 权重配置无效 | INVALID_WEIGHT_CONFIG | 权重总和校验失败 |

## 7. 测试结果

```
Test Files: 109 passed (109)
Tests: 2384 passed (2384)
```

新增 86 个测试覆盖：
- **score-rule.test.ts** (33个)：所有17个评分规则的正确性、边界值、反向/正向指标
- **score-calculator.test.ts** (31个)：成功评分、评分结构、版本信息、边界值、异常处理、权重版本
- **score-version.test.ts** (22个)：规则版本、权重版本、版本兼容性

## 8. 后续 Day104 接口说明

Day104 可通过以下方式使用评分模块：

```typescript
import { calculateStudentScore } from '@/services/evaluation/score-calculator'
import type { ExperimentData, ScoreResult } from '@/types/scoring'

const data: ExperimentData = {
  attemptId: 'xxx',
  steps: [...],
  operationLogs: { errorCount: 0, ruleFailCount: 0, hintCount: 0, retryCount: 0, undoCount: 0 },
  transportResult: { reachedDestination: true, success: true, failureCount: 0 },
  ruleChecks: { vehiclePassRate: 1.0, routePassRate: 1.0, lashingPassRate: 1.0, precheckPassRate: 1.0 },
  loadingScore: 95,
  totalDurationSeconds: 1800,
}

const result = calculateStudentScore(data) as ScoreResult
// result.totalScore: 92
// result.items: [{ indexId, score, weight, contribution, reason }, ...]
// result.ruleVersion: 'score-v1.0'
// result.weightVersion: 'v1.0'
```

### 版本信息
- 评分规则版本：`score-v1.0`
- 权重配置版本：`v1.0`
- 支持不同权重版本通过 `calculateStudentScore(data, 'vX.Y')` 切换
