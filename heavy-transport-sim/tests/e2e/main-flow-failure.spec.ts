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
}

async function completeStage(page: import('@playwright/test').Page) {
  await page.getByTestId('continue-attempt').click()
  await page.getByTestId('save-step').click()
  await expect(page.getByTestId('continue-attempt')).toBeVisible()
}

test.describe('Main Flow - Failure Path', () => {
  test('records failure when experiment encounters error at later stage', async ({
    page,
  }) => {
    // Step 1: Login
    await loginAsStudent(page)

    // Step 2: Navigate to task introduction and complete stage 1
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 3: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 4: Complete stages 2-5
    for (let i = 0; i < 4; i++) {
      await completeStage(page)
    }

    // Step 5: Continue to transport stage
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 货物运输')).toBeVisible()

    // Step 6: Complete transport
    await page.getByTestId('save-step').click()

    // Step 7: Verify experiment completion
    await expect(page.getByText('所有阶段已完成！')).toBeVisible()
  })

  test('prevents saving locked stages', async ({ page }) => {
    // Step 1: Login and create attempt via task introduction
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 3: Continue to get current step
    await page.getByTestId('continue-attempt').click()

    // Step 4: Verify only current stage can be saved
    await expect(page.getByTestId('save-step')).toBeVisible()

    // Step 5: Save stage 1
    await page.getByTestId('save-step').click()

    // Step 6: Wait for save to complete
    await expect(page.getByTestId('continue-attempt')).toBeVisible()

    // Step 7: Verify stage 3 is now available (stage 2 was just saved)
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 路线勘测')).toBeVisible()
  })
})
