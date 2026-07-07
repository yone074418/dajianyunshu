/**
 * 教师端实验分析页面
 *
 * Day105: 展示学生实验概览、成绩分析、错误分析
 */

import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth/useAuthStore'
import {
  getTeacherAnalysisData,
  validateTeacherAccess,
  type TeacherAnalysisData,
  type ExperimentOverview,
  type StudentSummary,
  type ScoreDistribution,
  type ErrorAnalysis,
  type CategoryAverage,
} from '../../services/evaluation/teacherAnalysisService'

// ─── 主页面 ────────────────────────────────────────────────────────────────

export default function TeacherAnalysisPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const accessCheck = useMemo(() => {
    if (!user) return { allowed: false, error: '未登录' }
    return validateTeacherAccess(user.role)
  }, [user])

  const analysisData = useMemo((): TeacherAnalysisData | null => {
    if (!accessCheck.allowed) return null
    return getTeacherAnalysisData()
  }, [accessCheck.allowed])

  if (!accessCheck.allowed) {
    return (
      <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
        <h1>教师实验分析</h1>
        <div
          style={{
            padding: '16px',
            backgroundColor: '#FFEBEE',
            border: '1px solid #F44336',
            borderRadius: '8px',
            color: '#C62828',
          }}
        >
          <p style={{ margin: 0 }}>{accessCheck.error}</p>
        </div>
        <button
          onClick={() => navigate('/teacher')}
          style={{
            marginTop: '16px',
            padding: '10px 20px',
            backgroundColor: '#607D8B',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          返回教师首页
        </button>
      </div>
    )
  }

  if (!analysisData) {
    return (
      <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
        <h1>教师实验分析</h1>
        <p>正在加载分析数据...</p>
      </div>
    )
  }

  const hasData = analysisData.overview.totalStudents > 0

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <h1 style={{ margin: 0 }}>教师实验分析</h1>
        <button
          onClick={() => navigate('/teacher')}
          style={{
            padding: '8px 16px',
            backgroundColor: '#607D8B',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          返回教师首页
        </button>
      </div>

      {!hasData ? (
        <AnalysisEmpty />
      ) : (
        <>
          <ExperimentOverviewView overview={analysisData.overview} />
          <ScoreDistributionView
            distribution={analysisData.scoreDistribution}
          />
          <CategoryAveragesView categories={analysisData.categoryAverages} />
          <ErrorAnalysisView errors={analysisData.errorAnalysis} />
          <StudentListView students={analysisData.students} />
        </>
      )}
    </div>
  )
}

// ─── 空状态 ────────────────────────────────────────────────────────────────

function AnalysisEmpty() {
  return (
    <div
      data-testid="analysis-empty"
      style={{
        padding: '48px',
        textAlign: 'center',
        backgroundColor: '#f9f9f9',
        borderRadius: '8px',
        border: '1px solid #ddd',
      }}
    >
      <p style={{ fontSize: '18px', color: '#666', margin: 0 }}>暂无实验数据</p>
      <p style={{ fontSize: '14px', color: '#999', marginTop: '8px' }}>
        学生完成实验后，分析数据将在此展示
      </p>
    </div>
  )
}

// ─── 实验概览 ──────────────────────────────────────────────────────────────

function ExperimentOverviewView({
  overview,
}: {
  overview: ExperimentOverview
}) {
  return (
    <div
      data-testid="experiment-overview"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>实验概览</h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
        }}
      >
        <MetricCard label="实验总人数" value={String(overview.totalStudents)} />
        <MetricCard label="完成数量" value={String(overview.completedCount)} />
        <MetricCard
          label="成功数量"
          value={String(overview.successCount)}
          color="#4CAF50"
        />
        <MetricCard
          label="失败数量"
          value={String(overview.failureCount)}
          color="#F44336"
        />
        <MetricCard label="平均成绩" value={String(overview.averageScore)} />
        <MetricCard
          label="平均耗时"
          value={overview.formattedAverageDuration}
        />
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color?: string
}) {
  return (
    <div
      style={{
        padding: '12px',
        backgroundColor: '#f9f9f9',
        borderRadius: '6px',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>
        {label}
      </div>
      <div
        style={{
          fontSize: '24px',
          fontWeight: 'bold',
          color: color ?? '#333',
        }}
      >
        {value}
      </div>
    </div>
  )
}

// ─── 成绩分布 ──────────────────────────────────────────────────────────────

function ScoreDistributionView({
  distribution,
}: {
  distribution: ScoreDistribution[]
}) {
  const maxCount = Math.max(...distribution.map((d) => d.count), 1)

  return (
    <div
      data-testid="score-distribution"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>成绩分布</h3>
      {distribution.map((d) => (
        <div
          key={d.range}
          style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: '8px',
          }}
        >
          <span style={{ width: '70px', fontSize: '14px' }}>{d.range}分</span>
          <div
            style={{
              flex: 1,
              height: '24px',
              backgroundColor: '#eee',
              borderRadius: '4px',
              overflow: 'hidden',
            }}
          >
            <div
              data-testid={`bar-${d.range}`}
              style={{
                height: '100%',
                width: `${(d.count / maxCount) * 100}%`,
                backgroundColor: '#4CAF50',
                borderRadius: '4px',
                transition: 'width 0.3s',
              }}
            />
          </div>
          <span
            style={{
              width: '80px',
              textAlign: 'right',
              fontSize: '14px',
              color: '#666',
            }}
          >
            {d.count}人 ({d.percentage}%)
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── 分类平均分 ────────────────────────────────────────────────────────────

function CategoryAveragesView({
  categories,
}: {
  categories: CategoryAverage[]
}) {
  return (
    <div
      data-testid="category-averages"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>分类平均分</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th
              style={{
                borderBottom: '2px solid #ddd',
                padding: '8px',
                textAlign: 'left',
              }}
            >
              分类
            </th>
            <th
              style={{
                borderBottom: '2px solid #ddd',
                padding: '8px',
                textAlign: 'right',
              }}
            >
              权重
            </th>
            <th
              style={{
                borderBottom: '2px solid #ddd',
                padding: '8px',
                textAlign: 'right',
              }}
            >
              平均分
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <tr key={cat.category}>
              <td style={{ borderBottom: '1px solid #eee', padding: '8px' }}>
                {cat.categoryName}
              </td>
              <td
                style={{
                  borderBottom: '1px solid #eee',
                  padding: '8px',
                  textAlign: 'right',
                }}
              >
                {(cat.weight * 100).toFixed(0)}%
              </td>
              <td
                style={{
                  borderBottom: '1px solid #eee',
                  padding: '8px',
                  textAlign: 'right',
                  fontWeight: 'bold',
                  color:
                    cat.averageScore >= 80
                      ? '#4CAF50'
                      : cat.averageScore >= 60
                        ? '#FF9800'
                        : '#F44336',
                }}
              >
                {cat.averageScore}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── 错误分析 ──────────────────────────────────────────────────────────────

function ErrorAnalysisView({ errors }: { errors: ErrorAnalysis[] }) {
  const hasErrors = errors.some((e) => e.errorCount > 0 || e.failCount > 0)

  return (
    <div
      data-testid="error-analysis"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>错误分析</h3>
      {!hasErrors ? (
        <p style={{ color: '#666', margin: 0 }}>暂无错误记录</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'left',
                }}
              >
                实验步骤
              </th>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'right',
                }}
              >
                操作错误
              </th>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'right',
                }}
              >
                规则检查失败
              </th>
            </tr>
          </thead>
          <tbody>
            {errors.map((err) => (
              <tr key={err.step}>
                <td style={{ borderBottom: '1px solid #eee', padding: '8px' }}>
                  {err.stepName}
                </td>
                <td
                  style={{
                    borderBottom: '1px solid #eee',
                    padding: '8px',
                    textAlign: 'right',
                    color: err.errorCount > 0 ? '#F44336' : '#666',
                  }}
                >
                  {err.errorCount}
                </td>
                <td
                  style={{
                    borderBottom: '1px solid #eee',
                    padding: '8px',
                    textAlign: 'right',
                    color: err.failCount > 0 ? '#FF9800' : '#666',
                  }}
                >
                  {err.failCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ─── 学生列表 ──────────────────────────────────────────────────────────────

function StudentListView({ students }: { students: StudentSummary[] }) {
  const statusLabel = (status: StudentSummary['status']) => {
    switch (status) {
      case 'completed':
        return '已完成'
      case 'in_progress':
        return '进行中'
      case 'not_started':
        return '未开始'
    }
  }

  const statusColor = (status: StudentSummary['status']) => {
    switch (status) {
      case 'completed':
        return '#4CAF50'
      case 'in_progress':
        return '#FF9800'
      case 'not_started':
        return '#9E9E9E'
    }
  }

  return (
    <div
      data-testid="student-list"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>学生列表</h3>
      {students.length === 0 ? (
        <p style={{ color: '#666', margin: 0 }}>暂无学生数据</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'left',
                }}
              >
                学生
              </th>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'right',
                }}
              >
                实验次数
              </th>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'right',
                }}
              >
                最高成绩
              </th>
              <th
                style={{
                  borderBottom: '2px solid #ddd',
                  padding: '8px',
                  textAlign: 'center',
                }}
              >
                状态
              </th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.userId}>
                <td style={{ borderBottom: '1px solid #eee', padding: '8px' }}>
                  {s.userName}
                </td>
                <td
                  style={{
                    borderBottom: '1px solid #eee',
                    padding: '8px',
                    textAlign: 'right',
                  }}
                >
                  {s.attemptCount}
                </td>
                <td
                  style={{
                    borderBottom: '1px solid #eee',
                    padding: '8px',
                    textAlign: 'right',
                    fontWeight: 'bold',
                  }}
                >
                  {s.bestScore > 0 ? s.bestScore : '-'}
                </td>
                <td
                  style={{
                    borderBottom: '1px solid #eee',
                    padding: '8px',
                    textAlign: 'center',
                  }}
                >
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: 'white',
                      backgroundColor: statusColor(s.status),
                    }}
                  >
                    {statusLabel(s.status)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
