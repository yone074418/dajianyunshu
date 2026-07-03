import { expect, test } from '@playwright/test'

test.describe('Day78 cargo placement scene controls', () => {
  test('student can move cargo only inside allowed area and cannot pass vehicle zones', async ({
    page,
  }) => {
    await page.goto('/student/cargo-placement')
    await page.locator('#email').fill('student@test.com')
    await page.locator('#password').fill('password123')
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL('/student/cargo-placement')
    await expect(page.getByTestId('cargo-placement-page')).toBeVisible()
    await expect(page.getByTestId('cargo-placement-vehicle-deck')).toBeVisible()
    await expect(page.getByTestId('cargo-placement-allowed-area')).toBeVisible()
    await expect(page.getByTestId('cargo-placement-cargo')).toBeVisible()

    await page.getByTestId('move-positive-x').click()
    await expect(page.getByTestId('cargo-position-readout')).toContainText(
      'x: 1.00',
    )
    await expect(page.getByTestId('cargo-placement-feedback')).toContainText(
      'Movement accepted',
    )

    await page.getByTestId('move-outside-allowed-area').click()
    await expect(page.getByTestId('cargo-position-readout')).toContainText(
      'x: 1.00',
    )
    await expect(page.getByTestId('cargo-placement-feedback')).toContainText(
      'outside allowed area',
    )

    await page.getByTestId('reset-cargo-placement').click()
    await page.getByTestId('move-negative-z').click()
    await expect(page.getByTestId('cargo-position-readout')).toContainText(
      'z: 0.00',
    )
    await expect(page.getByTestId('cargo-placement-feedback')).toContainText(
      'collides with vehicle',
    )

    await page.getByTestId('reset-cargo-placement').click()
    await expect(page.getByTestId('cargo-position-readout')).toContainText(
      'x: 0.00',
    )
    await expect(
      page.getByTestId('cargo-placement-operation-log'),
    ).toContainText('reset_cargo_position')
    await expect(
      page.getByText(/Day79 center-of-gravity hints are not implemented/),
    ).toBeVisible()
    await expect(
      page.getByText(/Day80 load feedback is not implemented/),
    ).toBeVisible()
    await expect(
      page.getByText(/Day81 final correctness judgement is not implemented/),
    ).toBeVisible()
  })
})
