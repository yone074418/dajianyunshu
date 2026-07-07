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

test.describe('Operation Log Recovery', () => {
  test('experiment continues normally after network interruption', async ({
    page,
  }) => {
    // Step 1: Login
    await loginAsStudent(page)

    // Step 2: Create attempt via task introduction
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 3: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 4: Complete stage 2
    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()
    await expect(page.getByTestId('continue-attempt')).toBeVisible()

    // Step 5: Simulate network failure by going offline
    await page.context().setOffline(true)

    // Step 6: Try to continue - may fail but shouldn't crash
    try {
      await page.getByTestId('continue-attempt').click({ timeout: 3000 })
    } catch {
      // Expected to fail when offline
    }

    // Step 7: Restore network
    await page.context().setOffline(false)

    // Step 8: Verify experiment state is preserved
    await page.goto('/student/experiment')
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 9: Continue experiment successfully
    await page.getByTestId('continue-attempt').click()
    await expect(page.getByText('当前阶段: 路线勘测')).toBeVisible()
  })

  test('multiple refreshes do not create duplicate attempts', async ({
    page,
  }) => {
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Refresh multiple times
    for (let i = 0; i < 3; i++) {
      await page.reload()
      await expect(page.getByText('已有进行中的实验')).toBeVisible()
    }

    // Should still be at same stage
    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()
    await expect(page.getByTestId('continue-attempt')).toBeVisible()
  })
})
