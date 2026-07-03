import { test, expect } from '@playwright/test'

test.describe('Day86 Lashing Preparation Sequence', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/lashing-sequence')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/lashing-sequence')
  })

  test('page loads with title', async ({ page }) => {
    await expect(
      page.getByTestId('lashing-preparation-sequence-page'),
    ).toBeVisible()
    await expect(page.getByText('橡胶垫、梯子、安全带操作顺序')).toBeVisible()
  })

  test('displays all three step cards', async ({ page }) => {
    await expect(
      page.getByTestId('sequence-step-place_rubber_pad'),
    ).toBeVisible()
    await expect(page.getByTestId('sequence-step-setup_ladder')).toBeVisible()
    await expect(
      page.getByTestId('sequence-step-wear_safety_belt'),
    ).toBeVisible()
  })

  test('displays step titles', async ({ page }) => {
    await expect(page.getByText('放置橡胶垫').first()).toBeVisible()
    await expect(page.getByText('使用梯子').first()).toBeVisible()
    await expect(page.getByText('佩戴安全带').first()).toBeVisible()
  })

  test('shows rubber_pad as current step initially', async ({ page }) => {
    await expect(page.getByTestId('current-step-label')).toContainText(
      '放置橡胶垫',
    )
  })

  test('shows progress as 0/3 initially', async ({ page }) => {
    await expect(page.getByText('0 / 3 步骤完成')).toBeVisible()
  })

  test('can complete rubber_pad step', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '橡胶垫已放置完成',
    )
  })

  test('blocks ladder when rubber_pad not completed', async ({ page }) => {
    await page.getByTestId('step-locked-setup_ladder').click()
    await expect(page.getByTestId('feedback-message')).toContainText('请先完成')
    await expect(page.getByTestId('feedback-message')).toContainText(
      '放置橡胶垫',
    )
  })

  test('blocks safety_belt when rubber_pad not completed', async ({ page }) => {
    await page.getByTestId('step-locked-wear_safety_belt').click()
    await expect(page.getByTestId('feedback-message')).toContainText('请先完成')
  })

  test('blocks safety_belt when only rubber_pad completed', async ({
    page,
  }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '橡胶垫已放置完成',
    )
    await page.getByTestId('step-locked-wear_safety_belt').click()
    await expect(page.getByTestId('feedback-message')).toContainText('请先完成')
    await expect(page.getByTestId('feedback-message')).toContainText('使用梯子')
  })

  test('can complete ladder after rubber_pad', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('step-action-setup_ladder').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '梯子已架设完成',
    )
  })

  test('can complete safety_belt after rubber_pad and ladder', async ({
    page,
  }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('step-action-setup_ladder').click()
    await page.getByTestId('step-action-wear_safety_belt').click()
    await expect(page.getByTestId('feedback-message')).toContainText(
      '安全带已佩戴完成',
    )
  })

  test('shows completed banner after all steps', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('step-action-setup_ladder').click()
    await page.getByTestId('step-action-wear_safety_belt').click()
    await expect(page.getByTestId('sequence-completed-banner')).toBeVisible()
  })

  test('shows blocked reason after jump attempt', async ({ page }) => {
    await page.getByTestId('step-locked-setup_ladder').click()
    await expect(page.getByTestId('blocked-reason')).toBeVisible()
  })

  test('logs view action on page load', async ({ page }) => {
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(
      log.getByText(/view_lashing_preparation_sequence/).first(),
    ).toBeVisible()
  })

  test('logs rubber_pad completion', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(
      log.getByText(/complete_rubber_pad_step/).first(),
    ).toBeVisible()
  })

  test('logs ladder completion', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('step-action-setup_ladder').click()
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(log.getByText(/complete_ladder_step/).first()).toBeVisible()
  })

  test('logs safety_belt completion as sequence_completed', async ({
    page,
  }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('step-action-setup_ladder').click()
    await page.getByTestId('step-action-wear_safety_belt').click()
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(log.getByText(/sequence_completed/).first()).toBeVisible()
  })

  test('logs jump_blocked action', async ({ page }) => {
    await page.getByTestId('step-locked-setup_ladder').click()
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(log.getByText(/jump_blocked/).first()).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(
      page.getByText(/Day86 只做准备工具顺序/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day87 才做四个绑扎点选择/).first(),
    ).toBeVisible()
    await expect(
      page.getByText(/Day88 才做钢丝绳连接/).first(),
    ).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(page.getByText(/所有绑扎判断均为教学规则/)).toBeVisible()
  })

  test('displays step descriptions', async ({ page }) => {
    await expect(page.getByText(/防滑.*缓冲/).first()).toBeVisible()
    await expect(page.getByText(/登高通道/).first()).toBeVisible()
    await expect(page.getByText(/安全带/).first()).toBeVisible()
  })

  test('can reset sequence', async ({ page }) => {
    await page.getByTestId('step-action-place_rubber_pad').click()
    await page.getByTestId('reset-sequence').click()
    const log = page.getByTestId('lashing-sequence-operation-log')
    await expect(log.getByText(/sequence_reset/).first()).toBeVisible()
    await expect(page.getByTestId('current-step-label')).toContainText(
      '放置橡胶垫',
    )
  })
})
