import { expect, test } from '@playwright/test'

const STUDENT_EMAIL = 'student@test.com'
const STUDENT_PASSWORD = 'password123'

async function loginAsStudent(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await expect(page.getByLabel('邮箱')).toBeVisible()
  await page.getByLabel('邮箱').fill(STUDENT_EMAIL)
  await page.getByLabel('密码').fill(STUDENT_PASSWORD)
  await page.getByRole('button', { name: '登录' }).click()
  await page.waitForURL('/student')
  await expect(page.getByRole('heading', { name: '学生端' })).toBeVisible()
}

async function completeStage(page: import('@playwright/test').Page) {
  await page.getByTestId('continue-attempt').click()
  await page.getByTestId('save-step').click()
  // Wait for save to complete by checking for the continue button again
  await expect(page.getByTestId('continue-attempt')).toBeVisible()
}

test.describe('Main Flow - Success Path', () => {
  test('completes all six stages from login to transport result', async ({
    page,
  }) => {
    // Step 1: Login
    await loginAsStudent(page)

    // Step 2: Navigate to task introduction
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await expect(
      page.getByRole('heading', { name: '运输任务及货物介绍' }),
    ).toBeVisible()

    // Step 3: Verify task content is displayed
    await expect(page.getByTestId('case-background')).toBeVisible()
    await expect(page.getByTestId('route-summary')).toBeVisible()
    await expect(page.getByTestId('cargo-parameters')).toBeVisible()
    await expect(page.getByTestId('task-objectives')).toBeVisible()
    await expect(page.getByTestId('stage-overview')).toBeVisible()

    // Step 4: Complete stage 1 - Continue to experiment
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 5: Verify experiment page - attempt should exist
    await expect(page.getByRole('heading', { name: '实验管理' })).toBeVisible()
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 6: Complete stages 2-5 (stage 1 already completed by task intro)
    for (let i = 0; i < 4; i++) {
      await completeStage(page)
    }

    // Step 7: Continue to stage 6 (transport)
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 货物运输')).toBeVisible()

    // Step 8: Save stage 6
    await page.getByTestId('save-step').click()

    // Step 9: Verify all stages completed
    await expect(page.getByText('所有阶段已完成！')).toBeVisible()

    // Step 10: Verify six-stage status table shows all completed
    const stageRows = page.locator('tr[data-testid^="step-stage_"]')
    await expect(stageRows).toHaveCount(6)

    for (const row of await stageRows.all()) {
      await expect(row.getByText('completed')).toBeVisible()
    }
  })

  test('can resume experiment after page refresh', async ({ page }) => {
    // Step 1: Login and create attempt
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Complete stage 2
    await completeStage(page)

    // Step 3: Refresh page
    await page.reload()

    // Step 4: Verify attempt is preserved
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 5: Continue and verify stage 3 is available
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 路线勘测')).toBeVisible()
  })
})
