import { expect, test, type Locator, type Page } from '@playwright/test'
import { unreadableTexts } from './testing'

// What only a real browser can show of the menu: columns, sizes, colours, scrolling, letters and the keyboard. Its rules are in src/app/site-tests/products.test.ts.

const cards = (page: Page) => page.getByRole('article')
const category = (page: Page, name: string) => page.getByRole('group').getByRole('button', { name, exact: true })

async function openMenu(page: Page, url = '/products'): Promise<void> {
  await page.goto(url)
  await expect(cards(page).first()).toBeVisible()
}

/** The buttons that are hard to hit with a thumb. */
const tooSmallButtons = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button')]
      .filter((button) => button.checkVisibility())
      .map((button) => ({ name: button.ariaLabel ?? button.textContent, ...(button.getBoundingClientRect().toJSON() as DOMRect) }))
      .filter(({ width, height }) => width < 44 || height < 44)
      .map(({ name, width, height }) => `${name}: ${width} × ${height}`),
  )

for (const { width, columns } of [
  { width: 375, columns: 2 },
  { width: 799, columns: 2 },
  { width: 800, columns: 3 },
  { width: 1649, columns: 3 },
  { width: 1650, columns: 4 },
]) {
  test(`MEN_ANY_PRD_EC_001: at ${width} pixels the cards are in ${columns} columns`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openMenu(page)
    const { tops, shapes } = await page.evaluate(() => ({
      tops: [...document.querySelectorAll('main article')].map((card) => card.getBoundingClientRect().top),
      shapes: [...document.querySelectorAll('main article > :first-child')].map((picture) => {
        const { width, height } = picture.getBoundingClientRect()
        return Math.round((width / height) * 10) / 10
      }),
    }))
    expect(tops.filter((top) => top === tops[0])).toHaveLength(columns)
    expect(new Set(shapes)).toEqual(new Set([1.5]))
  })
}

for (const { language, locale } of [
  { language: 'English', locale: 'en-US' },
  { language: 'Vietnamese', locale: 'vi-VN' },
]) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use({ locale, viewport: { width: 375, height: 667 } })

    test('MEN_ANY_PRD_EC_002: everything can be read and touched', async ({ page }) => {
      await openMenu(page)
      expect(await unreadableTexts(page.locator('main ul'))).toEqual([])

      await category(page, 'Trà trái cây').click()
      await expect(cards(page)).toHaveCount(2)
      await page.reload()
      await expect(cards(page)).toHaveCount(2)
      await expect(category(page, 'Trà trái cây')).toHaveAttribute('aria-pressed', 'true')
      await expect(category(page, 'Trà trái cây')).toBeInViewport({ ratio: 1 })
      expect(await unreadableTexts(page.locator('main ul'))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

      expect(await tooSmallButtons(page)).toEqual([])

      await cards(page).filter({ hasText: 'Trà đào' }).getByRole('button').click()
      const confirmation = page.getByRole('region').getByRole('listitem')
      await expect(confirmation).toContainText('Trà đào')
      await expect(confirmation.getByRole('button')).toBeVisible()
      expect(await tooSmallButtons(page)).toEqual([])

      await page.route(/\/api\/v1\/products\?/, (route) => route.abort())
      await page.reload()
      // The client asks three times before it gives up.
      await expect(page.getByRole('alert').getByRole('button')).toBeVisible({ timeout: 15_000 })
      expect(await tooSmallButtons(page)).toEqual([])
    })
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`MEN_ANY_PRD_BR_005: the colours of the shop are on the menu in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        for (const shade of ['500', '400']) {
          document.documentElement.style.setProperty(`--color-shop-primary-${shade}`, 'rgb(0, 0, 255)')
          document.documentElement.style.setProperty(`--color-shop-secondary-${shade}`, 'rgb(255, 165, 0)')
        }
      })
    })
    await openMenu(page)
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
    await expect(category(page, 'All')).toHaveCSS('background-color', 'rgb(0, 0, 255)')
    await expect(category(page, 'Matcha')).not.toHaveCSS('background-color', 'rgb(0, 0, 255)')
    await expect(page.getByRole('button', { name: 'Add Brownie' })).toHaveCSS('background-color', 'rgb(0, 0, 255)')
    await expect(page.getByText('₫38,000')).toHaveCSS('color', 'rgb(255, 165, 0)')
  })
}

test('MEN_ANY_PRD_EC_003: with the keyboard only', async ({ page }) => {
  await openMenu(page)
  /** Goes on with Tab until the element with this name has the focus, as somebody without a mouse does. */
  const reach = async (name: string) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate((wanted) => [document.activeElement?.ariaLabel, document.activeElement?.textContent?.trim()].includes(wanted), name)) return
    }
    throw new Error(`"${name}" cannot be reached`)
  }
  await reach('Search products')
  await page.keyboard.type('latte')
  await expect(cards(page)).toHaveCount(1)
  await reach('Matcha')
  await page.keyboard.press('Enter')
  await expect(category(page, 'Matcha')).toHaveAttribute('aria-pressed', 'true')
  await expect(cards(page)).toHaveCount(1)
  await reach('Add Matcha Latte')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: /^My bag/ })).toHaveText(/^My bag\s*1$/)
})

test('MEN_ANY_PRD_BR_003: the next page is seen from its first product', async ({ page }) => {
  const drinks = Array.from({ length: 24 }, (_, index) => ({
    productId: index + 1,
    sku: `D-${index + 1}`,
    name: `Drink ${index + 1}`,
    description: null,
    picture: null,
    canBeOrdered: true,
    stockQuantity: null,
    price: 30_000,
    currency: 'VND',
  }))
  await page.route(/\/api\/v1\/products\?/, (route) => {
    const number = Number(new URL(route.request().url()).searchParams.get('page'))
    return route.fulfill({ json: { currentPage: number, totalItems: 24, totalPages: 2, items: drinks.slice((number - 1) * 12, number * 12) } })
  })
  await page.setViewportSize({ width: 375, height: 667 })
  await openMenu(page)
  await page.getByRole('button', { name: 'Page 2' }).click()
  const first = page.getByRole('heading', { name: 'Drink 13' })
  await expect(first).toBeInViewport({ ratio: 1 })
  // Not behind the header, which stays at the top of the screen.
  const header = (await page.getByRole('banner').boundingBox())!
  await expect.poll(async () => (await cards(page).first().boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height)
})

test.describe('the letters of the headings', () => {
  test.use({ locale: 'vi-VN' })

  test('SHP_ANY_SIT_EC_002: are whole in Vietnamese, and nothing comes from another site', async ({ page }) => {
    const otherSites: string[] = []
    page.on('request', (request) => {
      if (!/^(https?|wss?):\/\/localhost[:/]|^(data|blob):/.test(request.url())) otherSites.push(request.url())
    })
    await page.route(/\/shared\/shop\/shop\.ts/, async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: (await response.text()).replaceAll('Coffee Shop', 'Quán Nước Ngọt') })
    })
    await openMenu(page)
    await page.evaluate(() => document.fonts.ready)

    // The fonts that the browser really draws each letter with: a letter that Lora lacks would add another one.
    const devTools = await page.context().newCDPSession(page)
    await devTools.send('DOM.enable')
    await devTools.send('CSS.enable')
    const { root } = await devTools.send('DOM.getDocument')
    const fontsOf = async (heading: Locator) => {
      await heading.evaluate((element) => element.setAttribute('data-measured', ''))
      const { nodeId } = await devTools.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-measured]' })
      await heading.evaluate((element) => element.removeAttribute('data-measured'))
      const { fonts } = await devTools.send('CSS.getPlatformFontsForNode', { nodeId })
      return fonts.map(({ familyName }) => familyName)
    }
    for (const [heading, text] of [
      [page.getByRole('banner').getByRole('link'), 'Quán Nước Ngọt'],
      [page.getByRole('heading', { level: 1 }), 'Thực đơn'],
      [page.getByRole('heading', { name: 'Cà phê muối' }), 'Cà phê muối'],
      [page.getByRole('heading', { name: 'Trà dâu hibiscus' }), 'Trà dâu hibiscus'],
    ] as const) {
      await expect(heading).toHaveText(text)
      const fonts = await fontsOf(heading)
      expect(fonts.length, text).toBeGreaterThan(0)
      expect(fonts.filter((font) => !font.startsWith('Lora')), text).toEqual([])
    }
    expect(otherSites).toEqual([])
  })
})
