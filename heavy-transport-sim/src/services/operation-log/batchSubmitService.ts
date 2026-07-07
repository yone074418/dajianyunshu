import type {
  QueuedOperationLog,
  BatchSubmitResult,
  LogRemoteStorage,
} from '../../types/operation-log'
import { useLogQueueStore } from '../../stores/operation-log/logQueueStore'

const MAX_BATCH_SIZE = 50

/**
 * 模拟远程存储（前端模拟）
 * 生产环境替换为真实 API 调用
 */
class MockRemoteStorage implements LogRemoteStorage {
  private submittedEventIds = new Set<string>()
  private simulateFailure = false
  private failureRate = 0

  setSimulateFailure(enabled: boolean, rate = 1): void {
    this.simulateFailure = enabled
    this.failureRate = rate
  }

  async batchSubmit(logs: QueuedOperationLog[]): Promise<BatchSubmitResult> {
    await this.simulateNetworkDelay()

    if (this.simulateFailure && Math.random() < this.failureRate) {
      throw new Error('NETWORK_ERROR: 请求超时')
    }

    const successIds: string[] = []
    const alreadySubmittedIds: string[] = []

    for (const log of logs) {
      if (this.submittedEventIds.has(log.eventId)) {
        alreadySubmittedIds.push(log.id)
      } else {
        this.submittedEventIds.add(log.eventId)
        successIds.push(log.id)
      }
    }

    return { successIds, failedIds: [], alreadySubmittedIds }
  }

  isEventSubmittedRemotely(eventId: string): boolean {
    return this.submittedEventIds.has(eventId)
  }

  clearRemoteState(): void {
    this.submittedEventIds.clear()
  }

  private simulateNetworkDelay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 50))
  }
}

export const mockRemoteStorage = new MockRemoteStorage()

/**
 * 批量提交日志
 *
 * 从队列获取 pending 日志，分批提交，更新状态
 */
export async function batchSubmitLogs(
  storage: LogRemoteStorage = mockRemoteStorage,
): Promise<BatchSubmitResult[]> {
  const store = useLogQueueStore.getState()
  const pending = store.getPending()
  if (pending.length === 0) return []

  const results: BatchSubmitResult[] = []
  const batches = chunkArray(pending, MAX_BATCH_SIZE)

  for (const batch of batches) {
    const batchIds = batch.map((q) => q.id)

    // 标记为 submitting
    for (const id of batchIds) {
      store.markStatus(id, 'submitting')
    }

    try {
      const result = await storage.batchSubmit(batch)

      // 标记成功
      if (result.successIds.length > 0) {
        store.markSubmitted(result.successIds)
      }

      // 标记已存在的（幂等）
      if (result.alreadySubmittedIds.length > 0) {
        store.markSubmitted(result.alreadySubmittedIds)
      }

      // 标记失败
      if (result.failedIds.length > 0) {
        store.markFailed(result.failedIds, '服务端返回失败')
      }

      results.push(result)
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      store.markFailed(batchIds, errorMsg)
      results.push({
        successIds: [],
        failedIds: batchIds,
        alreadySubmittedIds: [],
      })
    }
  }

  return results
}

/**
 * 提交单批日志（用于测试）
 */
export async function batchSubmit(
  logs: QueuedOperationLog[],
  storage: LogRemoteStorage = mockRemoteStorage,
): Promise<BatchSubmitResult> {
  return storage.batchSubmit(logs)
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size))
  }
  return chunks
}
