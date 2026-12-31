import { expect, test, type Page } from '@playwright/test'
import { signIn, unreadableTexts } from './testing'

// What only a real browser can show of the languages: whether longer texts fit. The rules are in src/app/site-tests/languages.test.ts.

const orders = ['Pending', 'Confirmed', 'Cancelled'].map((status, index) => ({
  orderId: index + 1,
  number: `ORD-2026-00000${index + 1}`,
  status,
  placedDate: '2026-12-30T10:00:00Z',
  total: 1234.5,
  currency: 'EUR',
}))
const product = {
  productId: 1,
  sku: 'CAPPU',
  name: 'Cappuccino',
  description: 'Espresso, bọt sữa nóng',
  picture: 'cappuccino.webp',
  canBeOrdered: true,
  stockQuantity: 1200,
  price: 1234.5,
  currency: 'EUR',
}
const withoutPrice = { ...product, productId: 2, sku: 'MOCHA', name: 'Mocha', picture: null, canBeOrdered: false, currency: null }
const soldOut = { ...product, productId: 3, sku: 'LATTE', name: 'Latte', canBeOrdered: false, stockQuantity: 0 }
const list = (items: object[]) => ({ currentPage: 1, totalItems: items.length, totalPages: 1, items })

/** Data with long numbers, the same in each run. Signing in and "who am I" are those of the API. */
async function fakeData(page: Page, isCustomer: boolean): Promise<void> {
  const answers: [RegExp, object, number?][] = [
    [/^\/api\/v1\/products$/, list([product, withoutPrice, soldOut])],
    [/^\/api\/v1\/categories$/, [{ categoryId: 1, name: 'Coffee', description: null }]],
    [/^\/api\/v1\/orders$/, list(orders)],
    [/^\/api\/v1\/orders\/1$/, { ...orders[0], lines: [{ productId: 1, productName: 'Cappuccino', quantity: 1200, unitPrice: 1234.5 }] }],
    isCustomer
      ? [/^\/api\/v1\/customers\/me$/, { customerId: 1, email: 'e2e-languages@example.com', fullName: 'Alice Martin' }]
      : [/^\/api\/v1\/customers\/me$/, { title: 'Not Found', status: 404, detail: 'Please register as a customer first.', errorCode: 'CUSTOMER_NOT_REGISTERED' }, 404],
  ]
  for (const [path, json, status = 200] of answers) await page.route((url) => path.test(url.pathname), (route) => route.fulfill({ status, json }))
}

const everything = (page: Page) => page.locator('body')

for (const { language, locale, names } of [
  { language: 'English', locale: 'en-US', names: { add: 'Add Cappuccino', adjust: 'Adjust the stock of Cappuccino', menu: 'Open navigation' } },
  { language: 'Vietnamese', locale: 'vi-VN', names: { add: 'Thêm Cappuccino', adjust: 'Chỉnh tồn kho của Cappuccino', menu: 'Mở điều hướng' } },
]) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use({ locale, viewport: { width: 375, height: 667 } })

    test.beforeEach(async ({ page }) => {
      await page.goto('/sign-in')
      await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))
    })

    /** Signed in, as an administrator: that is the page with the most on it. */
    async function openPage(page: Page, url: string, { isCustomer = true } = {}): Promise<void> {
      await fakeData(page, isCustomer)
      await page.goto(`/sign-in?redirect=${url}`)
      await signIn(page, { email: 'e2e-languages@example.com', name: 'Alice Martin', isAdmin: true })
      await expect(page).toHaveURL(url)
      await expect(page.locator('h1')).toBeVisible()
    }

    async function openBag(page: Page, isCustomer: boolean): Promise<void> {
      await openPage(page, '/products', { isCustomer })
      await page.getByRole('button', { name: names.add }).click()
      // The confirmation lies over the page until it is closed. With the keyboard: a click waits until it stands still, and by then it may be gone.
      const confirmation = page.locator('[data-slot="viewport"] li')
      await confirmation.getByRole('button').press('Enter')
      await expect(confirmation).toHaveCount(0)
      await page.getByRole('button', { name: names.menu }).click()
      await page.getByRole('dialog').locator('a[href="/cart"]').click()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByRole('main').getByRole('button').last()).toBeVisible()
    }

    test('LNG_ANY_SIT_EC_001: the sign-in page can be read', async ({ page }) => {
      await expect(page.getByLabel('E-mail')).toBeVisible()
      expect(await unreadableTexts(everything(page))).toEqual([])
    })

    for (const { name, url, sign } of [
      { name: 'Home', url: '/', sign: 'h1' },
      { name: 'the list of products', url: '/products', sign: 'article:has-text("Mocha")' },
      { name: 'the articles', url: '/articles', sign: 'main article' },
      { name: 'an article', url: '/articles/khu-vuon-bi-mat', sign: 'main article' },
      { name: 'the bag, empty', url: '/cart', sign: 'main a' },
      { name: 'the orders', url: '/orders', sign: 'td:has-text("ORD-2026-000003")' },
      { name: 'an order', url: '/orders/1', sign: 'main li' },
      { name: 'an address that is unknown', url: '/tea/ceremony', sign: 'h1' },
      { name: 'the site settings', url: '/site-settings', sign: 'main form' },
    ]) {
      test(`LNG_ANY_SIT_EC_001: ${name} can be read`, async ({ page }) => {
        await openPage(page, url)
        await expect(page.locator(sign).first()).toBeVisible()
        expect(await unreadableTexts(everything(page))).toEqual([])
      })
    }

    for (const { name, isCustomer } of [
      { name: 'the bag, with a cappuccino', isCustomer: true },
      { name: 'the form to register', isCustomer: false },
    ]) {
      test(`LNG_ANY_SIT_EC_001: ${name} can be read`, async ({ page }) => {
        await openBag(page, isCustomer)
        expect(await unreadableTexts(everything(page))).toEqual([])
      })
    }

    test('LNG_ANY_SIT_EC_001: the menu and the dialog to adjust the stock can be read', async ({ page }) => {
      await openPage(page, '/products')
      await page.getByRole('button', { name: names.menu }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      await expect.poll(async () => (await dialog.boundingBox())?.x).toBe(0)
      expect(await unreadableTexts(dialog)).toEqual([])
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()

      await page.getByRole('button', { name: names.adjust }).click()
      await dialog.locator('input').fill('0')
      await dialog.locator('button[type="submit"]').click()
      await expect(dialog.locator('input')).toHaveAttribute('aria-invalid', 'true')
      expect(await unreadableTexts(dialog)).toEqual([])
    })
  })
}
