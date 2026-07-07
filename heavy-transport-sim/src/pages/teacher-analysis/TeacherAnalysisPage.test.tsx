import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import TeacherAnalysisPage from './TeacherAnalysisPage'

// Mock auth store — teacher by default
const mockUser: {
  id: string
  email: string
  role: 'teacher' | 'student'
  name: string
} = {
  id: 'teacher-1',
  email: 'teacher@test.com',
  role: 'teacher',
  name: '测试教师',
}
vi.mock('../../stores/auth/useAuthStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: mockUser,
    isAuthenticated: true,
  })),
}))

// Mock teacher analysis service
vi.mock('../../services/evaluation/teacherAnalysisService', async () => {
  const actual = await vi.importActual<
    typeof import('../../services/evaluation/teacherAnalysisService')
  >('../../services/evaluation/teacherAnalysisService')
  return {
    ...actual,
    getTeacherAnalysisData: vi.fn(),
  }
})

import { getTeacherAnalysisData } from '../../services/evaluation/teacherAnalysisService'
import type { TeacherAnalysisData } from '../../services/evaluation/teacherAnalysisService'

const mockGetData = vi.mocked(getTeacherAnalysisData)

const mockAnalysisData: TeacherAnalysisData = {
  overview: {
    totalStudents: 3,
    completedCount: 2,
    successCount: 1,
    failureCount: 1,
    averageScore: 78,
    averageDurationSeconds: 3600,
    formattedAverageDuration: '1小时0分0秒',
  },
  students: [
    {
      userId: 'student-1',
      userName: '学生0001',
      attemptCount: 2,
      bestScore: 92,
      latestAttemptAt: '2026-07-07T10:00:00Z',
      status: 'completed',
    },
    {
      userId: 'student-2',
      userName: '学生0002',
      attemptCount: 1,
      bestScore: 65,
      latestAttemptAt: '2026-07-07T09:30:00Z',
      status: 'completed',
    },
    {
      userId: 'student-3',
      userName: '学生0003',
      attemptCount: 0,
      bestScore: 0,
      latestAttemptAt: '2026-07-07T08:00:00Z',
      status: 'not_started',
    },
  ],
  scoreDistribution: [
    { range: '90-100', count: 1, percentage: 50 },
    { range: '80-89', count: 0, percentage: 0 },
    { range: '70-79', count: 0, percentage: 0 },
    { range: '60-69', count: 1, percentage: 50 },
    { range: '0-59', count: 0, percentage: 0 },
  ],
  categoryAverages: [
    {
      category: 'process_quality',
      categoryName: '实验过程质量',
      averageScore: 25,
      weight: 0.3,
    },
    {
      category: 'scheme_design',
      categoryName: '方案设计能力',
      averageScore: 22,
      weight: 0.3,
    },
    {
      category: 'transport_safety',
      categoryName: '运输安全性',
      averageScore: 18,
      weight: 0.25,
    },
    {
      category: 'learning_performance',
      categoryName: '学习过程表现',
      averageScore: 13,
      weight: 0.15,
    },
  ],
  errorAnalysis: [
    {
      step: 'VEHICLE_SELECTION',
      stepName: '车辆选择',
      errorCount: 3,
      failCount: 1,
    },
    { step: 'ROUTE_SURVEY', stepName: '路线勘测', errorCount: 5, failCount: 2 },
    {
      step: 'VEHICLE_GROUP',
      stepName: '车组确定',
      errorCount: 0,
      failCount: 0,
    },
    {
      step: 'CARGO_LOADING',
      stepName: '货物装车',
      errorCount: 1,
      failCount: 0,
    },
    { step: 'LASHING', stepName: '绑扎加固', errorCount: 0, failCount: 1 },
    { step: 'TRANSPORT', stepName: '货物运输', errorCount: 2, failCount: 0 },
  ],
}

describe('TeacherAnalysisPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays analysis data for teacher', () => {
    mockGetData.mockReturnValue(mockAnalysisData)

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('教师实验分析')).toBeDefined()
    expect(screen.getByTestId('experiment-overview')).toBeDefined()
    expect(screen.getByText('实验总人数')).toBeDefined()
    expect(screen.getByText('平均成绩')).toBeDefined()
  })

  it('shows empty state when no data', () => {
    mockGetData.mockReturnValue({
      overview: {
        totalStudents: 0,
        completedCount: 0,
        successCount: 0,
        failureCount: 0,
        averageScore: 0,
        averageDurationSeconds: 0,
        formattedAverageDuration: '0秒',
      },
      students: [],
      scoreDistribution: [
        { range: '90-100', count: 0, percentage: 0 },
        { range: '80-89', count: 0, percentage: 0 },
        { range: '70-79', count: 0, percentage: 0 },
        { range: '60-69', count: 0, percentage: 0 },
        { range: '0-59', count: 0, percentage: 0 },
      ],
      categoryAverages: [],
      errorAnalysis: [],
    })

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('analysis-empty')).toBeDefined()
    expect(screen.getByText('暂无实验数据')).toBeDefined()
  })

  it('displays student list', () => {
    mockGetData.mockReturnValue(mockAnalysisData)

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('student-list')).toBeDefined()
    expect(screen.getByText('学生0001')).toBeDefined()
    expect(screen.getByText('学生0002')).toBeDefined()
  })

  it('displays score distribution', () => {
    mockGetData.mockReturnValue(mockAnalysisData)

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('score-distribution')).toBeDefined()
    expect(screen.getByTestId('bar-90-100')).toBeDefined()
  })

  it('displays category averages', () => {
    mockGetData.mockReturnValue(mockAnalysisData)

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('category-averages')).toBeDefined()
    expect(screen.getByText('实验过程质量')).toBeDefined()
  })

  it('displays error analysis', () => {
    mockGetData.mockReturnValue(mockAnalysisData)

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('error-analysis')).toBeDefined()
    expect(screen.getByText('车辆选择')).toBeDefined()
    expect(screen.getByText('路线勘测')).toBeDefined()
  })

  it('shows access denied for student role', () => {
    // Override mock to return student
    mockUser.role = 'student'

    render(
      <MemoryRouter initialEntries={['/teacher/analysis']}>
        <Routes>
          <Route path="/teacher/analysis" element={<TeacherAnalysisPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('无权访问教师分析页面')).toBeDefined()

    // Reset
    mockUser.role = 'teacher'
  })
})
