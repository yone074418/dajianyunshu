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

test.describe('Main Flow - Refresh Recovery', () => {
  test('recovers attempt state after page refresh', async ({ page }) => {
    // Step 1: Login and create attempt
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 3: Complete stages 2-4 (stage 1 already completed by task intro)
    for (let i = 0; i < 3; i++) {
      await completeStage(page)
    }

    // Step 4: Refresh the page
    await page.reload()

    // Step 5: Verify attempt is preserved
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 6: Continue and verify we're at stage 5
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 货物装车与绑扎加固')).toBeVisible()

    // Step 7: Verify stages 1-4 are completed in the table
    const stage1Row = page.locator('tr[data-testid="step-stage_1_task_intro"]')
    await expect(stage1Row.getByText('completed')).toBeVisible()

    const stage2Row = page.locator(
      'tr[data-testid="step-stage_2_simple_vehicle_selection"]',
    )
    await expect(stage2Row.getByText('completed')).toBeVisible()

    const stage3Row = page.locator(
      'tr[data-testid="step-stage_3_route_survey"]',
    )
    await expect(stage3Row.getByText('completed')).toBeVisible()

    const stage4Row = page.locator(
      'tr[data-testid="step-stage_4_vehicle_group_confirmation"]',
    )
    await expect(stage4Row.getByText('completed')).toBeVisible()
  })

  test('does not create duplicate attempts on refresh', async ({ page }) => {
    // Step 1: Login and create attempt
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 3: Complete stage 2
    await completeStage(page)

    // Step 4: Refresh multiple times
    for (let i = 0; i < 3; i++) {
      await page.reload()
      await expect(page.getByText('已有进行中的实验')).toBeVisible()
    }

    // Step 5: Continue and verify still at stage 3
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 路线勘测')).toBeVisible()
  })

  test('preserves session after refresh on student page', async ({ page }) => {
    // Step 1: Login
    await loginAsStudent(page)
    await expect(page.getByRole('heading', { name: '学生端' })).toBeVisible()

    // Step 2: Refresh
    await page.reload()

    // Step 3: Verify still logged in
    await expect(page.getByRole('heading', { name: '学生端' })).toBeVisible()
    await expect(page.getByText('欢迎，测试学生')).toBeVisible()
  })
})
