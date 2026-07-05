import { test, expect } from '@playwright/test'

async function loginStudent(page: import('@playwright/test').Page) {
  await page.goto('/student/loading-recovery')
  await page.locator('#email').fill('student@test.com')
  await page.locator('#password').fill('password123')
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL('/student/loading-recovery')
}

test.describe('Loading Reset, Undo & Error Recovery', () => {
  test('page loads and displays controls', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('loading-recovery-page')).toBeVisible()
    await expect(
      page.getByText('Loading Reset, Undo & Error Recovery'),
    ).toBeVisible()
    await expect(page.getByTestId('undo-button')).toBeVisible()
    await expect(page.getByTestId('reset-button')).toBeVisible()
  })

  test('undo is disabled initially', async ({ page }) => {
    await loginStudent(page)
    await expect(page.getByTestId('undo-button')).toBeDisabled()
  })

  test('move then undo restores position', async ({ page }) => {
    await loginStudent(page)
    await page.getByTestId('move-positive-x').click()
    await expect(page.getByTestId('current-position')).toContainText('x: 1.00')
    await page.getByTestId('undo-button').click()
    await expect(page.getByTestId('current-position')).toContainText('x: 0.00')
  })

  test('reset returns to initial with confirmation', async ({ page }) => {
    await loginStudent(page)
    await page.getByTestId('move-positive-x').click()
    await page.getByTestId('move-positive-x').click()
    await page.getByTestId('reset-button').click()
    await expect(page.getByTestId('reset-confirm')).toBeVisible()
    await page.getByTestId('reset-confirm-yes').click()
    await expect(page.getByTestId('current-position')).toContainText('x: 0.00')
  })

  test('error recovery restores last valid state', async ({ page }) => {
    await loginStudent(page)
    await page.getByTestId('move-positive-x').click()
    await page.getByTestId('test-out-of-bounds').click()
    await expect(page.getByTestId('error-banner')).toBeVisible()
    await page.getByTestId('recover-button').click()
    await expect(page.getByTestId('current-position')).toContainText('x: 1.00')
    await expect(page.getByTestId('error-banner')).not.toBeVisible()
  })

  test('logs are preserved after reset', async ({ page }) => {
    await loginStudent(page)
    await page.getByTestId('move-positive-x').click()
    await page.getByTestId('reset-button').click()
    await page.getByTestId('reset-confirm-yes').click()
    const items = page.getByTestId('operation-log').locator('li')
    await expect(items).toHaveCount(3)
  })

  test('page displays teaching scope notices', async ({ page }) => {
    await loginStudent(page)
    await expect(
      page.getByText(/Day83 step logging and scoring is not implemented/),
    ).toBeVisible()
    await expect(
      page.getByText(/Day84 weekly module acceptance is not implemented/),
    ).toBeVisible()
  })
})
