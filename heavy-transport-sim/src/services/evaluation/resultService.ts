/**
 * 实验结果服务
 *
 * Day104: 连接 Day103 评分模型与页面展示
 * 提供实验结果数据获取、评分计算、权限校验
 */

import type { ExperimentData, ScoreResult } from '../../types/scoring'
import { calculateStudentScore } from './score-calculator'
import type { ExperimentAttempt } from '../../types/experiment-completion'

// ─── 实验结果数据 ──────────────────────────────────────────────────────────

export interface ExperimentResultView {
  /** 实验尝试信息 */
  attempt: ExperimentAttempt
  /** 评分结果 */
  scoreResult: ScoreResult | null
  /** 评分错误 */
  scoreError: string | null
  /** 实验表现摘要 */
  performance: PerformanceSummary
  /** 运输结果摘要 */
  transportSummary: TransportSummary
}

export interface PerformanceSummary {
  /** 总耗时（秒） */
  totalDurationSeconds: number
  /** 格式化耗时 */
  formattedDuration: string
  /** 错误次数 */
  errorCount: number
  /** 修改次数 */
  undoCount: number
  /** 提示使用次数 */
  hintCount: number
  /** 完成阶段数 */
  completedStages: number
  /** 总阶段数 */
  totalStages: number
}

export interface TransportSummary {
  /** 运输是否成功 */
  success: boolean
  /** 是否到达目的地 */
  reachedDestination: boolean
  /** 路线 ID */
  routeId: string
  /** 失败原因 */
  failureReason?: string
  /** 失败原因代码 */
  failureReasonCode?: string
}

// ─── 数据获取 ──────────────────────────────────────────────────────────────

/** 从 localStorage 获取实验数据（模拟，后续替换为 Supabase） */
function getAttemptFromStorage(attemptId: string): ExperimentAttempt | null {
  try {
    const key = `experiment_attempt_${attemptId}`
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as ExperimentAttempt
  } catch {
    return null
  }
}

/** 从操作日志聚合实验数据 */
function aggregateExperimentData(attemptId: string): ExperimentData | null {
  try {
    // 获取步骤数据
    const stepsKey = `attempt_steps_${attemptId}`
    const stepsRaw = localStorage.getItem(stepsKey)
    const steps = stepsRaw ? JSON.parse(stepsRaw) : []

    // 获取操作日志
    const logsKey = `operation_logs_${attemptId}`
    const logsRaw = localStorage.getItem(logsKey)
    const logs = logsRaw ? JSON.parse(logsRaw) : []

    // 获取运输结果
    const transportKey = `transport_result_${attemptId}`
    const transportRaw = localStorage.getItem(transportKey)
    const transport = transportRaw ? JSON.parse(transportRaw) : null

    if (!steps.length && !logs.length && !transport) {
      return null
    }

    // 聚合操作日志
    const operationLogs = {
      errorCount: logs.filter((l: { action: string }) => l.action === 'FAIL')
        .length,
      ruleFailCount: logs.filter(
        (l: { action: string; result: string }) =>
          l.action === 'CHECK' && l.result === 'FAILED',
      ).length,
      hintCount: logs.filter(
        (l: { action: string; step: string }) =>
          l.action === 'VIEW' && l.step === 'HINT',
      ).length,
      retryCount: logs.filter((l: { action: string }) => l.action === 'RESET')
        .length,
      undoCount: logs.filter((l: { action: string }) => l.action === 'UNDO')
        .length,
    }

    // 计算总耗时
    const timestamps = logs
      .map((l: { timestamp: string }) => new Date(l.timestamp).getTime())
      .filter((t: number) => !isNaN(t))
    const totalDurationSeconds =
      timestamps.length >= 2
        ? Math.round((Math.max(...timestamps) - Math.min(...timestamps)) / 1000)
        : 0

    // 聚合规则检查
    const ruleChecks = {
      vehiclePassRate: calculatePassRate(logs, 2),
      routePassRate: calculatePassRate(logs, 3),
      lashingPassRate: calculatePassRate(logs, 5),
      precheckPassRate: calculatePassRate(logs, 6),
    }

    return {
      attemptId,
      steps: steps.map(
        (s: { stageId: string; status: string; durationSeconds?: number }) => ({
          stageId: s.stageId,
          status:
            s.status === 'passed'
              ? 'passed'
              : s.status === 'failed'
                ? 'failed'
                : 'skipped',
          durationSeconds: s.durationSeconds ?? 0,
        }),
      ),
      operationLogs,
      transportResult: {
        reachedDestination: transport?.reachedDestination ?? false,
        success: transport?.status === 'success',
        failureCount: transport?.failureCount ?? 0,
      },
      ruleChecks,
      loadingScore: transport?.loadingScore ?? 0,
      totalDurationSeconds,
    }
  } catch {
    return null
  }
}

function calculatePassRate(
  logs: Array<{ action: string; step?: string; result?: string }>,
  stepNumber: number,
): number {
  const relevant = logs.filter(
    (l) => l.action === 'CHECK' && l.step === `step_${stepNumber}`,
  )
  if (relevant.length === 0) return 0
  const passed = relevant.filter((l) => l.result === 'SUCCESS').length
  return passed / relevant.length
}

// ─── 格式化 ────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (minutes < 60) return `${minutes}分${secs}秒`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}小时${mins}分${secs}秒`
}

// ─── 成绩等级 ──────────────────────────────────────────────────────────────

export type ScoreGrade = '优秀' | '良好' | '中等' | '及格' | '不及格'

export function getScoreGrade(score: number): ScoreGrade {
  if (score >= 90) return '优秀'
  if (score >= 80) return '良好'
  if (score >= 70) return '中等'
  if (score >= 60) return '及格'
  return '不及格'
}

export function getGradeColor(grade: ScoreGrade): string {
  switch (grade) {
    case '优秀':
      return '#4CAF50'
    case '良好':
      return '#8BC34A'
    case '中等':
      return '#FF9800'
    case '及格':
      return '#FF5722'
    case '不及格':
      return '#F44336'
  }
}

// ─── 改进建议 ──────────────────────────────────────────────────────────────

export function generateSuggestions(scoreResult: ScoreResult): string[] {
  const suggestions: string[] = []

  for (const cat of scoreResult.categoryScores) {
    if (cat.score < cat.weight * 100 * 0.6) {
      suggestions.push(`${cat.categoryName}得分较低，建议加强相关操作练习`)
    }
  }

  for (const item of scoreResult.items) {
    if (item.normalizedScore < 50) {
      suggestions.push(
        `${item.indexName}得分较低（${item.normalizedScore}分），${item.reason}`,
      )
    }
  }

  if (suggestions.length === 0) {
    suggestions.push('整体表现良好，继续保持')
  }

  return suggestions.slice(0, 5)
}

// ─── 权限校验 ──────────────────────────────────────────────────────────────

export function validateResultAccess(
  attemptId: string,
  userId: string,
): { allowed: boolean; error?: string } {
  const attempt = getAttemptFromStorage(attemptId)

  if (!attempt) {
    return { allowed: false, error: '实验尝试不存在' }
  }

  if (attempt.userId !== userId) {
    return { allowed: false, error: '无权查看此实验结果' }
  }

  return { allowed: true }
}

// ─── 获取实验结果 ──────────────────────────────────────────────────────────

export function getExperimentResult(
  attemptId: string,
  userId: string,
): ExperimentResultView | { error: string } {
  // 权限校验
  const access = validateResultAccess(attemptId, userId)
  if (!access.allowed) {
    return { error: access.error! }
  }

  const attempt = getAttemptFromStorage(attemptId)
  if (!attempt) {
    return { error: '实验尝试不存在' }
  }

  // 获取实验数据并计算评分
  const experimentData = aggregateExperimentData(attemptId)
  let scoreResult: ScoreResult | null = null
  let scoreError: string | null = null

  if (experimentData) {
    const result = calculateStudentScore(experimentData)
    if ('error' in result) {
      scoreError = result.message
    } else {
      scoreResult = result
    }
  } else {
    scoreError = '暂无实验数据'
  }

  // 构建性能摘要
  const performance: PerformanceSummary = {
    totalDurationSeconds: experimentData?.totalDurationSeconds ?? 0,
    formattedDuration: formatDuration(
      experimentData?.totalDurationSeconds ?? 0,
    ),
    errorCount: experimentData?.operationLogs.errorCount ?? 0,
    undoCount: experimentData?.operationLogs.undoCount ?? 0,
    hintCount: experimentData?.operationLogs.hintCount ?? 0,
    completedStages:
      experimentData?.steps.filter((s) => s.status === 'passed').length ?? 0,
    totalStages: experimentData?.steps.length ?? 6,
  }

  // 构建运输结果摘要
  const transportSummary: TransportSummary = {
    success: experimentData?.transportResult.success ?? false,
    reachedDestination:
      experimentData?.transportResult.reachedDestination ?? false,
    routeId: 'default-route',
    failureReason:
      attempt.transportResultType === 'wrong_route_failure'
        ? '选择了错误路线'
        : undefined,
    failureReasonCode:
      attempt.transportResultType === 'wrong_route_failure'
        ? 'WRONG_ROUTE'
        : undefined,
  }

  return {
    attempt,
    scoreResult,
    scoreError,
    performance,
    transportSummary,
  }
}
