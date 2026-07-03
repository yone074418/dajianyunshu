import { test, expect } from '@playwright/test'

async function loginStudent(page: import('@playwright/test').Page) {
  await page.goto('/student/placement-tolerance')
  await page.locator('#email').fill('student@test.com')
  await page.locator('#password').fill('password123')
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL('/student/placement-tolerance')
}

test.describe('Correct Placement Tolerance', () => {
  test('page loads and displays tolerance configuration', async ({
    page,
  }) => {
    await loginStudent(page)
    await expect(
      page.getByTestId('placement-tolerance-page'),
    ).toBeVisible()
    await expect(
      page.getByText('Correct Placement Tolerance'),
    ).toBeVisible()
    await expect(page.getByTestId('tolerance-config')).toBeVisible()
  })

  test('default state shows pass and continue is enabled', async ({
    page,
  }) => {
    await loginStudent(page)
    const overall = page.getByTestId('overall-result')
    await expect(overall).toContainText('PASS')
    const btn = page.getByTestId('continue-button')
    await expect(btn).not.toBeDisabled()
  })

  test('exceeding tolerance disables continue button', async ({ page }) => {
    await loginStudent(page)
    const slider = page.getByTestId('offset-x-slider')
    await slider.fill('0.35')
    await slider.dispatchEvent('change')
    const btn = page.getByTestId('continue-button')
    await expect(btn).toBeDisabled()
    await expect(page.getByTestId('continue-blocked-reason')).toBeVisible()
  })

  test('boundary offset shows warning', async ({ page }) => {
    await loginStudent(page)
    const slider = page.getByTestId('offset-x-slider')
    await slider.fill('0.3')
    await slider.dispatchEvent('change')
    await expect(page.getByTestId('boundary-warning')).toBeVisible()
  })

  test('evaluate button creates operation logs', async ({ page }) => {
    await loginStudent(page)
    await page.getByTestId('evaluate-tolerance').click()
    const logList = page.getByTestId('tolerance-operation-log')
    const items = logList.locator('li')
    await expect(items).toHaveCount(2)
  })

  test('page displays teaching scope notices', async ({ page }) => {
    await loginStudent(page)
    await expect(
      page.getByText(/Day82 reset\/undo recovery is not implemented/),
    ).toBeVisible()
    await expect(
      page.getByText(/Day83 step logging and scoring is not implemented/),
    ).toBeVisible()
  })
})
