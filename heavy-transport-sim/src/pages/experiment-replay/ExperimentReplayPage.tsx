import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getCurrentProfile,
  type AuthProfile,
} from '../../features/auth/authSession'
import {
  createExperimentReplaySnapshot,
  evaluateExperimentReplayAccess,
  logReplayNavigation,
  getAttempt,
} from '../../services/experiment-completion/experimentCompletionService'
import type { ExperimentReplaySnapshot } from '../../types/experiment-replay'
import type { ExperimentAttempt } from '../../types/experiment-completion'
import { STAGE_NAMES } from '../../types/attempt'

const EVENT_TYPE_LABELS: Record<string, string> = {
  attempt_started: '实验开始',
  task_confirmed: '任务确认',
  vehicle_selection_completed: '配车完成',
  route_selection_completed: '路线选择完成',
  vehicle_group_completed: '车组确定完成',
  cargo_loading_completed: '装车完成',
  lashing_completed: '绑扎完成',
  transport_summary_completed: '运输前汇总完成',
  transport_precheck_completed: '运输前复验完成',
  transport_success: '运输成功',
  transport_failed: '运输失败',
  attempt_submitted: '实验提交',
  attempt_locked: '实验锁定',
}

const RESULT_COLORS: Record<string, string> = {
  success: '#4CAF50',
  failed: '#F44336',
  blocked: '#FF9800',
  info: '#2196F3',
}

export default function ExperimentReplayPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [attempt, setAttempt] = useState<ExperimentAttempt | null>(null)
  const [snapshot, setSnapshot] = useState<ExperimentReplaySnapshot | null>(
    null,
  )
  const [currentEventIndex, setCurrentEventIndex] = useState(0)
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

      const access = evaluateExperimentReplayAccess(attemptId, p.id)
      if (!access.allowed) {
        setError(access.reason ?? '无权查看回放')
        return
      }

      const attemptData = getAttempt(attemptId)
      if (!attemptData) {
        setError('实验尝试不存在')
        return
      }
      setAttempt(attemptData)

      try {
        const replaySnapshot = createExperimentReplaySnapshot(attemptId, p.id)
        setSnapshot(replaySnapshot)
      } catch (e) {
        setError(e instanceof Error ? e.message : '加载回放数据失败')
      }
    })()
  }, [attemptId, navigate])

  const handlePreviousEvent = () => {
    if (!snapshot || !profile || !attemptId) return
    const newIndex = Math.max(0, currentEventIndex - 1)
    setCurrentEventIndex(newIndex)
    logReplayNavigation(attemptId, profile.id, newIndex)
  }

  const handleNextEvent = () => {
    if (!snapshot || !profile || !attemptId) return
    const newIndex = Math.min(snapshot.events.length - 1, currentEventIndex + 1)
    setCurrentEventIndex(newIndex)
    logReplayNavigation(attemptId, profile.id, newIndex)
  }

  const handleEventClick = (index: number) => {
    if (!profile || !attemptId) return
    setCurrentEventIndex(index)
    logReplayNavigation(attemptId, profile.id, index)
  }

  const handleCreateNewAttempt = () => {
    if (!attempt) return
    navigate(`/student/experiments/${attempt.id}/new-attempt`)
  }

  if (error) {
    return (
      <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
        <h1>实验只读回放</h1>
        <p style={{ color: 'red' }}>错误: {error}</p>
        <button onClick={() => navigate('/student')}>返回首页</button>
      </div>
    )
  }

  if (!snapshot || !attempt || !profile) {
    return (
      <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
        <h1>实验只读回放</h1>
        <p>加载中...</p>
      </div>
    )
  }

  const currentEvent = snapshot.events[currentEventIndex]

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1>实验只读回放</h1>

      <div
        data-testid="readonly-banner"
        style={{
          padding: '12px',
          backgroundColor: '#E3F2FD',
          border: '1px solid #2196F3',
          borderRadius: '4px',
          marginBottom: '16px',
        }}
      >
        <p style={{ margin: 0, fontWeight: 'bold', color: '#1565C0' }}>
          当前为只读回放模式，所有记录不可修改。
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 2fr',
          gap: '16px',
        }}
      >
        <div
          style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <h2>实验信息</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px', fontWeight: 'bold' }}>尝试 ID</td>
                <td style={{ padding: '4px' }}>{attempt.id}</td>
              </tr>
              <tr>
                <td style={{ padding: '4px', fontWeight: 'bold' }}>案例 ID</td>
                <td style={{ padding: '4px' }}>{attempt.caseId}</td>
              </tr>
              <tr>
                <td style={{ padding: '4px', fontWeight: 'bold' }}>实验结果</td>
                <td
                  style={{
                    padding: '4px',
                    color:
                      snapshot.outcome === 'success' ? '#4CAF50' : '#F44336',
                    fontWeight: 'bold',
                  }}
                >
                  {snapshot.outcome === 'success' ? '成功' : '失败'}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px', fontWeight: 'bold' }}>提交时间</td>
                <td style={{ padding: '4px' }}>{snapshot.submittedAt}</td>
              </tr>
              <tr>
                <td style={{ padding: '4px', fontWeight: 'bold' }}>锁定时间</td>
                <td style={{ padding: '4px' }}>{snapshot.lockedAt}</td>
              </tr>
            </tbody>
          </table>

          <h3 style={{ marginTop: '16px' }}>事件时间线</h3>
          <div
            style={{
              maxHeight: '400px',
              overflowY: 'auto',
            }}
          >
            {snapshot.events.map((event, index) => (
              <div
                key={event.id}
                data-testid={`replay-event-${index}`}
                onClick={() => handleEventClick(index)}
                style={{
                  padding: '8px',
                  marginBottom: '4px',
                  backgroundColor:
                    index === currentEventIndex ? '#E3F2FD' : 'transparent',
                  border: '1px solid',
                  borderColor: index === currentEventIndex ? '#2196F3' : '#eee',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontWeight: 'bold' }}>
                    {EVENT_TYPE_LABELS[event.eventType] ?? event.eventType}
                  </span>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: RESULT_COLORS[event.result],
                    }}
                  />
                </div>
                <div style={{ fontSize: '12px', color: '#666' }}>
                  {new Date(event.occurredAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <h2>事件详情</h2>
          {currentEvent && (
            <div>
              <div
                style={{
                  padding: '12px',
                  backgroundColor: RESULT_COLORS[currentEvent.result] + '20',
                  border: `1px solid ${RESULT_COLORS[currentEvent.result]}`,
                  borderRadius: '4px',
                  marginBottom: '16px',
                }}
              >
                <h3 style={{ margin: '0 0 8px 0' }}>
                  {EVENT_TYPE_LABELS[currentEvent.eventType] ??
                    currentEvent.eventType}
                </h3>
                <p style={{ margin: 0, fontWeight: 'bold' }}>
                  {currentEvent.title}
                </p>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 'bold' }}>
                      事件类型
                    </td>
                    <td style={{ padding: '8px' }}>{currentEvent.eventType}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 'bold' }}>阶段</td>
                    <td style={{ padding: '8px' }}>
                      {STAGE_NAMES[
                        currentEvent.stageId as keyof typeof STAGE_NAMES
                      ] ?? currentEvent.stageId}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 'bold' }}>结果</td>
                    <td
                      style={{
                        padding: '8px',
                        color: RESULT_COLORS[currentEvent.result],
                        fontWeight: 'bold',
                      }}
                    >
                      {currentEvent.result}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 'bold' }}>时间</td>
                    <td style={{ padding: '8px' }}>
                      {new Date(currentEvent.occurredAt).toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 'bold' }}>摘要</td>
                    <td style={{ padding: '8px' }}>{currentEvent.summary}</td>
                  </tr>
                </tbody>
              </table>

              {currentEvent.metadata &&
                Object.keys(currentEvent.metadata).length > 0 && (
                  <div style={{ marginTop: '16px' }}>
                    <h3>附加信息</h3>
                    <pre
                      style={{
                        padding: '8px',
                        backgroundColor: '#f5f5f5',
                        borderRadius: '4px',
                        overflow: 'auto',
                      }}
                    >
                      {JSON.stringify(currentEvent.metadata, null, 2)}
                    </pre>
                  </div>
                )}
            </div>
          )}

          <div
            style={{
              display: 'flex',
              gap: '12px',
              marginTop: '16px',
              justifyContent: 'center',
            }}
          >
            <button
              onClick={handlePreviousEvent}
              disabled={currentEventIndex === 0}
              data-testid="previous-event"
              style={{
                padding: '8px 16px',
                backgroundColor: currentEventIndex === 0 ? '#ccc' : '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: currentEventIndex === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              上一个事件
            </button>
            <span style={{ padding: '8px' }}>
              {currentEventIndex + 1} / {snapshot.events.length}
            </span>
            <button
              onClick={handleNextEvent}
              disabled={currentEventIndex === snapshot.events.length - 1}
              data-testid="next-event"
              style={{
                padding: '8px 16px',
                backgroundColor:
                  currentEventIndex === snapshot.events.length - 1
                    ? '#ccc'
                    : '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor:
                  currentEventIndex === snapshot.events.length - 1
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >
              下一个事件
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginTop: '16px',
          flexWrap: 'wrap',
        }}
      >
        <button
          onClick={() =>
            navigate(`/student/experiments/${attempt.id}/completed`)
          }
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
        <button
          onClick={handleCreateNewAttempt}
          data-testid="create-new-attempt-from-replay"
          style={{
            padding: '12px 24px',
            backgroundColor: '#FF9800',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          重新实验
        </button>
        <button
          onClick={() => navigate('/student')}
          style={{
            padding: '12px 24px',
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
        <p>
          <strong>教学简化声明：</strong>
          当前为关键步骤只读回放，展示实验过程中的关键事件和结果。
          不包含完整视频录制或逐帧回放。
        </p>
        <p>
          <strong>注意：</strong>
          当前记录不可修改。如需重新实验，请点击"重新实验"按钮创建新的尝试。
        </p>
      </div>
    </div>
  )
}
