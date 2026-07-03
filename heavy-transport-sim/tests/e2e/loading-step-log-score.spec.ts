import { test, expect } from '@playwright/test'

async function loginStudent(page: import('@playwright/test').Page) {
  await page.goto('/student/loading-score')
  await page.locator('#email').fill('student@test.com')
  await page.locator('#password').fill('password123')
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL('/student/loading-score')
}

test.describe('Loading Step Log & Score', () => {
  test('page loads and displays score', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('loading-score-page')).toBeVisible()
    await expect(page.getByText('Loading Step Log & Score')).toBeVisible()
    await expect(page.getByTestId('score-badge')).toBeVisible()
  })

  test('displays duration', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('duration-value')).toContainText(/\d+:\d+/)
  })

  test('displays error statistics', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('oob-count')).toBeVisible()
    await expect(page.getByTestId('collision-count')).toBeVisible()
  })

  test('displays final position', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('final-position-value')).toContainText('x:')
  })

  test('displays score breakdown', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('score-breakdown')).toBeVisible()
    await expect(page.getByTestId('score-total')).toBeVisible()
  })

  test('displays timeline', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('timeline')).toBeVisible()
  })

  test('displays teaching scope notices', async ({ page }) => {
    await loginStudent(page)
    await expect(
      page.getByText(/Day84 weekly module acceptance is not implemented/),
    ).toBeVisible()
  })
})
