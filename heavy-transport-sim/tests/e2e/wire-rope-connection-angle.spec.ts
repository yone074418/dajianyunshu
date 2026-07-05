import { test, expect } from '@playwright/test'

test.describe('Day88 Wire Rope Connection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/wire-rope-connection')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/wire-rope-connection')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('wire-rope-connection-page')).toBeVisible()
    await expect(page.getByText('钢丝绳连接和夹角显示').first()).toBeVisible()
  })

  test('shows connection count initially 0', async ({ page }) => {
    await expect(page.getByTestId('connection-count')).toContainText('0')
  })

  test('shows no connections initially', async ({ page }) => {
    await expect(page.getByTestId('no-connections')).toBeVisible()
  })

  test('shows start and end selects', async ({ page }) => {
    await expect(page.getByTestId('start-endpoint-select')).toBeVisible()
    await expect(page.getByTestId('end-endpoint-select')).toBeVisible()
  })

  test('create button disabled initially', async ({ page }) => {
    await expect(page.getByTestId('create-connection-button')).toBeDisabled()
  })

  test('can create connection', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(page.getByTestId('connections-list')).toBeVisible()
    await expect(page.getByTestId('connection-count')).toContainText('1')
  })

  test('displays angle with degree symbol', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(page.getByText(/°/).first()).toBeVisible()
  })

  test('displays connection endpoints', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(
      page.getByText(/前左绑扎点 → 车辆前左固定点/).first(),
    ).toBeVisible()
  })

  test('can remove connection', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(page.getByTestId('connections-list')).toBeVisible()
    await page.getByText('取消连接').first().click()
    await expect(page.getByTestId('no-connections')).toBeVisible()
  })

  test('shows SVG diagram after connection', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(page.getByTestId('wire-rope-svg')).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('wire-rope-operation-log')
    await expect(
      log.getByText(/view_wire_rope_connection/).first(),
    ).toBeVisible()
  })

  test('logs create connection action', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    const log = page.getByTestId('wire-rope-operation-log')
    await expect(
      log.getByText(/create_wire_rope_connection/).first(),
    ).toBeVisible()
  })

  test('logs remove connection action', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await page.getByText('取消连接').first().click()
    const log = page.getByTestId('wire-rope-operation-log')
    await expect(
      log.getByText(/remove_wire_rope_connection/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(page.getByText(/Day88 只做钢丝绳连接/).first()).toBeVisible()
    await expect(page.getByText(/Day89 才做夹角/).first()).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(
      page.getByText(/所有钢丝绳连接和夹角计算均为教学简化规则/),
    ).toBeVisible()
  })

  test('can create multiple connections', async ({ page }) => {
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_front_left')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_front_left_anchor')
    await page.getByTestId('create-connection-button').click()
    await page
      .getByTestId('start-endpoint-select')
      .selectOption('cargo_rear_right')
    await page
      .getByTestId('end-endpoint-select')
      .selectOption('vehicle_rear_right_anchor')
    await page.getByTestId('create-connection-button').click()
    await expect(page.getByTestId('connection-count')).toContainText('2')
  })
})
