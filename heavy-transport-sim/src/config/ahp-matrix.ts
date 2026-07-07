/**
 * AHP 判断矩阵配置
 *
 * 基于论文评价指标体系构建的判断矩阵
 * 矩阵值基于专家评分法确定
 */

import type { JudgmentMatrix } from '../types/ahp'

// ─── 一级指标判断矩阵 ──────────────────────────────────────────────────────
// 准则：实验过程质量(0.30) : 方案设计能力(0.30) : 运输安全性(0.25) : 学习过程表现(0.15)

export const criteriaJudgmentMatrix: JudgmentMatrix = {
  name: '一级指标判断矩阵',
  criteria: ['实验过程质量', '方案设计能力', '运输安全性', '学习过程表现'],
  matrix: [
    //           过程  方案  安全  学习
    /* 过程 */ [1, 1, 1, 2],
    /* 方案 */ [1, 1, 1, 2],
    /* 安全 */ [1, 1, 1, 2],
    /* 学习 */ [0.5, 0.5, 0.5, 1],
  ],
}

// ─── 二级指标判断矩阵 ──────────────────────────────────────────────────────

// 实验过程质量：操作规范性 : 错误次数 : 提示使用
export const processQualityMatrix: JudgmentMatrix = {
  name: '实验过程质量子指标',
  criteria: ['操作规范性', '错误次数', '提示使用'],
  matrix: [
    //           规范  错误  提示
    /* 规范 */ [1, 1, 2],
    /* 错误 */ [1, 1, 1],
    /* 提示 */ [0.5, 1, 1],
  ],
}

// 方案设计能力：车辆选择 : 路线选择 : 装车正确性 : 绑扎质量
export const schemeDesignMatrix: JudgmentMatrix = {
  name: '方案设计能力子指标',
  criteria: ['车辆选择', '路线选择', '装车正确性', '绑扎质量'],
  matrix: [
    //           车辆  路线  装车  绑扎
    /* 车辆 */ [1, 1, 1, 1],
    /* 路线 */ [1, 1, 1, 1],
    /* 装车 */ [1, 1, 1, 1],
    /* 绑扎 */ [1, 1, 1, 1],
  ],
}

// 运输安全性：障碍处理 : 风险管理 : 运输结果
export const transportSafetyMatrix: JudgmentMatrix = {
  name: '运输安全性子指标',
  criteria: ['障碍处理', '风险管理', '运输结果'],
  matrix: [
    //           障碍  风险  结果
    /* 障碍 */ [1, 1, 1],
    /* 风险 */ [1, 1, 1],
    /* 结果 */ [1, 1, 1],
  ],
}

// 学习过程表现：完成时间 : 重试次数 : 修改次数
export const learningPerformanceMatrix: JudgmentMatrix = {
  name: '学习过程表现子指标',
  criteria: ['完成时间', '重试次数', '修改次数'],
  matrix: [
    //           时间  重试  修改
    /* 时间 */ [1, 1, 1],
    /* 重试 */ [1, 1, 1],
    /* 修改 */ [1, 1, 1],
  ],
}

// ─── 全部二级矩阵 ──────────────────────────────────────────────────────────

export const allIndicatorMatrices: JudgmentMatrix[] = [
  processQualityMatrix,
  schemeDesignMatrix,
  transportSafetyMatrix,
  learningPerformanceMatrix,
]

// ─── 测试用矩阵 ────────────────────────────────────────────────────────────

/** 一致性良好的测试矩阵（CR < 0.1） */
export const testConsistentMatrix: JudgmentMatrix = {
  name: '一致性良好测试矩阵',
  criteria: ['A', 'B', 'C'],
  matrix: [
    [1, 3, 5],
    [1 / 3, 1, 2],
    [1 / 5, 0.5, 1],
  ],
}

/** 一致性差的测试矩阵（CR >= 0.1） */
export const testInconsistentMatrix: JudgmentMatrix = {
  name: '一致性差测试矩阵',
  criteria: ['A', 'B', 'C'],
  matrix: [
    [1, 9, 9],
    [1 / 9, 1, 1 / 9],
    [1 / 9, 9, 1],
  ],
}
