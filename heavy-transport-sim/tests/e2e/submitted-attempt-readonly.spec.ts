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

test.describe('Submitted Attempt - Readonly', () => {
  test('completed experiment shows all stages as completed', async ({
    page,
  }) => {
    // Step 1: Login
    await loginAsStudent(page)

    // Step 2: Navigate to task introduction and create attempt
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 3: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 4: Complete stages 2-5 (stage 1 already completed by task intro)
    for (let i = 0; i < 4; i++) {
      await completeStage(page)
    }

    // Step 5: Continue to stage 6 and save
    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()

    // Step 6: Verify all stages completed
    await expect(page.getByText('所有阶段已完成！')).toBeVisible()

    // Step 7: Verify all stage rows show completed
    const stageRows = page.locator('tr[data-testid^="step-stage_"]')
    await expect(stageRows).toHaveCount(6)

    for (const row of await stageRows.all()) {
      await expect(row.getByText('completed')).toBeVisible()
    }
  })

  test('completed experiment cannot create new attempt while active exists', async ({
    page,
  }) => {
    // Step 1: Login and create attempt via task introduction
    await loginAsStudent(page)
    await page.getByRole('button', { name: '任务介绍' }).click()
    await page.waitForURL('/student/task-introduction')
    await page.getByTestId('continue-btn').click()
    await page.waitForURL('/student/experiment')

    // Step 2: Verify attempt exists
    await expect(page.getByText('已有进行中的实验')).toBeVisible()

    // Step 3: Complete stages 2-5
    for (let i = 0; i < 4; i++) {
      await completeStage(page)
    }

    // Step 4: Continue to stage 6 and save
    await page.getByTestId('continue-attempt').click()
    await page.getByTestId('save-step').click()

    // Step 5: Verify experiment completed
    await expect(page.getByText('所有阶段已完成！')).toBeVisible()

    // Step 6: Verify create button is not visible after completion
    await expect(page.getByTestId('create-attempt')).not.toBeVisible()
  })

  test('student cannot access teacher routes', async ({ page }) => {
    // Step 1: Login as student
    await loginAsStudent(page)

    // Step 2: Try to access teacher page
    await page.goto('/teacher')

    // Step 3: Should be redirected to 403 (forbidden)
    await expect(page).toHaveURL('/403')
  })

  test('unauthenticated user cannot access experiment page', async ({
    page,
  }) => {
    // Step 1: Try to access experiment page without login
    await page.goto('/student/experiment')

    // Step 2: Should be redirected to login
    await expect(page).toHaveURL('/login')
  })

  test('unauthenticated user cannot access task introduction', async ({
    page,
  }) => {
    // Step 1: Try to access task introduction without login
    await page.goto('/student/task-introduction')

    // Step 2: Should be redirected to login
    await expect(page).toHaveURL('/login')
  })
})
