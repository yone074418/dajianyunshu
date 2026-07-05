import { test, expect } from '@playwright/test'

test.describe('Day95 Wrong Route Failure Animation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-failure-animation')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-failure-animation')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('failure-animation-page')).toBeVisible()
    await expect(page.getByText('错误路线障碍失败动画').first()).toBeVisible()
  })

  test('shows ready status initially', async ({ page }) => {
    await expect(page.getByTestId('failure-status-badge')).toContainText('就绪')
  })

  test('displays scenario selector', async ({ page }) => {
    await expect(page.getByTestId('scenario-selector')).toBeVisible()
  })

  test('displays all 5 failure scenario buttons', async ({ page }) => {
    await expect(
      page.getByTestId('scenario-btn-height_clearance_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('scenario-btn-circular_curve_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('scenario-btn-right_angle_curve_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('scenario-btn-slope_traction_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('scenario-btn-bridge_capacity_failed'),
    ).toBeVisible()
  })

  test('height clearance scenario shows correct title', async ({ page }) => {
    await expect(page.getByTestId('failure-title')).toContainText('限高')
    await expect(page.getByTestId('failure-description')).toContainText('限高')
    await expect(page.getByTestId('actual-value')).toContainText('4.8')
  })

  test('bridge scenario shows correct info when selected', async ({ page }) => {
    await page.getByTestId('scenario-btn-bridge_capacity_failed').click()
    await expect(page.getByTestId('failure-title')).toContainText('桥梁')
    await expect(page.getByTestId('failure-description')).toContainText('桥梁')
    await expect(page.getByTestId('actual-value')).toContainText('85')
  })

  test('slope scenario shows correct info when selected', async ({ page }) => {
    await page.getByTestId('scenario-btn-slope_traction_failed').click()
    await expect(page.getByTestId('failure-title')).toContainText('牵引力')
    await expect(page.getByTestId('failure-description')).toContainText(
      '牵引力',
    )
  })

  test('start button changes to playing', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await expect(page.getByTestId('failure-status-badge')).toContainText(
      '播放中',
    )
    await expect(page.getByTestId('pause-failure-button')).toBeVisible()
    await expect(page.getByTestId('skip-failure-button')).toBeVisible()
  })

  test('pause button works', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.getByTestId('pause-failure-button').click()
    await expect(page.getByTestId('failure-status-badge')).toContainText(
      '已暂停',
    )
    await expect(page.getByTestId('resume-failure-button')).toBeVisible()
  })

  test('resume button works', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.getByTestId('pause-failure-button').click()
    await page.getByTestId('resume-failure-button').click()
    await expect(page.getByTestId('failure-status-badge')).toContainText(
      '播放中',
    )
  })

  test('skip button works and shows result link', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.getByTestId('skip-failure-button').click()
    await expect(page.getByTestId('failure-status-badge')).toContainText(
      '已跳过',
    )
    await expect(page.getByTestId('failure-result-link')).toBeVisible()
  })

  test('failure triggers at correct progress', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    // Wait for failure to trigger (triggerProgress is 0.3, duration is 20s)
    await page.waitForTimeout(7000)
    // Should show failure triggered or completed status
    const status = await page.getByTestId('failure-status-badge').textContent()
    expect(status).toMatch(/失败已触发|已完成/)
  })

  test('failure result link navigates correctly', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.getByTestId('skip-failure-button').click()
    await page.getByTestId('failure-result-link').click()
    await expect(page).toHaveURL('/student/transport-failure-result')
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(
      page.getByText(/Day95 只做错误路线障碍失败动画/).first(),
    ).toBeVisible()
    await expect(page.getByText(/Day96 才做实验结束/).first()).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(
      page.getByText(/本动画为教学简化失败过程演示/).first(),
    ).toBeVisible()
  })

  test('logs start action', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    const log = page.getByTestId('failure-operation-log')
    await expect(log.getByText(/start_failure_animation/).first()).toBeVisible()
  })

  test('progress updates during playback', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.waitForTimeout(2000)
    const progressText = await page
      .getByTestId('failure-progress-text')
      .textContent()
    const progress = parseInt(progressText?.replace('%', '') ?? '0', 10)
    expect(progress).toBeGreaterThan(0)
  })

  test('different scenarios have different trigger progress', async ({
    page,
  }) => {
    // Height clearance has triggerProgress 0.3
    await expect(page.getByTestId('failure-trigger-progress')).toContainText(
      '30',
    )
    // Switch to bridge (triggerProgress 0.8)
    await page.getByTestId('scenario-btn-bridge_capacity_failed').click()
    await expect(page.getByTestId('failure-trigger-progress')).toContainText(
      '80',
    )
  })

  test('return modify link appears after failure', async ({ page }) => {
    await page.getByTestId('start-failure-button').click()
    await page.waitForTimeout(7000)
    // After failure, return link should be visible
    await expect(page.getByTestId('return-modify-link')).toBeVisible()
  })

  test('scenario items listed in sidebar', async ({ page }) => {
    await expect(
      page.getByTestId('failure-scenario-item-height_clearance_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('failure-scenario-item-circular_curve_failed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('failure-scenario-item-bridge_capacity_failed'),
    ).toBeVisible()
  })
})

test.describe('Day95 Transport Failure Result Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-failure-result')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-failure-result')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('failure-result-page')).toBeVisible()
    await expect(page.getByText('运输失败结果').first()).toBeVisible()
  })

  test('shows failure status', async ({ page }) => {
    await expect(page.getByTestId('failure-result-status')).toContainText(
      '失败',
    )
  })

  test('shows route ID', async ({ page }) => {
    await expect(page.getByTestId('failure-result-route-id')).toContainText(
      'route_b',
    )
  })

  test('shows failure reason', async ({ page }) => {
    await expect(page.getByTestId('failure-result-reason')).toContainText(
      '限高',
    )
  })

  test('shows destination not reached', async ({ page }) => {
    await expect(page.getByTestId('failure-result-destination')).toContainText(
      '否',
    )
  })

  test('shows failure progress', async ({ page }) => {
    await expect(page.getByTestId('failure-result-progress')).toContainText(
      '30%',
    )
  })

  test('shows failure description', async ({ page }) => {
    await expect(page.getByTestId('failure-result-description')).toContainText(
      '限高',
    )
  })

  test('shows correction suggestion', async ({ page }) => {
    await expect(page.getByTestId('failure-result-suggestion')).toContainText(
      '配车',
    )
  })

  test('shows return link', async ({ page }) => {
    await expect(page.getByTestId('failure-result-return-link')).toBeVisible()
  })

  test('displays teaching scope', async ({ page }) => {
    await expect(
      page.getByText(/Day95 只做错误路线障碍失败动画/).first(),
    ).toBeVisible()
    await expect(page.getByText(/Day96 才做实验结束/).first()).toBeVisible()
  })

  test('shows action links', async ({ page }) => {
    await expect(page.getByText('返回修改')).toBeVisible()
    await expect(page.getByText('重新查看失败动画')).toBeVisible()
  })
})
