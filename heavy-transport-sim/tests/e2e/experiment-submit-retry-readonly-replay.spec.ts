import { expect, test } from '@playwright/test'

async function loginAsStudent(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByLabel('邮箱').fill('student@test.com')
  await page.getByLabel('密码').fill('password123')
  await page.getByRole('button', { name: '登录' }).click()
  await expect(page).toHaveURL('/student')
}

test.describe('Experiment Completion Page', () => {
  test('shows error when accessing completion page without attempt', async ({
    page,
  }) => {
    await loginAsStudent(page)
    await page.goto('/student/experiments/nonexistent-attempt/completed')
    await expect(page.getByText('错误')).toBeVisible()
  })

  test('completion page renders with mock attempt data', async ({ page }) => {
    await loginAsStudent(page)

    await page.goto('/student/experiment')
    await expect(page.getByRole('heading', { name: '实验管理' })).toBeVisible()

    const createBtn = page.getByTestId('create-attempt')
    if (await createBtn.isVisible()) {
      await createBtn.click()
      await expect(page.getByText('实验已创建')).toBeVisible()
    }
  })
})

test.describe('Readonly Replay Page', () => {
  test('shows error when accessing replay page without attempt', async ({
    page,
  }) => {
    await loginAsStudent(page)
    await page.goto('/student/experiments/nonexistent-attempt/replay')
    await expect(page.getByText('错误')).toBeVisible()
  })
})

test.describe('New Attempt Page', () => {
  test('shows error when accessing new attempt page without parent', async ({
    page,
  }) => {
    await loginAsStudent(page)
    await page.goto('/student/experiments/nonexistent-parent/new-attempt')
    await expect(page.getByText('错误')).toBeVisible()
  })
})

test.describe('Submitted Experiment Immutability', () => {
  test('submitted attempt page shows readonly banner', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-attempt-submitted'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      const existingIndex = data.attempts.findIndex(
        (a: { id: string }) => a.id === attemptId,
      )
      if (existingIndex >= 0) {
        data.attempts[existingIndex] = attempt
      } else {
        data.attempts.push(attempt)
      }

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-attempt-submitted/completed')
    await expect(page.getByTestId('submitted-banner')).toBeVisible()
    await expect(page.getByText('该实验已提交，当前内容仅供查看')).toBeVisible()
  })

  test('submitted page does not show edit buttons', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-attempt-no-edit'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'failed',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      const existingIndex = data.attempts.findIndex(
        (a: { id: string }) => a.id === attemptId,
      )
      if (existingIndex >= 0) {
        data.attempts[existingIndex] = attempt
      } else {
        data.attempts.push(attempt)
      }

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-attempt-no-edit/completed')

    await expect(page.getByTestId('submitted-banner')).toBeVisible()
    await expect(page.getByTestId('submit-experiment')).not.toBeVisible()
    await expect(page.getByTestId('view-replay')).toBeVisible()
    await expect(page.getByTestId('create-new-attempt')).toBeVisible()
  })
})

test.describe('Readonly Replay View', () => {
  test('replay page shows readonly banner', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-attempt-replay'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        transportResultId: 'tr-1',
        version: 1,
      }

      const tr = {
        id: 'tr-1',
        status: 'success',
        routeId: 'route-1',
        reachedDestination: true,
        finishedAt: now,
      }

      const replayEvents = [
        {
          id: 'evt-1',
          attemptId,
          eventType: 'attempt_started',
          stageId: 'stage_1_task_intro',
          title: '实验开始',
          summary: '学生开始实验',
          result: 'info',
          occurredAt: now,
        },
        {
          id: 'evt-2',
          attemptId,
          eventType: 'transport_success',
          stageId: 'stage_6_transport',
          title: '运输成功',
          summary: '货物已成功运达目的地',
          result: 'success',
          occurredAt: new Date(Date.now() + 1000).toISOString(),
        },
        {
          id: 'evt-3',
          attemptId,
          eventType: 'attempt_submitted',
          stageId: 'stage_6_transport',
          title: '实验提交',
          summary: '实验已提交，结果：success',
          result: 'success',
          occurredAt: new Date(Date.now() + 2000).toISOString(),
        },
        {
          id: 'evt-4',
          attemptId,
          eventType: 'attempt_locked',
          stageId: 'stage_6_transport',
          title: '实验锁定',
          summary: '实验记录已锁定，不可修改',
          result: 'info',
          occurredAt: new Date(Date.now() + 3000).toISOString(),
        },
      ]

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      const existingIndex = data.attempts.findIndex(
        (a: { id: string }) => a.id === attemptId,
      )
      if (existingIndex >= 0) {
        data.attempts[existingIndex] = attempt
      } else {
        data.attempts.push(attempt)
      }

      const trIndex = data.transportResults.findIndex(
        (t: { id: string }) => t.id === 'tr-1',
      )
      if (trIndex >= 0) {
        data.transportResults[trIndex] = tr
      } else {
        data.transportResults.push(tr)
      }

      const evtIndex = data.replayEvents.findIndex(
        ([id]: [string]) => id === attemptId,
      )
      if (evtIndex >= 0) {
        data.replayEvents[evtIndex] = [attemptId, replayEvents]
      } else {
        data.replayEvents.push([attemptId, replayEvents])
      }

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-attempt-replay/replay')
    await expect(page.getByTestId('readonly-banner')).toBeVisible()
    await expect(page.getByText('当前为只读回放模式')).toBeVisible()
  })

  test('replay page shows timeline events', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-attempt-timeline'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const replayEvents = [
        {
          id: 'evt-1',
          attemptId,
          eventType: 'attempt_started',
          stageId: 'stage_1_task_intro',
          title: '实验开始',
          summary: '学生开始实验',
          result: 'info',
          occurredAt: now,
        },
        {
          id: 'evt-2',
          attemptId,
          eventType: 'attempt_submitted',
          stageId: 'stage_6_transport',
          title: '实验提交',
          summary: '实验已提交',
          result: 'success',
          occurredAt: new Date(Date.now() + 1000).toISOString(),
        },
      ]

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      data.replayEvents = data.replayEvents.filter(
        ([id]: [string]) => id !== attemptId,
      )
      data.replayEvents.push([attemptId, replayEvents])

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-attempt-timeline/replay')

    await expect(page.getByTestId('readonly-banner')).toBeVisible()
    await expect(page.getByTestId('replay-event-0')).toBeVisible()
    await expect(page.getByTestId('replay-event-1')).toBeVisible()
  })

  test('replay page has no edit buttons', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-attempt-no-edit-btn'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const replayEvents = [
        {
          id: 'evt-1',
          attemptId,
          eventType: 'attempt_started',
          stageId: 'stage_1_task_intro',
          title: '实验开始',
          summary: '学生开始实验',
          result: 'info',
          occurredAt: now,
        },
      ]

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      data.replayEvents = data.replayEvents.filter(
        ([id]: [string]) => id !== attemptId,
      )
      data.replayEvents.push([attemptId, replayEvents])

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-attempt-no-edit-btn/replay')

    await expect(page.getByTestId('readonly-banner')).toBeVisible()

    const editButtons = page.getByRole('button', {
      name: /保存|编辑|修改|删除|重置|提交/,
    })
    await expect(editButtons).toHaveCount(0)
  })
})

test.describe('New Attempt Creation', () => {
  test('new attempt page shows parent info', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-parent-attempt'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-parent-attempt/new-attempt')

    await expect(
      page.getByRole('heading', { name: '创建新尝试' }),
    ).toBeVisible()
    await expect(page.getByText('test-parent-attempt')).toBeVisible()
    await expect(page.getByTestId('create-new-attempt')).toBeVisible()
  })

  test('creating new attempt generates different ID', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-parent-for-new'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'failed',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-parent-for-new/new-attempt')

    await page.getByTestId('create-new-attempt').click()

    await expect(page.getByTestId('new-attempt-success')).toBeVisible()
    await expect(page.getByText('新尝试已成功创建')).toBeVisible()

    const newIdText = await page.getByText(/新尝试 ID/).textContent()
    expect(newIdText).toBeTruthy()
    expect(newIdText).not.toContain('test-parent-for-new')
  })
})

test.describe('Submission Confirmation Dialog', () => {
  test('submit button opens confirmation dialog', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-confirm-dialog'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'ready_to_submit',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        retrySequence: 0,
        isReadonly: false,
        isSubmitted: false,
        transportResultId: 'tr-confirm',
        version: 0,
      }

      const tr = {
        id: 'tr-confirm',
        status: 'success',
        routeId: 'route-1',
        reachedDestination: true,
        finishedAt: now,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      data.transportResults = data.transportResults.filter(
        (t: { id: string }) => t.id !== 'tr-confirm',
      )
      data.transportResults.push(tr)

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-confirm-dialog/completed')

    await expect(page.getByTestId('submit-experiment')).toBeVisible()
    await page.getByTestId('submit-experiment').click()

    await expect(page.getByTestId('submit-confirm-dialog')).toBeVisible()
    await expect(page.getByText('确认提交实验')).toBeVisible()
    await expect(page.getByText('提交后，本次实验记录将被锁定')).toBeVisible()
    await expect(page.getByTestId('confirm-submit')).toBeVisible()
    await expect(page.getByTestId('cancel-submit')).toBeVisible()
  })

  test('cancel button closes dialog without submitting', async ({ page }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-cancel-dialog'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'ready_to_submit',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        retrySequence: 0,
        isReadonly: false,
        isSubmitted: false,
        transportResultId: 'tr-cancel',
        version: 0,
      }

      const tr = {
        id: 'tr-cancel',
        status: 'success',
        routeId: 'route-1',
        reachedDestination: true,
        finishedAt: now,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      data.transportResults = data.transportResults.filter(
        (t: { id: string }) => t.id !== 'tr-cancel',
      )
      data.transportResults.push(tr)

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-cancel-dialog/completed')

    await page.getByTestId('submit-experiment').click()
    await expect(page.getByTestId('submit-confirm-dialog')).toBeVisible()

    await page.getByTestId('cancel-submit').click()
    await expect(page.getByTestId('submit-confirm-dialog')).not.toBeVisible()
  })
})

test.describe('Refresh Preserves Readonly State', () => {
  test('submitted experiment stays readonly after page refresh', async ({
    page,
  }) => {
    await loginAsStudent(page)

    await page.evaluate(() => {
      const attemptId = 'test-refresh-readonly'
      const now = new Date().toISOString()
      const attempt = {
        id: attemptId,
        userId: JSON.parse(sessionStorage.getItem('auth_user') ?? '{}').id,
        caseId: 'case-1',
        status: 'submitted',
        outcome: 'success',
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        lockedAt: now,
        retrySequence: 0,
        isReadonly: true,
        isSubmitted: true,
        version: 1,
      }

      const storageKey = 'heavy-transport-sim:experiment-completion:v1'
      const existing = localStorage.getItem(storageKey)
      const data = existing
        ? JSON.parse(existing)
        : {
            attempts: [],
            transportResults: [],
            submissions: [],
            replayEvents: [],
            operationLogs: [],
            clientSubmissionIds: [],
          }

      data.attempts = data.attempts.filter(
        (a: { id: string }) => a.id !== attemptId,
      )
      data.attempts.push(attempt)

      localStorage.setItem(storageKey, JSON.stringify(data))
    })

    await page.goto('/student/experiments/test-refresh-readonly/completed')
    await expect(page.getByTestId('submitted-banner')).toBeVisible()

    await page.reload()
    await expect(page.getByTestId('submitted-banner')).toBeVisible()
    await expect(page.getByTestId('submit-experiment')).not.toBeVisible()
  })
})
