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

test.describe('Main Flow - Backtrack', () => {
  test('can navigate back to student home from experiment', async ({
    page,
  }) => {
    // Step 1: Login and create attempt
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 3: Complete stage 1
    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()
    await expect(page.getByText('简单配车 已保存完成')).toBeVisible()

    // Step 4: Navigate back to student home
    await page.goto('/student')
    await expect(page.getByRole('heading', { name: '学生端' })).toBeVisible()

    // Step 5: Navigate back to experiment
    await page.getByRole('button', { name: '继续实验' }).click()
    await page.waitForURL('/student/experiment')

    // Step 6: Verify attempt is still active
    await expect(page.getByText('已有进行中的实验')).toBeVisible()
    await expect(page.getByTestId('continue-attempt')).toBeVisible()
  })

  test('preserves completed stages when navigating between pages', async ({
    page,
  }) => {
    // Step 1: Login and complete stages 1-2
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()
    await expect(page.getByText('简单配车 已保存完成')).toBeVisible()

    // Step 2: Navigate to task introduction page
    await page.goto('/student/task-introduction')
    await expect(
      page.getByRole('heading', { name: '运输任务及货物介绍' }),
    ).toBeVisible()

    // Step 3: Navigate back to experiment
    await page.goto('/student/experiment')
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 4: Continue and verify stage 2 was completed
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 路线勘测')).toBeVisible()
  })
})
