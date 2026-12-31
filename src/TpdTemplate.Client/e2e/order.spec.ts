import { expect, test } from '@playwright/test'
import { signIn } from './testing'

test('MEN_ANY_PRD_HP_005, SHP_ANY_SIT_HP_008: a visitor fills the bag, signs in, registers, places an order and cancels it', async ({ page }) => {
  await page.goto('/products')
  await page.getByRole('button', { name: 'Add Trà đào' }).click()
  await page.getByRole('link', { name: /^My bag/ }).click()
  await signIn(page, { email: `e2e-${Date.now()}@example.com` })
  await expect(page.getByRole('heading', { name: 'My bag' })).toBeVisible()

  await page.getByLabel('Full name').fill('E2E User')
  await page.getByRole('button', { name: 'Register' }).click()
  await expect(page.getByText('Your order is in VND.')).toBeVisible()

  // More than the seeded stock: the API refuses, and the user can correct the quantity.
  const quantity = page.getByLabel('Quantity of Trà đào')
  await quantity.fill('9999')
  await quantity.press('Enter')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('alert')).toContainText('Not enough stock for: TE-PEACH.')

  await quantity.fill('2')
  await quantity.press('Enter')
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page.getByRole('heading', { name: /^Order / })).toBeVisible()
  await expect(page.getByText('2 × Trà đào')).toBeVisible()
  await expect(page.getByRole('main')).toContainText('₫80,000')

  // Cancelling gives the stock back, so the test can run again on the same database.
  await page.getByRole('button', { name: 'Cancel order' }).click()
  await expect(page.getByText('Cancelled')).toBeVisible()
})

test('the search forgives missing accents and lives in the URL', async ({ page }) => {
  await page.goto('/products')
  await page.getByLabel('Search products').fill('ca phe sua da')
  await expect(page).toHaveURL(/search=ca/)
  await expect(page.getByRole('article')).toHaveCount(1)

  await page.reload()
  await expect(page.getByLabel('Search products')).toHaveValue('ca phe sua da')
  await expect(page.getByRole('article')).toHaveText(/^Cà phê sữa đá/)
})
