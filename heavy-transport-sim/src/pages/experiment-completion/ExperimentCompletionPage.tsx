import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getCurrentProfile,
  type AuthProfile,
} from '../../features/auth/authSession'
import {
  getAttempt,
  getSubmission,
  getTransportResult,
  submitExperimentAttempt,
  rejectSubmittedAttemptMutation,
  type ExperimentSubmissionResult,
} from '../../services/experiment-completion/experimentCompletionService'
import type {
  ExperimentAttempt,
  TransportResult,
} from '../../types/experiment-completion'
import { STAGE_NAMES } from '../../types/attempt'

export default function ExperimentCompletionPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [attempt, setAttempt] = useState<ExperimentAttempt | null>(null)
  const [transportResult, setTransportResult] =
    useState<TransportResult | null>(null)
  const [submission, setSubmission] =
    useState<ExperimentSubmissionResult | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!attemptId) return

    void (async () => {
      const p = await getCurrentProfile()
      if (!p || p.role !== 'student') {
        navigate('/login')
        return
      }
      setProfile(p)

      const attemptData = getAttempt(attemptId)
      if (!attemptData) {
        setError('实验尝试不存在')
        return
      }

      if (attemptData.userId !== p.id) {
        setError('无权查看此实验')
        return
      }

      setAttempt(attemptData)

      if (attemptData.transportResultId) {
        const tr = getTransportResult(attemptData.transportResultId)
        setTransportResult(tr)
      }

      const sub = getSubmission(attemptId)
      setSubmission(sub)
    })()
  }, [attemptId, navigate])

  const handleSubmitClick = () => {
    if (!attempt || attempt.isSubmitted) {
      if (attempt?.isSubmitted) {
        rejectSubmittedAttemptMutation(attempt.id, profile?.id, 'submit_click')
      }
      return
    }
    setShowConfirmDialog(true)
  }

  const handleConfirmSubmit = async () => {
    if (!attempt || !profile || !transportResult) return

    setIsSubmitting(true)
    setError(null)

    try {
      const result = await submitExperimentAttempt({
        attemptId: attempt.id,
        userId: profile.id,
        caseId: attempt.caseId,
        transportResult: {
          id: transportResult.id,
          status: transportResult.status,
          routeId: transportResult.routeId,
          animationOutcome: transportResult.animationOutcome,
          reachedDestination: transportResult.reachedDestination,
          failureReasonCode: transportResult.failureReasonCode,
          finishedAt: transportResult.finishedAt,
        },
        completedStageIds: [
          'stage_1_task_intro',
          'stage_2_simple_vehicle_selection',
          'stage_3_route_survey',
          'stage_4_vehicle_group_confirmation',
          'stage_5_loading_and_lashing',
          'stage_6_transport',
        ],
        operationLogCount: 0,
        submittedBy: profile.id,
        clientSubmissionId: `submit-${attempt.id}-${Date.now()}`,
        expectedVersion: attempt.version,
      })

      setSubmission(result)
      setShowConfirmDialog(false)

      if (
        result.status === 'submitted' ||
        result.status === 'already_submitted'
      ) {
        setAttempt((prev) =>
          prev
            ? {
                ...prev,
                status: 'submitted',
                isSubmitted: true,
                isReadonly: true,
                submittedAt: result.submittedAt,
                lockedAt: result.lockedAt,
              }
            : null,
        )
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '提交失败')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelSubmit = () => {
    setShowConfirmDialog(false)
  }

  const handleViewReplay = () => {
    if (!attempt) return
    navigate(`/student/experiments/${attempt.id}/replay`)
  }

  const handleCreateNewAttempt = () => {
    if (!attempt) return
    navigate(`/student/experiments/${attempt.id}/new-attempt`)
  }

  if (error) {
    return (
      <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
        <h1>实验结束</h1>
        <p style={{ color: 'red' }}>错误: {error}</p>
        <button onClick={() => navigate('/student')}>返回首页</button>
      </div>
    )
  }

  if (!attempt || !profile) {
    return (
      <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
        <h1>实验结束</h1>
        <p>加载中...</p>
      </div>
    )
  }

  const isSubmitted =
    attempt.isSubmitted ||
    submission?.status === 'submitted' ||
    submission?.status === 'already_submitted'

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>{isSubmitted ? '实验已结束' : '实验结束确认'}</h1>

      {isSubmitted && <SubmittedBanner />}

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '16px',
        }}
      >
        <h2>实验信息</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>尝试 ID</td>
              <td style={{ padding: '8px' }}>{attempt.id}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>案例 ID</td>
              <td style={{ padding: '8px' }}>{attempt.caseId}</td>
            </tr>
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>运输结果</td>
              <td style={{ padding: '8px' }}>
                <span
                  style={{
                    color: attempt.outcome === 'success' ? 'green' : 'red',
                    fontWeight: 'bold',
                  }}
                >
                  {attempt.outcome === 'success' ? '成功' : '失败'}
                </span>
              </td>
            </tr>
            {transportResult && (
              <>
                <tr>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>
                    路线 ID
                  </td>
                  <td style={{ padding: '8px' }}>{transportResult.routeId}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>
                    运输动画
                  </td>
                  <td style={{ padding: '8px' }}>
                    {transportResult.animationOutcome === 'completed'
                      ? '已完成'
                      : '已跳过'}
                  </td>
                </tr>
                {transportResult.status === 'failed' &&
                  transportResult.failureReason && (
                    <tr>
                      <td style={{ padding: '8px', fontWeight: 'bold' }}>
                        失败原因
                      </td>
                      <td style={{ padding: '8px', color: 'red' }}>
                        {transportResult.failureReason}
                      </td>
                    </tr>
                  )}
              </>
            )}
            <tr>
              <td style={{ padding: '8px', fontWeight: 'bold' }}>开始时间</td>
              <td style={{ padding: '8px' }}>{attempt.startedAt}</td>
            </tr>
            {attempt.submittedAt && (
              <tr>
                <td style={{ padding: '8px', fontWeight: 'bold' }}>提交时间</td>
                <td style={{ padding: '8px' }}>{attempt.submittedAt}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '16px',
        }}
      >
        <h2>六阶段状态</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid #ddd', padding: '8px' }}>阶段</th>
              <th style={{ border: '1px solid #ddd', padding: '8px' }}>状态</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(STAGE_NAMES).map(([stageId, name]) => (
              <tr key={stageId}>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                  {name}
                </td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                  {isSubmitted ? '已完成（只读）' : '已完成'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        {!isSubmitted && (
          <button
            onClick={handleSubmitClick}
            disabled={isSubmitting || !transportResult}
            data-testid="submit-experiment"
            style={{
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              fontSize: '16px',
            }}
          >
            {isSubmitting ? '提交中...' : '提交实验'}
          </button>
        )}

        {isSubmitted && (
          <>
            <button
              onClick={handleViewReplay}
              data-testid="view-replay"
              style={{
                padding: '12px 24px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px',
              }}
            >
              查看只读回放
            </button>
            <button
              onClick={handleCreateNewAttempt}
              data-testid="create-new-attempt"
              style={{
                padding: '12px 24px',
                backgroundColor: '#FF9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px',
              }}
            >
              重新实验
            </button>
          </>
        )}

        <button
          onClick={() => navigate('/student')}
          style={{
            padding: '12px 24px',
            backgroundColor: '#607D8B',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px',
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
        <p>
          <strong>教学简化声明：</strong>
          本页面为实验结束页面，当前记录已锁定不可修改。如需重新实验，系统将创建新的尝试，不会覆盖本次记录。
        </p>
        <p>
          <strong>注意：</strong>
          当前页面不是 Day104 完整评分结果页。Day97 才补齐完整端到端自动化测试。
        </p>
      </div>

      {showConfirmDialog && (
        <SubmitConfirmDialog
          attemptId={attempt.id}
          outcome={attempt.outcome}
          onConfirm={handleConfirmSubmit}
          onCancel={handleCancelSubmit}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  )
}

function SubmittedBanner() {
  return (
    <div
      data-testid="submitted-banner"
      style={{
        padding: '12px',
        backgroundColor: '#E8F5E9',
        border: '1px solid #4CAF50',
        borderRadius: '4px',
        marginBottom: '16px',
      }}
    >
      <p style={{ margin: 0, fontWeight: 'bold', color: '#2E7D32' }}>
        该实验已提交，当前内容仅供查看。所有步骤、结果和日志已锁定，不可修改。
      </p>
    </div>
  )
}

interface SubmitConfirmDialogProps {
  attemptId: string
  outcome?: string
  onConfirm: () => void
  onCancel: () => void
  isSubmitting: boolean
}

function SubmitConfirmDialog({
  attemptId,
  outcome,
  onConfirm,
  onCancel,
  isSubmitting,
}: SubmitConfirmDialogProps) {
  return (
    <div
      data-testid="submit-confirm-dialog"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: 'white',
          padding: '24px',
          borderRadius: '8px',
          maxWidth: '500px',
          width: '90%',
        }}
      >
        <h2>确认提交实验</h2>
        <p>
          <strong>尝试 ID：</strong>
          {attemptId}
        </p>
        <p>
          <strong>实验结果：</strong>
          {outcome === 'success' ? '成功' : '失败'}
        </p>
        <div
          style={{
            padding: '12px',
            backgroundColor: '#FFF3E0',
            borderRadius: '4px',
            marginBottom: '16px',
          }}
        >
          <p style={{ margin: 0 }}>
            提交后，本次实验记录将被锁定，所有步骤、结果和日志只能查看，不能再次修改。
            需要重新实验时，系统会创建一个新的尝试，不会覆盖本次记录。
          </p>
        </div>
        <div
          style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
        >
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            data-testid="cancel-submit"
            style={{
              padding: '8px 16px',
              backgroundColor: '#9E9E9E',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            data-testid="confirm-submit"
            style={{
              padding: '8px 16px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            {isSubmitting ? '提交中...' : '确认提交'}
          </button>
        </div>
      </div>
    </div>
  )
}
