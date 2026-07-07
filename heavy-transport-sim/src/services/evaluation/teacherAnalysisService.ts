/**
 * 教师端分析服务
 *
 * Day105: 聚合学生实验数据，提供教师端分析视图
 */

import type { ScoreResult } from '../../types/scoring'
import { calculateStudentScore } from './score-calculator'
import type { ExperimentAttempt } from '../../types/experiment-completion'

// ─── 分析数据类型 ──────────────────────────────────────────────────────────

export interface StudentSummary {
  userId: string
  userName: string
  attemptCount: number
  bestScore: number
  latestAttemptAt: string
  status: 'completed' | 'in_progress' | 'not_started'
}

export interface ExperimentOverview {
  totalStudents: number
  completedCount: number
  successCount: number
  failureCount: number
  averageScore: number
  averageDurationSeconds: number
  formattedAverageDuration: string
}

export interface ScoreDistribution {
  range: string
  count: number
  percentage: number
}

export interface ErrorAnalysis {
  step: string
  stepName: string
  errorCount: number
  failCount: number
}

export interface CategoryAverage {
  category: string
  categoryName: string
  averageScore: number
  weight: number
}

export interface TeacherAnalysisData {
  overview: ExperimentOverview
  students: StudentSummary[]
  scoreDistribution: ScoreDistribution[]
  categoryAverages: CategoryAverage[]
  errorAnalysis: ErrorAnalysis[]
}

// ─── 数据获取 ──────────────────────────────────────────────────────────────

function getAllAttempts(): ExperimentAttempt[] {
  const attempts: ExperimentAttempt[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith('experiment_attempt_')) {
      try {
        const raw = localStorage.getItem(key)
        if (raw) {
          attempts.push(JSON.parse(raw) as ExperimentAttempt)
        }
      } catch {
        // skip invalid entries
      }
    }
  }
  return attempts
}

function getAttemptLogs(attemptId: string): Array<{
  action: string
  step?: string
  result?: string
  timestamp: string
}> {
  try {
    const raw = localStorage.getItem(`operation_logs_${attemptId}`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function getAttemptSteps(
  attemptId: string,
): Array<{ stageId: string; status: string; durationSeconds?: number }> {
  try {
    const raw = localStorage.getItem(`attempt_steps_${attemptId}`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function getTransportResult(
  attemptId: string,
): { status?: string; reachedDestination?: boolean } | null {
  try {
    const raw = localStorage.getItem(`transport_result_${attemptId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function computeScoreForAttempt(attemptId: string): ScoreResult | null {
  const steps = getAttemptSteps(attemptId)
  const logs = getAttemptLogs(attemptId)
  const transport = getTransportResult(attemptId)

  if (!steps.length && !logs.length && !transport) return null

  const operationLogs = {
    errorCount: logs.filter((l) => l.action === 'FAIL').length,
    ruleFailCount: logs.filter(
      (l) => l.action === 'CHECK' && l.result === 'FAILED',
    ).length,
    hintCount: logs.filter((l) => l.action === 'VIEW' && l.step === 'HINT')
      .length,
    retryCount: logs.filter((l) => l.action === 'RESET').length,
    undoCount: logs.filter((l) => l.action === 'UNDO').length,
  }

  const timestamps = logs
    .map((l) => new Date(l.timestamp).getTime())
    .filter((t) => !isNaN(t))
  const totalDurationSeconds =
    timestamps.length >= 2
      ? Math.round((Math.max(...timestamps) - Math.min(...timestamps)) / 1000)
      : 0

  const ruleChecks = {
    vehiclePassRate: calculatePassRate(logs, 2),
    routePassRate: calculatePassRate(logs, 3),
    lashingPassRate: calculatePassRate(logs, 5),
    precheckPassRate: calculatePassRate(logs, 6),
  }

  const experimentData = {
    attemptId,
    steps: steps.map((s) => ({
      stageId: s.stageId,
      status:
        s.status === 'passed'
          ? ('passed' as const)
          : s.status === 'failed'
            ? ('failed' as const)
            : ('skipped' as const),
      durationSeconds: s.durationSeconds ?? 0,
    })),
    operationLogs,
    transportResult: {
      reachedDestination: transport?.reachedDestination ?? false,
      success: transport?.status === 'success',
      failureCount: 0,
    },
    ruleChecks,
    loadingScore: 0,
    totalDurationSeconds,
  }

  const result = calculateStudentScore(experimentData)
  if ('error' in result) return null
  return result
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

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (minutes < 60) return `${minutes}分${secs}秒`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}小时${mins}分${secs}秒`
}

// ─── 核心分析函数 ──────────────────────────────────────────────────────────

const STEP_NAMES: Record<string, string> = {
  VEHICLE_SELECTION: '车辆选择',
  ROUTE_SURVEY: '路线勘测',
  VEHICLE_GROUP: '车组确定',
  CARGO_LOADING: '货物装车',
  LASHING: '绑扎加固',
  TRANSPORT: '货物运输',
}

export function getTeacherAnalysisData(): TeacherAnalysisData {
  const attempts = getAllAttempts()

  // 学生列表（按 userId 去重，取最新尝试）
  const studentMap = new Map<
    string,
    {
      attempts: ExperimentAttempt[]
      bestScore: number
      latestAt: string
    }
  >()

  const scores: number[] = []
  let totalDuration = 0
  let durationCount = 0
  let successCount = 0
  let failureCount = 0

  for (const attempt of attempts) {
    const existing = studentMap.get(attempt.userId)
    if (existing) {
      existing.attempts.push(attempt)
      if (attempt.updatedAt > existing.latestAt) {
        existing.latestAt = attempt.updatedAt
      }
    } else {
      studentMap.set(attempt.userId, {
        attempts: [attempt],
        bestScore: 0,
        latestAt: attempt.updatedAt,
      })
    }

    // 计算评分
    const scoreResult = computeScoreForAttempt(attempt.id)
    if (scoreResult) {
      scores.push(scoreResult.totalScore)
      const student = studentMap.get(attempt.userId)!
      if (scoreResult.totalScore > student.bestScore) {
        student.bestScore = scoreResult.totalScore
      }
    }

    // 运输结果统计
    const transport = getTransportResult(attempt.id)
    if (transport?.status === 'success') successCount++
    else if (transport?.status === 'failed') failureCount++

    // 耗时统计
    const logs = getAttemptLogs(attempt.id)
    const timestamps = logs
      .map((l) => new Date(l.timestamp).getTime())
      .filter((t) => !isNaN(t))
    if (timestamps.length >= 2) {
      totalDuration += Math.round(
        (Math.max(...timestamps) - Math.min(...timestamps)) / 1000,
      )
      durationCount++
    }
  }

  // 构建学生列表
  const students: StudentSummary[] = Array.from(studentMap.entries()).map(
    ([userId, data]) => ({
      userId,
      userName: `学生${userId.slice(-4)}`,
      attemptCount: data.attempts.length,
      bestScore: data.bestScore,
      latestAttemptAt: data.latestAt,
      status:
        data.attempts.length > 0
          ? data.attempts.some((a) => a.isSubmitted)
            ? ('completed' as const)
            : ('in_progress' as const)
          : ('not_started' as const),
    }),
  )

  // 概览
  const averageScore =
    scores.length > 0
      ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
      : 0

  const overview: ExperimentOverview = {
    totalStudents: studentMap.size,
    completedCount: students.filter((s) => s.status === 'completed').length,
    successCount,
    failureCount,
    averageScore,
    averageDurationSeconds:
      durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
    formattedAverageDuration:
      durationCount > 0
        ? formatDuration(Math.round(totalDuration / durationCount))
        : '0秒',
  }

  // 成绩分布
  const distribution: ScoreDistribution[] = [
    { range: '90-100', count: 0, percentage: 0 },
    { range: '80-89', count: 0, percentage: 0 },
    { range: '70-79', count: 0, percentage: 0 },
    { range: '60-69', count: 0, percentage: 0 },
    { range: '0-59', count: 0, percentage: 0 },
  ]
  for (const score of scores) {
    if (score >= 90) distribution[0].count++
    else if (score >= 80) distribution[1].count++
    else if (score >= 70) distribution[2].count++
    else if (score >= 60) distribution[3].count++
    else distribution[4].count++
  }
  for (const d of distribution) {
    d.percentage =
      scores.length > 0 ? Math.round((d.count / scores.length) * 100) : 0
  }

  // 分类平均分
  const categoryScores: Record<string, number[]> = {
    process_quality: [],
    scheme_design: [],
    transport_safety: [],
    learning_performance: [],
  }
  const categoryWeights: Record<string, number> = {}
  const categoryNames: Record<string, string> = {}

  for (const attempt of attempts) {
    const scoreResult = computeScoreForAttempt(attempt.id)
    if (scoreResult) {
      for (const cat of scoreResult.categoryScores) {
        categoryScores[cat.category]?.push(cat.score)
        categoryWeights[cat.category] = cat.weight
        categoryNames[cat.category] = cat.categoryName
      }
    }
  }

  const categoryAverages: CategoryAverage[] = Object.entries(
    categoryScores,
  ).map(([cat, vals]) => ({
    category: cat,
    categoryName: categoryNames[cat] ?? cat,
    averageScore:
      vals.length > 0
        ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length)
        : 0,
    weight: categoryWeights[cat] ?? 0,
  }))

  // 错误分析
  const errorSteps = [
    'VEHICLE_SELECTION',
    'ROUTE_SURVEY',
    'VEHICLE_GROUP',
    'CARGO_LOADING',
    'LASHING',
    'TRANSPORT',
  ]
  const errorAnalysis: ErrorAnalysis[] = errorSteps.map((step) => {
    let errorCount = 0
    let failCount = 0
    for (const attempt of attempts) {
      const logs = getAttemptLogs(attempt.id)
      errorCount += logs.filter(
        (l) => l.action === 'FAIL' && l.step === step,
      ).length
      failCount += logs.filter(
        (l) => l.action === 'CHECK' && l.step === step && l.result === 'FAILED',
      ).length
    }
    return {
      step,
      stepName: STEP_NAMES[step] ?? step,
      errorCount,
      failCount,
    }
  })

  return {
    overview,
    students,
    scoreDistribution: distribution,
    categoryAverages,
    errorAnalysis,
  }
}

// ─── 权限校验 ──────────────────────────────────────────────────────────────

export function validateTeacherAccess(userRole: string): {
  allowed: boolean
  error?: string
} {
  if (userRole === 'teacher' || userRole === 'admin') {
    return { allowed: true }
  }
  return { allowed: false, error: '无权访问教师分析页面' }
}
