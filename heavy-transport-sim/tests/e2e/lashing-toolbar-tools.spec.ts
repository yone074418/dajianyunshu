import { test, expect } from '@playwright/test'

const toolIds = [
  'rubber_pad',
  'ladder',
  'safety_belt',
  'steel_wire_rope',
  'chain_hoist',
  'anti_wear_liner',
]

const toolNames: Record<string, string> = {
  rubber_pad: '橡胶垫',
  ladder: '梯子',
  safety_belt: '安全带',
  steel_wire_rope: '钢丝绳',
  chain_hoist: '紧固葫芦',
  anti_wear_liner: '防磨衬垫',
}

test.describe('Day85 Lashing Toolbar Tools', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/student/lashing-tools')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/lashing-tools')
  })

  test('page loads with title', async ({ page }) => {
    await expect(page.getByTestId('lashing-tool-page')).toBeVisible()
    await expect(page.getByText('绑扎工具栏和工具说明')).toBeVisible()
  })

  test('displays all six tool cards', async ({ page }) => {
    for (const toolId of toolIds) {
      await expect(
        page.getByTestId(`lashing-tool-card-${toolId}`),
      ).toBeVisible()
    }
  })

  test('displays tool names', async ({ page }) => {
    for (const name of Object.values(toolNames)) {
      await expect(page.getByText(name).first()).toBeVisible()
    }
  })

  test('can view detail for each tool', async ({ page }) => {
    for (const toolId of toolIds) {
      await page.getByTestId(`view-detail-${toolId}`).click()
      await expect(page.getByTestId('lashing-tool-detail-panel')).toBeVisible()
      await expect(page.getByText(toolNames[toolId]).first()).toBeVisible()
      await page.getByTestId('close-detail').click()
      await expect(
        page.getByTestId('lashing-tool-detail-panel'),
      ).not.toBeVisible()
    }
  })

  test('can select each tool', async ({ page }) => {
    for (const toolId of toolIds) {
      await page.getByTestId(`select-${toolId}`).click()
    }
    await expect(page.getByTestId('selected-tools-list')).toBeVisible()
    for (const name of Object.values(toolNames)) {
      await expect(
        page.getByTestId('selected-tools-list').getByText(name),
      ).toBeVisible()
    }
  })

  test('can unselect a tool', async ({ page }) => {
    await page.getByTestId('select-rubber_pad').click()
    await expect(page.getByTestId('selected-tools-list')).toBeVisible()
    await page.getByTestId('unselect-rubber_pad').click()
    await expect(page.getByTestId('no-selected-tools')).toBeVisible()
  })

  test('duplicate selection is prevented', async ({ page }) => {
    await page.getByTestId('select-ladder').click()
    const card = page.getByTestId('lashing-tool-card-ladder')
    await expect(card.getByText('取消选择')).toBeVisible()
  })

  test('selected tool has visual distinction', async ({ page }) => {
    await page.getByTestId('select-rubber_pad').click()
    const card = page.getByTestId('lashing-tool-card-rubber_pad')
    await expect(card).toHaveCSS('border-color', 'rgb(37, 99, 235)')
  })

  test('clears all selections', async ({ page }) => {
    await page.getByTestId('select-rubber_pad').click()
    await page.getByTestId('select-ladder').click()
    await page.getByTestId('clear-selection').click()
    await expect(page.getByTestId('no-selected-tools')).toBeVisible()
  })

  test('logs view detail action', async ({ page }) => {
    await page.getByTestId('view-detail-chain_hoist').click()
    const log = page.getByTestId('lashing-tool-operation-log')
    await expect(
      log.getByText(/view_lashing_tool_detail/).first(),
    ).toBeVisible()
  })

  test('logs select action', async ({ page }) => {
    await page.getByTestId('select-steel_wire_rope').click()
    const log = page.getByTestId('lashing-tool-operation-log')
    await expect(log.getByText(/select_lashing_tool/).first()).toBeVisible()
  })

  test('logs unselect action', async ({ page }) => {
    await page.getByTestId('select-anti_wear_liner').click()
    await page.getByTestId('unselect-anti_wear_liner').click()
    const log = page.getByTestId('lashing-tool-operation-log')
    await expect(log.getByText(/unselect_lashing_tool/).first()).toBeVisible()
  })

  test('displays teaching scope statements', async ({ page }) => {
    await expect(page.getByText(/Day85 只做工具认识和选择/)).toBeVisible()
    await expect(page.getByText(/Day86 才做橡胶垫/)).toBeVisible()
    await expect(page.getByText(/Day87 之后才做四个绑扎点/)).toBeVisible()
    await expect(page.getByText(/Day88 实现钢丝绳连接/)).toBeVisible()
  })

  test('displays teaching disclaimer', async ({ page }) => {
    await expect(page.getByText(/所有绑扎判断均为教学规则/)).toBeVisible()
  })

  test('detail panel shows all required fields', async ({ page }) => {
    await page.getByTestId('view-detail-rubber_pad').click()
    const panel = page.getByTestId('lashing-tool-detail-panel')
    await expect(panel.getByText('工具类别')).toBeVisible()
    await expect(panel.getByText('工具用途')).toBeVisible()
    await expect(panel.getByText('使用场景')).toBeVisible()
    await expect(panel.getByText('操作注意事项')).toBeVisible()
    await expect(panel.getByText('常见错误提示')).toBeVisible()
    await expect(panel.getByText('后续关联步骤')).toBeVisible()
    await expect(panel.getByText('教学简化说明')).toBeVisible()
  })
})
