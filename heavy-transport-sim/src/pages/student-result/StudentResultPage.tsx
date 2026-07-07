/**
 * 学生实验结果展示页面
 *
 * Day104: 展示学生实验评分结果、明细、表现和建议
 */

import { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth/useAuthStore'
import {
  getExperimentResult,
  getScoreGrade,
  getGradeColor,
  generateSuggestions,
  type ExperimentResultView,
} from '../../services/evaluation/resultService'
import type { ScoreResult } from '../../types/scoring'
import { CATEGORY_NAMES } from '../../types/evaluation'
import type { EvaluationCategory } from '../../types/evaluation'

// ─── 主页面 ────────────────────────────────────────────────────────────────

export default function StudentResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const resultData = useMemo(() => {
    if (!attemptId || !user) return { result: null, error: null, loading: true }

    const data = getExperimentResult(attemptId, user.id)
    if ('error' in data) {
      return { result: null, error: data.error, loading: false }
    }
    return { result: data, error: null, loading: false }
  }, [attemptId, user])

  const { result, error, loading } = resultData

  if (loading) {
    return (
      <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
        <p>正在加载实验结果...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
        <h1>实验结果</h1>
        <div
          style={{
            padding: '16px',
            backgroundColor: '#FFEBEE',
            border: '1px solid #F44336',
            borderRadius: '8px',
            color: '#C62828',
          }}
        >
          <p style={{ margin: 0 }}>{error}</p>
        </div>
        <button
          onClick={() => navigate('/student')}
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
          返回首页
        </button>
      </div>
    )
  }

  if (!result) {
    return (
      <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
        <h1>实验结果</h1>
        <p>暂无实验成绩</p>
        <button
          onClick={() => navigate('/student')}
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
          返回首页
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
      <h1>实验结果</h1>

      <ScoreSummary scoreResult={result.scoreResult} />

      <TransportResultSummary summary={result.transportSummary} />

      <PerformanceSummaryView performance={result.performance} />

      {result.scoreResult && (
        <ScoreDetailView scoreResult={result.scoreResult} />
      )}

      {result.scoreResult && (
        <SuggestionsView
          suggestions={generateSuggestions(result.scoreResult)}
        />
      )}

      {result.scoreError && (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#FFF3E0',
            border: '1px solid #FF9800',
            borderRadius: '8px',
            marginBottom: '16px',
          }}
        >
          <p style={{ margin: 0, color: '#E65100' }}>
            评分计算异常: {result.scoreError}
          </p>
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
        <button
          onClick={() => navigate(`/student/experiments/${attemptId}/replay`)}
          style={{
            padding: '10px 20px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          查看回放
        </button>
        <button
          onClick={() => navigate('/student')}
          style={{
            padding: '10px 20px',
            backgroundColor: '#607D8B',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          返回首页
        </button>
      </div>

      <div
        style={{
          marginTop: '24px',
          padding: '12px',
          backgroundColor: '#f5f5f5',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#666',
        }}
      >
        <p style={{ margin: 0 }}>
          评分规则版本: {result.scoreResult?.ruleVersion ?? 'N/A'} | 权重版本:{' '}
          {result.scoreResult?.weightVersion ?? 'N/A'}
        </p>
      </div>
    </div>
  )
}

// ─── 成绩摘要组件 ──────────────────────────────────────────────────────────

function ScoreSummary({ scoreResult }: { scoreResult: ScoreResult | null }) {
  if (!scoreResult) return null

  const grade = getScoreGrade(scoreResult.totalScore)
  const gradeColor = getGradeColor(grade)

  return (
    <div
      data-testid="score-summary"
      style={{
        border: '2px solid #ddd',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '16px',
        textAlign: 'center',
        backgroundColor: '#fafafa',
      }}
    >
      <h2 style={{ margin: '0 0 8px 0', color: '#333' }}>实验成绩</h2>
      <div
        style={{
          fontSize: '64px',
          fontWeight: 'bold',
          color: gradeColor,
          lineHeight: 1.2,
        }}
      >
        {scoreResult.totalScore}
      </div>
      <div
        style={{
          fontSize: '24px',
          color: gradeColor,
          fontWeight: 'bold',
          marginTop: '4px',
        }}
      >
        {grade}
      </div>
    </div>
  )
}

// ─── 运输结果摘要 ──────────────────────────────────────────────────────────

function TransportResultSummary({
  summary,
}: {
  summary: ExperimentResultView['transportSummary']
}) {
  return (
    <div
      data-testid="transport-summary"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>运输结果</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ padding: '8px', fontWeight: 'bold', width: '120px' }}>
              运输状态
            </td>
            <td style={{ padding: '8px' }}>
              <span
                style={{
                  color: summary.success ? '#4CAF50' : '#F44336',
                  fontWeight: 'bold',
                }}
              >
                {summary.success ? '成功' : '失败'}
              </span>
            </td>
          </tr>
          <tr>
            <td style={{ padding: '8px', fontWeight: 'bold' }}>到达目的地</td>
            <td style={{ padding: '8px' }}>
              {summary.reachedDestination ? '是' : '否'}
            </td>
          </tr>
          {summary.failureReason && (
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>失败原因</td>
              <td style={{ padding: '8px', color: '#F44336' }}>
                {summary.failureReason}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── 实验表现摘要 ──────────────────────────────────────────────────────────

function PerformanceSummaryView({
  performance,
}: {
  performance: ExperimentResultView['performance']
}) {
  return (
    <div
      data-testid="performance-summary"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>实验表现</h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <MetricCard label="实验耗时" value={performance.formattedDuration} />
        <MetricCard
          label="完成阶段"
          value={`${performance.completedStages}/${performance.totalStages}`}
        />
        <MetricCard label="错误次数" value={String(performance.errorCount)} />
        <MetricCard label="修改次数" value={String(performance.undoCount)} />
        <MetricCard label="提示使用" value={String(performance.hintCount)} />
      </div>
    </div>
  )
}

function MetricCard({ label, value }: { label: string; value: string }) {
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
      <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#333' }}>
        {value}
      </div>
    </div>
  )
}

// ─── 评分明细 ──────────────────────────────────────────────────────────────

function ScoreDetailView({ scoreResult }: { scoreResult: ScoreResult }) {
  return (
    <div
      data-testid="score-detail"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>评分明细</h3>
      {scoreResult.categoryScores.map((cat) => (
        <CategorySection key={cat.category} category={cat} />
      ))}
    </div>
  )
}

function CategorySection({
  category,
}: {
  category: ScoreResult['categoryScores'][0]
}) {
  const catName =
    CATEGORY_NAMES[category.category as EvaluationCategory] ??
    category.categoryName

  return (
    <div
      style={{
        marginBottom: '16px',
        padding: '12px',
        backgroundColor: '#fafafa',
        borderRadius: '6px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <h4 style={{ margin: 0 }}>{catName}</h4>
        <div>
          <span style={{ fontWeight: 'bold', fontSize: '18px' }}>
            {category.score}
          </span>
          <span style={{ color: '#666', marginLeft: '8px' }}>
            权重 {(category.weight * 100).toFixed(0)}%
          </span>
        </div>
      </div>
      {category.items.map((item) => (
        <EvaluationItemRow key={item.indexId} item={item} />
      ))}
    </div>
  )
}

function EvaluationItemRow({ item }: { item: ScoreResult['items'][0] }) {
  const scoreColor =
    item.normalizedScore >= 80
      ? '#4CAF50'
      : item.normalizedScore >= 60
        ? '#FF9800'
        : '#F44336'

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 0',
        borderBottom: '1px solid #eee',
      }}
    >
      <div style={{ flex: 1 }}>
        <span style={{ fontSize: '14px' }}>{item.indexName}</span>
        <span style={{ fontSize: '12px', color: '#999', marginLeft: '8px' }}>
          {item.reason}
        </span>
      </div>
      <div style={{ textAlign: 'right', minWidth: '120px' }}>
        <span style={{ color: scoreColor, fontWeight: 'bold' }}>
          {item.normalizedScore}分
        </span>
        <span style={{ fontSize: '12px', color: '#999', marginLeft: '8px' }}>
          贡献 {item.contribution}
        </span>
      </div>
    </div>
  )
}

// ─── 改进建议 ──────────────────────────────────────────────────────────────

function SuggestionsView({ suggestions }: { suggestions: string[] }) {
  return (
    <div
      data-testid="suggestions"
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <h3 style={{ margin: '0 0 12px 0' }}>改进建议</h3>
      <ul style={{ margin: 0, paddingLeft: '20px' }}>
        {suggestions.map((s, i) => (
          <li key={i} style={{ marginBottom: '8px', lineHeight: 1.6 }}>
            {s}
          </li>
        ))}
      </ul>
    </div>
  )
}
