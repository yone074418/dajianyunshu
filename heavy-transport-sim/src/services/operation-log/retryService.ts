import type { QueuedOperationLog } from '../../types/operation-log'
import { useLogQueueStore } from '../../stores/operation-log/logQueueStore'
import { batchSubmitLogs, mockRemoteStorage } from './batchSubmitService'
import type { LogRemoteStorage } from '../../types/operation-log'

const DEFAULT_MAX_RETRY = 3
const DEFAULT_BASE_DELAY_MS = 1000

export interface RetryConfig {
  maxRetryCount: number
  baseDelayMs: number
}

const defaultConfig: RetryConfig = {
  maxRetryCount: DEFAULT_MAX_RETRY,
  baseDelayMs: DEFAULT_BASE_DELAY_MS,
}

/**
 * 获取可重试的失败日志
 */
export function getRetryableLogs(
  config: RetryConfig = defaultConfig,
): QueuedOperationLog[] {
  const store = useLogQueueStore.getState()
  const failed = store.getFailed()
  return failed.filter((q) => q.retryCount < config.maxRetryCount)
}

/**
 * 计算指数退避延迟
 */
export function getRetryDelay(
  retryCount: number,
  baseDelayMs: number = DEFAULT_BASE_DELAY_MS,
): number {
  return baseDelayMs * Math.pow(2, retryCount)
}

/**
 * 执行重试
 *
 * 将失败日志标记为 retrying，递增 retryCount，重新批量提交
 */
export async function retryFailedLogs(
  config: RetryConfig = defaultConfig,
  storage: LogRemoteStorage = mockRemoteStorage,
): Promise<{ retried: number; succeeded: number; permanentlyFailed: number }> {
  const store = useLogQueueStore.getState()
  const retryable = getRetryableLogs(config)

  if (retryable.length === 0) {
    return { retried: 0, succeeded: 0, permanentlyFailed: 0 }
  }

  // 递增重试计数并标记为 retrying
  const retryIds = retryable.map((q) => q.id)
  store.incrementRetry(retryIds)

  // 等待退避延迟
  const maxRetryCount = Math.max(...retryable.map((q) => q.retryCount))
  const delay = getRetryDelay(maxRetryCount, config.baseDelayMs)
  await sleep(delay)

  // 重新提交
  const results = await batchSubmitLogs(storage)

  const succeeded = results.reduce((sum, r) => sum + r.successIds.length, 0)
  const permanentlyFailed = useLogQueueStore
    .getState()
    .getFailed()
    .filter((q) => q.retryCount >= config.maxRetryCount).length

  return { retried: retryable.length, succeeded, permanentlyFailed }
}

/**
 * 检查是否有可重试日志
 */
export function hasRetryableLogs(config: RetryConfig = defaultConfig): boolean {
  return getRetryableLogs(config).length > 0
}

/**
 * 获取永久失败的日志（超过最大重试次数）
 */
export function getPermanentlyFailedLogs(
  config: RetryConfig = defaultConfig,
): QueuedOperationLog[] {
  const store = useLogQueueStore.getState()
  return store.getFailed().filter((q) => q.retryCount >= config.maxRetryCount)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
