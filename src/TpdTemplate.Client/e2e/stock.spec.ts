import { expect, test } from '@playwright/test'
import { signIn } from './testing'

test('an administrator adds units to the stock and takes them away again', async ({ page }) => {
  await page.goto('/sign-in?redirect=/products')
  await signIn(page, { email: 'e2e-stock@example.com', name: 'E2E Administrator', isAdmin: true })

  // Not the product that the order test buys: the tests run at the same time on one database.
  const card = page.getByRole('article').filter({ hasText: 'MT-LATTE' })
  const stock = card.getByText(/^In stock: \d+$/)
  await expect(stock).toBeVisible()
  const before = Number((await stock.textContent())!.replace(/\D/g, ''))

  const adjust = async (quantity: number) => {
    await card.getByRole('button', { name: 'Adjust the stock of Matcha Latte' }).click()
    await page.getByLabel('Units to add').fill(String(quantity))
    await page.getByRole('button', { name: 'Adjust stock' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  }

  await adjust(5)
  await expect(stock).toHaveText(`In stock: ${before + 5}`)

  // Taking them away leaves the stock as it was, so the test can run again on the same database.
  await adjust(-5)
  await expect(stock).toHaveText(`In stock: ${before}`)
})
