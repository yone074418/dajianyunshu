import { test, expect } from '@playwright/test'

const pointIds = ['front_left', 'front_right', 'rear_left', 'rear_right']

const pointNames: Record<string, string> = {
  front_left: '前左绑扎点',
  front_right: '前右绑扎点',
  rear_left: '后左绑扎点',
  rear_right: '后右绑扎点',
}

test.describe('Day87 Lashing Point Selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/lashing-points')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/lashing-points')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('lashing-point-selection-page')).toBeVisible()
    await expect(page.getByText('四个绑扎点选择与高亮')).toBeVisible()
  })

  test('displays all four point cards', async ({ page }) => {
    for (const pointId of pointIds) {
      await expect(
        page.getByTestId(`lashing-point-card-${pointId}`),
      ).toBeVisible()
    }
  })

  test('displays point names', async ({ page }) => {
    for (const name of Object.values(pointNames)) {
      await expect(page.getByText(name).first()).toBeVisible()
    }
  })

  test('shows selected count as 0/4 initially', async ({ page }) => {
    await expect(page.getByTestId('selected-count')).toContainText('0 / 4')
  })

  test('shows no selected points initially', async ({ page }) => {
    await expect(page.getByTestId('no-selected-points')).toBeVisible()
  })

  test('can select a point', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('selected-count')).toContainText('1 / 4')
  })

  test('shows highlight after selection', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(
      page.getByTestId('highlight-indicator-front_left'),
    ).toBeVisible()
  })

  test('can unselect a point', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('selected-points-list')).toBeVisible()
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('no-selected-points')).toBeVisible()
  })

  test('toggle unselects already selected point', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('selected-count')).toContainText('1 / 4')
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('selected-count')).toContainText('0 / 4')
  })

  test('can select all four points', async ({ page }) => {
    for (const pointId of pointIds) {
      await page.getByTestId(`toggle-point-${pointId}`).click()
    }
    await expect(page.getByTestId('selected-count')).toContainText('4 / 4')
  })

  test('continue button disabled initially', async ({ page }) => {
    await expect(page.getByTestId('continue-button')).toBeDisabled()
  })

  test('continue button disabled with fewer than 4 points', async ({
    page,
  }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await page.getByTestId('toggle-point-front_right').click()
    await expect(page.getByTestId('continue-button')).toBeDisabled()
  })

  test('shows disabled reason with fewer than 4 points', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('continue-disabled-reason')).toContainText(
      '3',
    )
  })

  test('continue button enabled with 4 unique points', async ({ page }) => {
    for (const pointId of pointIds) {
      await page.getByTestId(`toggle-point-${pointId}`).click()
    }
    await expect(page.getByTestId('continue-button')).toBeEnabled()
  })

  test('shows missing points reason when fewer than 4 points', async ({
    page,
  }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await expect(page.getByTestId('continue-button')).toBeDisabled()
    await expect(
      page.getByTestId('continue-disabled-reason'),
    ).toContainText('3')
  })

  test('allows continue with 4 unique points', async ({ page }) => {
    for (const pointId of pointIds) {
      await page.getByTestId(`toggle-point-${pointId}`).click()
    }
    await page.getByTestId('continue-button').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '可以进入下一步',
    )
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('lashing-point-operation-log')
    await expect(
      log.getByText(/view_lashing_point_selection/).first(),
    ).toBeVisible()
  })

  test('logs select action', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    const log = page.getByTestId('lashing-point-operation-log')
    await expect(log.getByText(/select_lashing_point/).first()).toBeVisible()
  })

  test('logs unselect action', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await page.getByTestId('toggle-point-front_left').click()
    const log = page.getByTestId('lashing-point-operation-log')
    await expect(log.getByText(/unselect_lashing_point/).first()).toBeVisible()
  })

  test('logs unselect action after toggle', async ({ page }) => {
    await page.getByTestId('toggle-point-front_left').click()
    await page.getByTestId('toggle-point-front_left').click()
    const log = page.getByTestId('lashing-point-operation-log')
    await expect(
      log.getByText(/unselect_lashing_point/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(page.getByText(/Day87 只做绑扎点选择/).first()).toBeVisible()
    await expect(page.getByText(/Day88 才做钢丝绳连接/).first()).toBeVisible()
    await expect(page.getByText(/Day89 才做夹角/).first()).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(page.getByText(/所有绑扎判断均为教学规则/)).toBeVisible()
  })

  test('displays point descriptions', async ({ page }) => {
    await expect(page.getByText(/前方左侧/).first()).toBeVisible()
    await expect(page.getByText(/后方右侧/).first()).toBeVisible()
  })
})
