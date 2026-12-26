import { expect, test, type Page } from '@playwright/test'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Name', { exact: true }).fill('E2E User')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('a new customer registers, places an order and cancels it', async ({ page }) => {
  await page.goto('/products')
  await signIn(page, `e2e-${Date.now()}@example.com`)

  await page.getByRole('button', { name: 'Add Mechanical keyboard to cart' }).click()
  await page.getByRole('link', { name: /Cart/ }).click()

  await page.getByLabel('Full name').fill('E2E User')
  await page.getByRole('button', { name: 'Register' }).click()

  // More than the seeded stock: the API refuses, and the user can correct the quantity.
  const quantity = page.getByLabel('Quantity of Mechanical keyboard')
  await quantity.fill('9999')
  await quantity.press('Enter')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('alert')).toContainText('Not enough stock for: HW-KEYB.')

  await quantity.fill('2')
  await quantity.press('Enter')
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page.getByRole('heading', { name: /^Order / })).toBeVisible()
  await expect(page.getByText('2 × Mechanical keyboard')).toBeVisible()

  // Cancelling gives the stock back, so the test can run again on the same database.
  await page.getByRole('button', { name: 'Cancel order' }).click()
  await expect(page.getByText('Cancelled')).toBeVisible()
})

test('the product filters live in the URL', async ({ page }) => {
  await page.goto('/products')
  await signIn(page, 'e2e-filters@example.com')

  await page.getByLabel('Search products').fill('BOOK')
  await expect(page).toHaveURL(/search=BOOK/)
  await expect(page.getByText('Mechanical keyboard')).toBeHidden()

  await page.reload()
  await expect(page.getByLabel('Search products')).toHaveValue('BOOK')
  await expect(page.getByText('Domain-Driven Design')).toBeVisible()
})

test('signing out returns to the sign-in page', async ({ page }) => {
  await page.goto('/orders')
  await signIn(page, 'e2e-signout@example.com')
  await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})
