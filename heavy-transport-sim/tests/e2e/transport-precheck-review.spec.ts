import { test, expect } from '@playwright/test'

const itemIds = [
  'vehicle_selection',
  'route_selection',
  'vehicle_group',
  'cargo_loading',
  'lashing',
]

const itemTitles: Record<string, string> = {
  vehicle_selection: '配车结果',
  route_selection: '路线结果',
  vehicle_group: '车组结果',
  cargo_loading: '装车结果',
  lashing: '绑扎结果',
}

test.describe('Day93 Transport Precheck Review', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-precheck')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-precheck')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('transport-precheck-page')).toBeVisible()
    await expect(page.getByText('运输前复验').first()).toBeVisible()
  })

  test('displays all five precheck items', async ({ page }) => {
    // In mock, all items are passed
    for (const id of itemIds) {
      await expect(page.getByTestId(`passed-item-${id}`)).toBeVisible()
    }
  })

  test('displays item titles', async ({ page }) => {
    for (const title of Object.values(itemTitles)) {
      await expect(page.getByText(title).first()).toBeVisible()
    }
  })

  test('shows all items as passed initially', async ({ page }) => {
    for (const id of itemIds) {
      await expect(
        page.getByTestId(`item-status-${id}`).getByText('通过'),
      ).toBeVisible()
    }
  })

  test('shows enter transport animation button enabled', async ({ page }) => {
    await expect(
      page.getByTestId('enter-transport-animation-button'),
    ).toBeEnabled()
  })

  test('shows passed items section', async ({ page }) => {
    await expect(page.getByTestId('passed-items-section')).toBeVisible()
  })

  test('shows readiness badge as ready', async ({ page }) => {
    await expect(page.getByTestId('readiness-badge')).toContainText(
      '可以进入运输动画',
    )
  })

  test('shows readiness status', async ({ page }) => {
    await expect(page.getByTestId('readiness-status')).toContainText('就绪')
  })

  test('displays teaching scope: Day93 only', async ({ page }) => {
    await expect(
      page.getByText(/Day93 只做运输前复验页面/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope: Day94 not implemented', async ({ page }) => {
    await expect(
      page.getByText(/Day94 才做正确路线运输动画/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope: Day95 not implemented', async ({ page }) => {
    await expect(
      page.getByText(/Day95 才做错误路线障碍失败动画/).first(),
    ).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(
      page.getByText(/本系统运输前复验检查为教学简化门控/).first(),
    ).toBeVisible()
  })

  test('shows operation log', async ({ page }) => {
    await expect(
      page.getByTestId('transport-precheck-operation-log'),
    ).toBeVisible()
  })

  test('shows source module for each item', async ({ page }) => {
    await expect(
      page.getByText(/来源：vehicle-combinations/).first(),
    ).toBeVisible()
    await expect(page.getByText(/来源：route-survey/).first()).toBeVisible()
    await expect(
      page.getByText(/来源：trailer-selection/).first(),
    ).toBeVisible()
    await expect(page.getByText(/来源：cargo-placement/).first()).toBeVisible()
    await expect(page.getByText(/来源：lashing-finish/).first()).toBeVisible()
  })

  test('can click recheck button', async ({ page }) => {
    await page.getByTestId('recheck-button').click()
    const log = page.getByTestId('transport-precheck-operation-log')
    await expect(
      log.getByText(/collect_transport_precheck_items/).first(),
    ).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('transport-precheck-operation-log')
    await expect(log.getByText(/view_transport_precheck/).first()).toBeVisible()
  })

  test('displays teaching notes for each item', async ({ page }) => {
    await expect(
      page
        .getByText(/配车阶段确定适合运输大件货物的车辆类型和配置方案/)
        .first(),
    ).toBeVisible()
    await expect(
      page
        .getByText(/路线勘测阶段确定运输路线、检查障碍和获取路线建议/)
        .first(),
    ).toBeVisible()
    await expect(
      page
        .getByText(/车组配置阶段确定挂车轴线、液压支撑和最终车组方案/)
        .first(),
    ).toBeVisible()
    await expect(
      page
        .getByText(/货物装车阶段完成货物放置、重心检查、载荷反馈和装车评分/)
        .first(),
    ).toBeVisible()
    await expect(
      page
        .getByText(
          /绑扎加固阶段完成工具选择、准备顺序、绑扎点选择、钢丝绳连接、规则检查和收尾操作/,
        )
        .first(),
    ).toBeVisible()
  })
})
