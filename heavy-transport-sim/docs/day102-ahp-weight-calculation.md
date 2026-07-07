# Day102 AHP 权重计算

## 1. 目标

实现层次分析法（AHP）权重计算模块，基于 Day101 的评价指标体系，通过判断矩阵计算权重，并进行一致性检验。

## 2. AHP 流程

```
建立指标层级（Day101）
↓
构造判断矩阵（专家评分）
↓
几何平均法计算权重向量
↓
计算最大特征值 λmax
↓
计算一致性指标 CI = (λmax - n) / (n - 1)
↓
计算一致性比率 CR = CI / RI
↓
判断 CR < 0.1 → 通过
```

## 3. 判断矩阵设计

一级指标判断矩阵（4×4）：

|  | 过程质量 | 方案设计 | 运输安全 | 学习表现 |
|--|---------|---------|---------|---------|
| 过程质量 | 1 | 1 | 1 | 2 |
| 方案设计 | 1 | 1 | 1 | 2 |
| 运输安全 | 1 | 1 | 1 | 2 |
| 学习表现 | 0.5 | 0.5 | 0.5 | 1 |

矩阵满足正互反性：aij × aji = 1

## 4. 权重计算方法

采用**几何平均法**：

1. 计算每行元素的几何平均值：gi = (∏j aij)^(1/n)
2. 归一化：wi = gi / Σgi

优点：计算简单，结果稳定，适合中小规模矩阵。

## 5. 一致性检验

### CI 计算

CI = (λmax - n) / (n - 1)

- λmax：最大特征值，通过 Aw/w 的平均值近似
- n：矩阵阶数

### CR 计算

CR = CI / RI

RI（随机一致性指标）：

| n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| RI | 0 | 0 | 0.58 | 0.90 | 1.12 | 1.24 | 1.32 | 1.41 | 1.45 | 1.49 |

### 判断标准

- CR < 0.1：一致性通过
- CR ≥ 0.1：矩阵需要调整

## 6. 计算结果

一级指标 AHP 结果：

- 权重向量：[0.286, 0.286, 0.286, 143]
- λmax ≈ 4.0
- CI ≈ 0.0
- CR ≈ 0.0 < 0.1 → **通过**

多层级组合权重：

- 组合权重总和 = 1.0
- 每个二级指标获得唯一的组合权重

## 7. 测试结果

```
Test Files: 106 passed (106)
Tests: 2306 passed (2306)
```

新增 22 个 AHP 测试覆盖：
- 权重计算（几何平均、归一化、空矩阵）
- λmax 计算（一致/不一致矩阵）
- CI/CR 计算
- RI 表查询
- 矩阵验证（空、非方阵、非互反、对角线错误）
- 完整 AHP 流程（一致通过、不一致失败、非法拒绝）
- 多层级组合权重

## 8. 异常处理

| 情况 | 处理 |
|------|------|
| 空矩阵 | 抛出 INVALID_MATRIX 错误 |
| 非方阵 | 验证失败，返回错误列表 |
| 非互反矩阵 | 验证失败，返回错误列表 |
| CR ≥ 0.1 | 返回 isConsistent = false，不自动修改矩阵 |

## 9. 后续 Day103 接口说明

Day103 可通过以下方式使用 AHP 模块：

```ts
import { performAHP, performMultiLevelAHP } from '@/services/evaluation/ahp/ahpCalculator'
import { criteriaJudgmentMatrix, allIndicatorMatrices } from '@/config/ahp-matrix'

// 单层级
const result = performAHP(criteriaJudgmentMatrix)
// result.weights = [0.286, 0.286, 0.286, 0.143]
// result.isConsistent = true

// 多层级组合
const combined = performMultiLevelAHP(criteriaJudgmentMatrix, allIndicatorMatrices)
// combined.combinedWeights = { '操作规范性': 0.12, '路线选择': 0.09, ... }
```
