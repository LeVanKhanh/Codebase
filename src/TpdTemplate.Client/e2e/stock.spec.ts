import { expect, test } from '@playwright/test'
import { signIn } from './testing'

test('an administrator adds units to the stock and takes them away again', async ({ page }) => {
  await page.goto('/products')
  await signIn(page, { email: 'e2e-stock@example.com', name: 'E2E Administrator', isAdmin: true })

  // Not the product that the order test buys: the tests run at the same time on one database.
  const row = page.getByRole('row').filter({ hasText: 'Domain-Driven Design' })
  const stock = row.getByRole('cell').nth(2)
  await expect(stock).toHaveText(/^\d+$/)
  const before = Number(await stock.textContent())

  const adjust = async (quantity: number) => {
    await row.getByRole('button', { name: 'Adjust the stock of Domain-Driven Design' }).click()
    await page.getByLabel('Units to add').fill(String(quantity))
    await page.getByRole('button', { name: 'Adjust stock' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  }

  await adjust(5)
  await expect(stock).toHaveText(String(before + 5))

  // Taking them away leaves the stock as it was, so the test can run again on the same database.
  await adjust(-5)
  await expect(stock).toHaveText(String(before))
})
