import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getCurrentProfile,
  type AuthProfile,
} from '../../features/auth/authSession'
import {
  createNewExperimentAttempt,
  getAttempt,
} from '../../services/experiment-completion/experimentCompletionService'
import type { ExperimentAttempt } from '../../types/experiment-completion'

export default function NewAttemptPage() {
  const { parentAttemptId } = useParams<{ parentAttemptId: string }>()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [parentAttempt, setParentAttempt] = useState<ExperimentAttempt | null>(
    null,
  )
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [newAttemptId, setNewAttemptId] = useState<string | null>(null)

  useEffect(() => {
    if (!parentAttemptId) return

    void (async () => {
      const p = await getCurrentProfile()
      if (!p || p.role !== 'student') {
        navigate('/login')
        return
      }
      setProfile(p)

      const attempt = getAttempt(parentAttemptId)
      if (!attempt) {
        setError('父尝试不存在')
        return
      }

      if (attempt.userId !== p.id) {
        setError('无权操作此实验')
        return
      }

      if (!attempt.isSubmitted) {
        setError('只能从已提交的实验创建新尝试')
        return
      }

      setParentAttempt(attempt)
    })()
  }, [parentAttemptId, navigate])

  const handleCreateNewAttempt = async () => {
    if (!parentAttempt || !profile) return

    setIsCreating(true)
    setError(null)

    try {
      const result = await createNewExperimentAttempt({
        userId: profile.id,
        caseId: parentAttempt.caseId,
        parentAttemptId: parentAttempt.id,
        parentRetrySequence: parentAttempt.retrySequence,
      })

      if (result.status === 'created' && result.attempt) {
        setSuccess(true)
        setNewAttemptId(result.attempt.id)
      } else {
        setError(result.message)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建新尝试失败')
    } finally {
      setIsCreating(false)
    }
  }

  const handleGoToNewAttempt = () => {
    if (newAttemptId) {
      navigate('/student/experiment')
    }
  }

  const handleGoBack = () => {
    if (parentAttemptId) {
      navigate(`/student/experiments/${parentAttemptId}/completed`)
    } else {
      navigate('/student')
    }
  }

  if (error) {
    return (
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <h1>创建新尝试</h1>
        <div
          style={{
            padding: '16px',
            backgroundColor: '#FFEBEE',
            border: '1px solid #F44336',
            borderRadius: '4px',
            marginBottom: '16px',
          }}
        >
          <p style={{ margin: 0, color: '#C62828' }}>错误: {error}</p>
        </div>
        <button onClick={handleGoBack}>返回</button>
      </div>
    )
  }

  if (!parentAttempt || !profile) {
    return (
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <h1>创建新尝试</h1>
        <p>加载中...</p>
      </div>
    )
  }

  if (success) {
    return (
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <h1>新尝试已创建</h1>
        <div
          data-testid="new-attempt-success"
          style={{
            padding: '16px',
            backgroundColor: '#E8F5E9',
            border: '1px solid #4CAF50',
            borderRadius: '4px',
            marginBottom: '16px',
          }}
        >
          <p style={{ margin: 0, fontWeight: 'bold', color: '#2E7D32' }}>
            新尝试已成功创建！
          </p>
          <p style={{ margin: '8px 0 0 0' }}>
            <strong>新尝试 ID：</strong>
            {newAttemptId}
          </p>
          <p style={{ margin: '4px 0 0 0' }}>
            <strong>父尝试 ID：</strong>
            {parentAttempt.id}
          </p>
          <p style={{ margin: '4px 0 0 0' }}>
            <strong>重做序号：</strong>
            {parentAttempt.retrySequence + 1}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleGoToNewAttempt}
            data-testid="go-to-new-attempt"
            style={{
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            进入新实验
          </button>
          <button
            onClick={handleGoBack}
            style={{
              padding: '12px 24px',
              backgroundColor: '#607D8B',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            返回实验结束页
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h1>创建新尝试</h1>

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '16px',
        }}
      >
        <h2>父尝试信息</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>尝试 ID</td>
              <td style={{ padding: '8px' }}>{parentAttempt.id}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>案例 ID</td>
              <td style={{ padding: '8px' }}>{parentAttempt.caseId}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>实验结果</td>
              <td style={{ padding: '8px' }}>
                {parentAttempt.outcome === 'success' ? '成功' : '失败'}
              </td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>提交时间</td>
              <td style={{ padding: '8px' }}>{parentAttempt.submittedAt}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>重做序号</td>
              <td style={{ padding: '8px' }}>{parentAttempt.retrySequence}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        style={{
          padding: '16px',
          backgroundColor: '#FFF3E0',
          border: '1px solid #FF9800',
          borderRadius: '4px',
          marginBottom: '16px',
        }}
      >
        <p style={{ margin: 0 }}>
          创建新尝试后，原尝试的所有记录将保持不变，新尝试将从头开始。
          新尝试将拥有新的尝试 ID，不会覆盖原尝试的任何数据。
        </p>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          onClick={handleCreateNewAttempt}
          disabled={isCreating}
          data-testid="create-new-attempt"
          style={{
            padding: '12px 24px',
            backgroundColor: '#FF9800',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isCreating ? 'not-allowed' : 'pointer',
          }}
        >
          {isCreating ? '创建中...' : '确认创建新尝试'}
        </button>
        <button
          onClick={handleGoBack}
          disabled={isCreating}
          style={{
            padding: '12px 24px',
            backgroundColor: '#607D8B',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isCreating ? 'not-allowed' : 'pointer',
          }}
        >
          返回
        </button>
      </div>
    </div>
  )
}
