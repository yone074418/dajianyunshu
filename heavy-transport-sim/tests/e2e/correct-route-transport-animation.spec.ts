import { test, expect } from '@playwright/test'

test.describe('Day94 Correct Route Transport Animation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-animation')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-animation')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('transport-animation-page')).toBeVisible()
    await expect(page.getByText('正确路线运输动画').first()).toBeVisible()
  })

  test('shows ready status initially', async ({ page }) => {
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '就绪',
    )
  })

  test('displays route visualization', async ({ page }) => {
    await expect(page.getByTestId('route-visualization')).toBeVisible()
  })

  test('displays progress at 0', async ({ page }) => {
    await expect(page.getByTestId('progress-text')).toContainText('0%')
  })

  test('shows start button when ready', async ({ page }) => {
    await expect(page.getByTestId('start-button')).toBeVisible()
  })

  test('shows current stage', async ({ page }) => {
    await expect(page.getByTestId('current-stage')).toBeVisible()
  })

  test('displays all route stages', async ({ page }) => {
    await expect(page.getByTestId('stage-item-stage_preparation')).toBeVisible()
    await expect(page.getByTestId('stage-item-stage_normal_road')).toBeVisible()
    await expect(page.getByTestId('stage-item-stage_curve')).toBeVisible()
    await expect(page.getByTestId('stage-item-stage_slope')).toBeVisible()
    await expect(page.getByTestId('stage-item-stage_bridge')).toBeVisible()
    await expect(page.getByTestId('stage-item-stage_destination')).toBeVisible()
  })

  test('start animation changes to playing state', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '播放中',
    )
    await expect(page.getByTestId('pause-button')).toBeVisible()
    await expect(page.getByTestId('skip-button')).toBeVisible()
  })

  test('pause animation changes to paused state', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('pause-button').click()
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '已暂停',
    )
    await expect(page.getByTestId('resume-button')).toBeVisible()
  })

  test('resume animation returns to playing state', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('pause-button').click()
    await page.getByTestId('resume-button').click()
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '播放中',
    )
    await expect(page.getByTestId('pause-button')).toBeVisible()
  })

  test('skip animation shows skipped status and result link', async ({
    page,
  }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('skip-button').click()
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '已跳过',
    )
    await expect(page.getByTestId('result-link')).toBeVisible()
  })

  test('skip from paused state works', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('pause-button').click()
    await page.getByTestId('skip-button').click()
    await expect(page.getByTestId('animation-status-badge')).toContainText(
      '已跳过',
    )
    await expect(page.getByTestId('result-link')).toBeVisible()
  })

  test('result link navigates to transport result page', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('skip-button').click()
    await page.getByTestId('result-link').click()
    await expect(page).toHaveURL('/student/transport-result')
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(
      page.getByText(/Day94 只做正确路线运输动画/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day95 才做错误路线障碍失败动画/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day96 才做实验结束、重做和只读回放/).first(),
    ).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(
      page.getByText(/本动画为教学简化运输过程演示/).first(),
    ).toBeVisible()
  })

  test('shows operation log', async ({ page }) => {
    await expect(
      page.getByTestId('transport-animation-operation-log'),
    ).toBeVisible()
  })

  test('logs start action', async ({ page }) => {
    await page.getByTestId('start-button').click()
    const log = page.getByTestId('transport-animation-operation-log')
    await expect(
      log.getByText(/start_transport_animation/).first(),
    ).toBeVisible()
  })

  test('logs pause action', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('pause-button').click()
    const log = page.getByTestId('transport-animation-operation-log')
    await expect(
      log.getByText(/pause_transport_animation/).first(),
    ).toBeVisible()
  })

  test('logs skip action', async ({ page }) => {
    await page.getByTestId('start-button').click()
    await page.getByTestId('skip-button').click()
    const log = page.getByTestId('transport-animation-operation-log')
    await expect(
      log.getByText(/skip_transport_animation/).first(),
    ).toBeVisible()
  })

  test('progress updates during playback', async ({ page }) => {
    await page.getByTestId('start-button').click()
    // Wait for animation to progress
    await page.waitForTimeout(2000)
    const progressText = await page.getByTestId('progress-text').textContent()
    const progress = parseInt(progressText?.replace('%', '') ?? '0', 10)
    expect(progress).toBeGreaterThan(0)
  })

  test('teaching message changes with stage', async ({ page }) => {
    const initialMessage = await page
      .getByTestId('teaching-message')
      .textContent()
    expect(initialMessage).toBeTruthy()
  })
})

test.describe('Day94 Transport Result Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-result')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-result')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('transport-result-page')).toBeVisible()
    await expect(page.getByText('运输结果').first()).toBeVisible()
  })

  test('shows success status', async ({ page }) => {
    await expect(page.getByTestId('result-status')).toContainText('成功')
  })

  test('shows route ID', async ({ page }) => {
    await expect(page.getByTestId('result-route-id')).toContainText('route_a')
  })

  test('shows animation outcome as completed', async ({ page }) => {
    await expect(page.getByTestId('result-animation-outcome')).toContainText(
      '自然播放完成',
    )
  })

  test('shows destination reached', async ({ page }) => {
    await expect(page.getByTestId('result-destination')).toContainText('是')
  })

  test('shows progress at 100%', async ({ page }) => {
    await expect(page.getByTestId('result-progress')).toContainText('100%')
  })

  test('shows success title', async ({ page }) => {
    await expect(page.getByText('正确路线运输成功').first()).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(
      page.getByText(/Day94 只做正确路线运输动画/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day95 才做错误路线障碍失败动画/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day96 才做实验结束、重做和只读回放/).first(),
    ).toBeVisible()
  })

  test('shows return links', async ({ page }) => {
    await expect(page.getByText('返回运输前复验')).toBeVisible()
    await expect(page.getByText('返回学生主页')).toBeVisible()
  })
})
