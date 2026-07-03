import { test, expect } from '@playwright/test'

test.describe('Day89 Lashing Rules', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/lashing-rules')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/lashing-rules')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('lashing-rule-check-page')).toBeVisible()
    await expect(
      page.getByText('夹角、倒八字和对称性规则').first(),
    ).toBeVisible()
  })

  test('shows evaluate button', async ({ page }) => {
    await expect(page.getByTestId('evaluate-rules-button')).toBeVisible()
  })

  test('shows connections summary', async ({ page }) => {
    await expect(page.getByTestId('connections-summary')).toBeVisible()
  })

  test('shows no result initially', async ({ page }) => {
    await expect(page.getByTestId('no-rule-result')).toBeVisible()
  })

  test('shows max angle 60 in config', async ({ page }) => {
    await expect(page.getByText('60°').first()).toBeVisible()
  })

  test('can execute rule check', async ({ page }) => {
    await page.getByTestId('evaluate-rules-button').click()
    await expect(page.getByTestId('rule-result-summary')).toBeVisible()
    await expect(page.getByTestId('overall-status')).toBeVisible()
  })

  test('shows all rule checks after evaluation', async ({ page }) => {
    await page.getByTestId('evaluate-rules-button').click()
    await expect(page.getByTestId('rule-check-angle_limit')).toBeVisible()
    await expect(
      page.getByTestId('rule-check-inverted_v_arrangement'),
    ).toBeVisible()
    await expect(
      page.getByTestId('rule-check-left_right_symmetry'),
    ).toBeVisible()
    await expect(
      page.getByTestId('rule-check-front_rear_symmetry'),
    ).toBeVisible()
  })

  test('shows next action after evaluation', async ({ page }) => {
    await page.getByTestId('evaluate-rules-button').click()
    await expect(page.getByTestId('next-action')).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('lashing-rule-operation-log')
    await expect(log.getByText(/view_lashing_rules/).first()).toBeVisible()
  })

  test('logs evaluate action', async ({ page }) => {
    await page.getByTestId('evaluate-rules-button').click()
    const log = page.getByTestId('lashing-rule-operation-log')
    await expect(log.getByText(/lashing_rules_passed/).first()).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(page.getByText(/Day89 只做/).first()).toBeVisible()
    await expect(page.getByText(/Day90 才做/).first()).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(
      page.getByText(/所有绑扎规则判定均为教学简化规则/),
    ).toBeVisible()
  })

  test('displays demo connection angles', async ({ page }) => {
    await expect(page.getByText(/28\.5°/).first()).toBeVisible()
  })
})
