import { test, expect } from '@playwright/test'

test.describe('Day90 Lashing Finish', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/lashing-finish')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/lashing-finish')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('lashing-finish-page')).toBeVisible()
    await expect(
      page.getByText('紧固葫芦和防磨衬垫收尾操作').first(),
    ).toBeVisible()
  })

  test('displays prerequisite checks', async ({ page }) => {
    await expect(page.getByTestId('prerequisite-checks')).toBeVisible()
    await expect(page.getByTestId('prereq-tools_available')).toBeVisible()
    await expect(
      page.getByTestId('prereq-preparation_sequence_completed'),
    ).toBeVisible()
    await expect(
      page.getByTestId('prereq-four_lashing_points_selected'),
    ).toBeVisible()
    await expect(
      page.getByTestId('prereq-wire_rope_connections_completed'),
    ).toBeVisible()
    await expect(page.getByTestId('prereq-lashing_rules_passed')).toBeVisible()
  })

  test('displays two finish steps', async ({ page }) => {
    await expect(
      page.getByTestId('finish-step-tighten_chain_hoist'),
    ).toBeVisible()
    await expect(
      page.getByTestId('finish-step-place_anti_wear_liner'),
    ).toBeVisible()
  })

  test('shows progress 0/2 initially', async ({ page }) => {
    await expect(page.getByText('0 / 2 步骤完成')).toBeVisible()
  })

  test('can complete tighten_chain_hoist', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '紧固葫芦收紧完成',
    )
  })

  test('blocks place_anti_wear_liner before tighten_chain_hoist', async ({
    page,
  }) => {
    await page.getByTestId('step-locked-place_anti_wear_liner').click()
    await expect(page.getByTestId('feedback-message')).toContainText('紧固葫芦')
  })

  test('can complete both steps', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    await page.getByTestId('step-action-place_anti_wear_liner').click()
    await expect(page.getByTestId('finish-completed-banner')).toBeVisible()
  })

  test('continue button disabled initially', async ({ page }) => {
    await expect(page.getByTestId('continue-button')).toBeDisabled()
  })

  test('continue button enabled after both steps', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    await page.getByTestId('step-action-place_anti_wear_liner').click()
    await expect(page.getByTestId('continue-button')).toBeEnabled()
  })

  test('shows no blocked reason when prerequisites pass', async ({ page }) => {
    await expect(page.getByTestId('blocked-reason')).not.toBeVisible()
  })

  test('can reset finish state', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    await page.getByTestId('reset-finish').click()
    const log = page.getByTestId('lashing-finish-operation-log')
    await expect(log.getByText(/lashing_finish_reset/).first()).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('lashing-finish-operation-log')
    await expect(log.getByText(/view_lashing_finish/).first()).toBeVisible()
  })

  test('logs tighten_chain_hoist action', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    const log = page.getByTestId('lashing-finish-operation-log')
    await expect(log.getByText(/tighten_chain_hoist/).first()).toBeVisible()
  })

  test('logs lashing_finish_completed', async ({ page }) => {
    await page.getByTestId('step-action-tighten_chain_hoist').click()
    await page.getByTestId('step-action-place_anti_wear_liner').click()
    const log = page.getByTestId('lashing-finish-operation-log')
    await expect(
      log.getByText(/lashing_finish_completed/).first(),
    ).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(page.getByText(/Day90 只做收尾操作/).first()).toBeVisible()
    await expect(
      page.getByText(/Day91 才做绑扎加固周模块验收/).first(),
    ).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(page.getByText(/所有收尾操作均为教学简化规则/)).toBeVisible()
  })
})
