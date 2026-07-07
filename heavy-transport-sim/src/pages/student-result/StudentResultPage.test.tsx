import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import StudentResultPage from './StudentResultPage'

// Mock the auth store
vi.mock('../../stores/auth/useAuthStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: {
      id: 'student-1',
      email: 'student@test.com',
      role: 'student',
      name: '测试学生',
    },
    isAuthenticated: true,
  })),
}))

// Mock the result service
vi.mock('../../services/evaluation/resultService', async () => {
  const actual = await vi.importActual<
    typeof import('../../services/evaluation/resultService')
  >('../../services/evaluation/resultService')
  return {
    ...actual,
    getExperimentResult: vi.fn(),
  }
})

import { getExperimentResult } from '../../services/evaluation/resultService'
import type { ExperimentResultView } from '../../services/evaluation/resultService'

const mockGetExperimentResult = vi.mocked(getExperimentResult)

const mockResult: ExperimentResultView = {
  attempt: {
    id: 'test-1',
    userId: 'student-1',
    caseId: 'case-1',
    status: 'submitted',
    startedAt: '2026-07-07T09:00:00Z',
    updatedAt: '2026-07-07T10:00:00Z',
    isSubmitted: true,
    isReadonly: true,
    retrySequence: 0,
    version: 1,
  },
  scoreResult: {
    totalScore: 92,
    categoryScores: [
      {
        category: 'process_quality',
        categoryName: '实验过程质量',
        weight: 0.3,
        score: 28,
        items: [
          {
            indexId: 'proc_op_count',
            indexName: '操作步骤完成数',
            category: 'process_quality',
            subCategory: 'operation_normativity',
            rawScore: 100,
            normalizedScore: 100,
            indexWeight: 0.5,
            subCategoryWeight: 0.4,
            categoryWeight: 0.3,
            contribution: 6,
            reason: '六阶段操作步骤的完成数量',
          },
        ],
      },
      {
        category: 'scheme_design',
        categoryName: '方案设计能力',
        weight: 0.3,
        score: 27,
        items: [],
      },
      {
        category: 'transport_safety',
        categoryName: '运输安全性',
        weight: 0.25,
        score: 22,
        items: [],
      },
      {
        category: 'learning_performance',
        categoryName: '学习过程表现',
        weight: 0.15,
        score: 15,
        items: [],
      },
    ],
    items: [],
    ruleVersion: 'score-v1.0',
    weightVersion: 'v1.0',
    calculatedAt: '2026-07-07T10:00:00Z',
  },
  scoreError: null,
  performance: {
    totalDurationSeconds: 3600,
    formattedDuration: '1小时0分0秒',
    errorCount: 2,
    undoCount: 3,
    hintCount: 1,
    completedStages: 6,
    totalStages: 6,
  },
  transportSummary: {
    success: true,
    reachedDestination: true,
    routeId: 'route-a',
  },
}

describe('StudentResultPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading state initially', () => {
    mockGetExperimentResult.mockImplementation(() => {
      return mockResult
    })

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    // Initially shows loading, then renders result
    expect(screen.getByText('实验结果')).toBeDefined()
  })

  it('displays score summary with total score', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('score-summary')).toBeDefined()
    expect(screen.getByText('92')).toBeDefined()
    expect(screen.getByText('优秀')).toBeDefined()
  })

  it('displays transport summary', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('transport-summary')).toBeDefined()
    expect(screen.getByText('成功')).toBeDefined()
  })

  it('displays performance summary', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('performance-summary')).toBeDefined()
    expect(screen.getByText('1小时0分0秒')).toBeDefined()
    expect(screen.getByText('6/6')).toBeDefined()
  })

  it('displays score detail with categories', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('score-detail')).toBeDefined()
    expect(screen.getByText('实验过程质量')).toBeDefined()
    expect(screen.getByText('方案设计能力')).toBeDefined()
    expect(screen.getByText('运输安全性')).toBeDefined()
    expect(screen.getByText('学习过程表现')).toBeDefined()
  })

  it('displays suggestions', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('suggestions')).toBeDefined()
  })

  it('displays error state', () => {
    mockGetExperimentResult.mockReturnValue({ error: '无权查看此实验结果' })

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('无权查看此实验结果')).toBeDefined()
  })

  it('displays failure transport result', () => {
    const failureResult: ExperimentResultView = {
      ...mockResult,
      transportSummary: {
        success: false,
        reachedDestination: false,
        routeId: 'route-b',
        failureReason: '选择了错误路线',
        failureReasonCode: 'WRONG_ROUTE',
      },
    }
    mockGetExperimentResult.mockReturnValue(failureResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('失败')).toBeDefined()
    expect(screen.getByText('选择了错误路线')).toBeDefined()
  })

  it('displays version info', () => {
    mockGetExperimentResult.mockReturnValue(mockResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/score-v1\.0/)).toBeDefined()
    expect(screen.getByText(/v1\.0/)).toBeDefined()
  })

  it('shows score error when calculation fails', () => {
    const errorResult: ExperimentResultView = {
      ...mockResult,
      scoreResult: null,
      scoreError: '缺少步骤记录',
    }
    mockGetExperimentResult.mockReturnValue(errorResult)

    render(
      <MemoryRouter initialEntries={['/student/result/test-1']}>
        <Routes>
          <Route
            path="/student/result/:attemptId"
            element={<StudentResultPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/评分计算异常/)).toBeDefined()
    expect(screen.getByText(/缺少步骤记录/)).toBeDefined()
  })
})
