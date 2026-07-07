import { test, expect } from '@playwright/test'

const resultIds = [
  'vehicle_selection',
  'route_selection',
  'vehicle_group',
  'cargo_loading',
  'lashing',
]

const resultTitles: Record<string, string> = {
  vehicle_selection: '配车结果',
  route_selection: '路线结果',
  vehicle_group: '车组结果',
  cargo_loading: '装车结果',
  lashing: '绑扎结果',
}

test.describe('Day92 Transport Summary', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/transport-summary')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/transport-summary')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('transport-summary-page')).toBeVisible()
    await expect(page.getByText('运输前关键结果汇总').first()).toBeVisible()
  })

  test('displays all five key results', async ({ page }) => {
    for (const id of resultIds) {
      await expect(page.getByTestId(`key-result-${id}`)).toBeVisible()
    }
  })

  test('displays result titles', async ({ page }) => {
    for (const title of Object.values(resultTitles)) {
      await expect(page.getByText(title).first()).toBeVisible()
    }
  })

  test('shows all results as missing initially', async ({ page }) => {
    for (const id of resultIds) {
      await expect(
        page.getByTestId(`result-status-${id}`).getByText('缺失'),
      ).toBeVisible()
    }
  })

  test('shows enter transport button disabled', async ({ page }) => {
    await expect(page.getByTestId('enter-transport-button')).toBeDisabled()
  })

  test('shows blocked reasons', async ({ page }) => {
    await expect(page.getByTestId('blocked-reasons')).toBeVisible()
  })

  test('shows missing reasons for each result', async ({ page }) => {
    for (const id of resultIds) {
      await expect(page.getByTestId(`missing-reason-${id}`)).toBeVisible()
    }
  })

  test('shows return links', async ({ page }) => {
    for (const id of resultIds) {
      await expect(page.getByTestId(`return-link-${id}`)).toBeVisible()
    }
  })

  test('shows readiness badge as not ready', async ({ page }) => {
    await expect(page.getByTestId('readiness-badge')).toContainText(
      '无法进入运输',
    )
  })

  test('can click recheck button', async ({ page }) => {
    await page.getByTestId('recheck-button').click()
    const log = page.getByTestId('transport-summary-operation-log')
    await expect(
      log.getByText(/collect_transport_key_results/).first(),
    ).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('transport-summary-operation-log')
    await expect(
      log.getByText(/view_transport_input_summary/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(
      page
        .getByText(/Day92 汇总配车、路线、车组、装车和绑扎五类关键结果/)
        .first(),
    ).toBeVisible()
    await expect(
      page
        .getByText(
          /Day93 运输前复验页面已由 \/student\/transport-precheck 承接/,
        )
        .first(),
    ).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(page.getByText(/运输前汇总检查为教学简化门控/)).toBeVisible()
  })

  test('displays stage names', async ({ page }) => {
    await expect(page.getByText('配车阶段').first()).toBeVisible()
    await expect(page.getByText('路线勘测阶段').first()).toBeVisible()
    await expect(page.getByText('车组配置阶段').first()).toBeVisible()
    await expect(page.getByText('货物装车阶段').first()).toBeVisible()
    await expect(page.getByText('绑扎加固阶段').first()).toBeVisible()
  })
})
