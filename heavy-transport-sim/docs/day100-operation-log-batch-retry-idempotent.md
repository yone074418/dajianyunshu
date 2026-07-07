# Day100 日志批量提交、重试和幂等

## 1. Day100 目标

在 Day99 统一日志事件模型基础上，实现日志的可靠提交机制：

- 批量提交：多条日志一次网络请求
- 重试机制：网络失败自动重试，有最大次数限制
- 幂等提交：重复 eventId 不产生重复记录
- 断网恢复：网络恢复后自动提交积压日志

## 2. 日志队列设计

队列状态流转：

```
pending → submitting → submitted
                  ↘ failed → retrying → submitting → submitted
                                           ↘ failed (超过最大重试)
```

QueuedOperationLog 字段：

| 字段 | 说明 |
|------|------|
| id | 队列条目 ID |
| eventId | 原始事件 ID（幂等键） |
| userId | 用户 ID |
| attemptId | 实验尝试 ID |
| step | 实验步骤 |
| action | 用户动作 |
| result | 操作结果 |
| submitStatus | 提交状态 |
| retryCount | 重试计数 |
| createdAt | 创建时间（保留原始时间） |
| submittedAt | 提交成功时间 |
| lastError | 最后一次错误信息 |

## 3. 批量提交流程

```
用户操作 → createEvent() → enqueue() → batchSubmit() → markSubmitted()
                                              ↓ 失败
                                         markFailed()
```

- 默认每批最多 50 条
- 超过 50 条自动分批
- 返回 BatchSubmitResult { successIds, failedIds, alreadySubmittedIds }

## 4. 重试流程

```
失败日志 → getRetryableLogs() → incrementRetry() → batchSubmit()
                                                    ↓ 仍失败
                                               markFailed() (retryCount++)
                                                    ↓ 超过 maxRetryCount
                                               永久失败，停止重试
```

- 最大重试次数：3
- 指数退避：baseDelay * 2^retryCount
- 保留原始 createdAt，不丢失

## 5. 幂等策略

每个日志携带唯一 eventId：

1. 队列内去重：相同 eventId 不重复入队
2. 已提交检查：已 submitted 的 eventId 不再入队
3. 远端去重：远程存储按 eventId 判重，返回 already_submitted
4. 不影响评分：重复提交不增加计数

## 6. 断网恢复流程

```
正常操作 → 产生日志 → 网络断开 → 提交失败 → 日志保留在队列
                                              ↓ 恢复网络
                                         自动重新提交 → 成功
```

验证：
- 断网期间日志不丢失
- 恢复后自动提交
- 不产生重复记录
- 用户无需重新操作

## 7. 数据结构

存储在 Zustand store（前端模拟），结构与未来数据库一致：

```
operation_log_queue:
  id            TEXT PRIMARY KEY
  event_id      TEXT UNIQUE NOT NULL  -- 幂等键
  user_id       TEXT NOT NULL
  attempt_id    TEXT NOT NULL
  step          TEXT NOT NULL
  action        TEXT NOT NULL
  result        TEXT NOT NULL
  submit_status TEXT NOT NULL DEFAULT 'pending'
  retry_count   INTEGER DEFAULT 0
  created_at    TIMESTAMP NOT NULL
  submitted_at  TIMESTAMP
  last_error    TEXT
```

## 8. 测试结果

单元测试覆盖：
- 批量提交：多条一次提交、状态更新、网络失败处理、空批次
- 重试机制：可重试日志筛选、指数退避、重试计数递增、原始时间保留
- 幂等：eventId 去重、已提交拒绝、远端去重、重复不影响计数
- 断网恢复：E2E 验证离线恢复、多次刷新不重复

## 9. 已知限制

- 前端模拟存储，页面刷新后队列丢失（生产环境需持久化）
- 无实时网络状态检测（依赖 navigator.onLine）
- 重试延迟在前端执行（生产环境应使用后端定时任务）
- 不支持分布式场景（单机前端模拟）
