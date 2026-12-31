import { expect, test, type Page } from '@playwright/test'
import { effectiveBackground, homeTitle, measureColours, signIn } from './testing'

// What only a real browser can show: places, colours and tabs. The rules of signing in are in src/app/App.test.ts.

/** The page as it is when connected to Google, with a stand-in for the button that Google draws. */
async function connectGoogle(page: Page): Promise<void> {
  // The page as the dev server sends it, or as a build in development mode has it. Vite adds a time to the address of a file that has
  // changed since it started.
  await page.route(/\/SignInPage(\.vue|-[\w-]+\.js)(\?t=\d+)?$/, async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replaceAll('import.meta.env.VITE_GOOGLE_CLIENT_ID', '"e2e"')
      .replace('googleClientId:void 0', 'googleClientId:"e2e"')
    await route.fulfill({ response, body })
  })
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.google = { accounts: { id: { initialize() {}, renderButton(parent, { width }) {
        const button = document.createElement('button')
        button.textContent = 'Sign in with Google'
        button.style.cssText = 'height: 44px; width: ' + width + 'px'
        parent.append(button)
      } } } }`,
    }),
  )
}

test.describe('the sign-in page', () => {
  for (const { width, place } of [
    { width: 1440, place: 'right' },
    { width: 1024, place: 'right' },
    { width: 1023, place: 'above' },
  ]) {
    test(`SIN_ANY_USR_HP_003: at ${width} pixels the picture is ${place}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/sign-in')
      await expect(page.getByLabel('E-mail')).toBeVisible()
      // Read together: the card moves when the development form, a file of its own, arrives.
      const { picture, title } = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect
        return { picture: box('main img'), title: box('h1') }
      })

      if (place === 'right') {
        expect(picture.x).toBeGreaterThanOrEqual(title.x + title.width)
        expect(picture.x).toBeGreaterThanOrEqual(width / 2 - 10)
        expect(picture.height).toBeGreaterThan(picture.width)
      } else {
        expect(picture.y + picture.height).toBeLessThanOrEqual(title.y)
        expect(picture.width).toBeGreaterThan(picture.height)
      }
      // Both switches are together in the corner of the card, over the picture, and must not disappear behind it.
      const languageBox = (await page.getByRole('button', { name: 'Change language' }).boundingBox())!
      const modeBox = (await page.getByRole('button', { name: /^Switch to (light|dark) mode$/ }).boundingBox())!
      expect(Math.abs(languageBox.y - modeBox.y)).toBeLessThanOrEqual(1)
      expect(Math.abs(modeBox.x - (languageBox.x + languageBox.width))).toBeLessThanOrEqual(8)
      expect(Math.abs(picture.x + picture.width - (modeBox.x + modeBox.width))).toBeLessThanOrEqual(40)
      expect(Math.abs(modeBox.y - picture.y)).toBeLessThanOrEqual(40)
      await page.getByRole('button', { name: 'Change language' }).click()
      await expect(page.getByRole('menuitemcheckbox', { name: 'Tiếng Việt' })).toBeVisible()
      await page.keyboard.press('Escape')
      const html = page.locator('html')
      const before = await html.getAttribute('class')
      await page.getByRole('button', { name: /^Switch to (light|dark) mode$/ }).click()
      await expect(html).not.toHaveClass(before ?? '')
    })
  }

  for (const { language, locale } of [
    { language: 'English', locale: 'en-US' },
    { language: 'Vietnamese', locale: 'vi-VN' },
  ]) {
    test.describe(`in ${language}`, () => {
      test.use({ locale })
      test(`SIN_ANY_USR_HP_004: on a small phone the Google button is visible without scrolling, in ${language}`, async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 })
        await connectGoogle(page)
        await page.goto('/sign-in')
        await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))
        const button = page.getByRole('button', { name: 'Sign in with Google' })
        await expect(button).toBeInViewport({ ratio: 1 })
        const picture = (await page.locator('main img').boundingBox())!
        expect(picture.y + picture.height).toBeLessThanOrEqual((await button.boundingBox())!.y)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
      })
    })
  }

  test('SIGNIN:BR4: another tab asks for a sign-in of its own', async ({ page, context }) => {
    await page.goto('/orders')
    await signIn(page)
    await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()

    const otherTab = await context.newPage()
    await otherTab.goto('/orders')
    await expect(otherTab.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  })
})

test.describe('the colours of the shop', () => {
  test('SHP_ANY_SIT_HP_001: the tab shows the name before the site has started', async ({ request }) => {
    expect(await (await request.get('/')).text()).toContain('<title>Coffee Shop</title>')
  })

  test('SHP_ANY_SIT_HP_003: one change of the primary colour reaches every page', async ({ page }) => {
    // The two shades an owner replaces: of light and of dark mode. The menu is dark in both.
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.setProperty('--color-shop-primary-500', 'rgb(0, 0, 255)')
        document.documentElement.style.setProperty('--color-shop-primary-400', 'rgb(0, 0, 255)')
      })
    })
    const blue = 'rgb(0, 0, 255)'
    /** The elements that still have the wood of the sample shop, #7A4A2B or #D2A679. */
    const inWood = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('body, body *')]
          .filter((element) => {
            const { color, backgroundColor, borderTopColor } = getComputedStyle(element)
            return [color, backgroundColor, borderTopColor].some((value) => ['rgb(122, 74, 43)', 'rgb(210, 166, 121)'].includes(value))
          })
          .map((element) => element.outerHTML.slice(0, 200)),
      )
    const menu = page.getByRole('navigation', { name: 'Main' })

    await page.goto('/sign-in')
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCSS('background-color', blue)
    expect(await inWood()).toEqual([])

    await signIn(page)
    await menu.getByRole('link', { name: 'Menu' }).click()
    await expect(page.getByRole('button', { name: 'Add Brownie' })).toHaveCSS('background-color', blue)
    await expect(menu.getByRole('link', { name: 'Menu' })).toHaveCSS('color', blue)
    expect(await inWood()).toEqual([])

    await menu.getByRole('link', { name: 'My orders' }).click()
    await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'My orders' })).toHaveCSS('color', blue)
    expect(await inWood()).toEqual([])
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`SHP_ANY_SIT_HP_005: the page, the menu and an icon have their own colours in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.setProperty('--shop-background', 'rgb(1, 2, 3)')
          document.documentElement.style.setProperty('--shop-menu-background', 'rgb(4, 5, 6)')
          document.documentElement.style.setProperty('--shop-icon-home', 'rgb(7, 8, 9)')
        })
      })
      await page.goto('/')
      await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
      expect(await effectiveBackground(page.getByRole('main'))).toBe('rgb(1, 2, 3)')
      expect(await effectiveBackground(page.getByRole('navigation', { name: 'Main' }))).toBe('rgb(4, 5, 6)')
      const { icons } = await measureColours(page)
      expect(icons.find(({ item }) => item === 'Home')?.colour).toBe('7,8,9')
    })

    test(`SHP_ANY_SIT_EC_001: text is easy to read in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      // One order, so that the list has a link to look at.
      await page.route(/\/api\/v1\/orders\?/, (route) =>
        route.fulfill({
          json: {
            currentPage: 1,
            totalItems: 1,
            totalPages: 1,
            items: [{ orderId: 1, number: 'ORD-2026-000001', placedDate: '2026-12-26T08:00:00Z', status: 'Pending', total: 49.9, currency: 'EUR' }],
          },
        }),
      )
      /** The texts named here are among those that are measured, so that none is left out unnoticed. */
      const expectReadable = async (...expected: string[]) => {
        const { texts } = await measureColours(page)
        expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(expected))
        expect(texts.filter(({ contrast }) => contrast < 4.5), `on ${page.url()}`).toEqual([])
      }

      await page.goto('/sign-in')
      const submit = page.getByRole('button', { name: 'Sign in', exact: true })
      await expect(submit).toBeVisible()
      await expectReadable('Coffee Shop', 'Sign in', 'E-mail')
      await submit.hover()
      await submit.evaluate((button) => Promise.all(button.getAnimations().map((animation) => animation.finished)))
      await expectReadable('Sign in')

      await page.goto('/')
      await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Cà phê muối' })).toBeVisible()
      await expectReadable('Coffee Shop', 'Welcome!', 'Sign in', 'Shop', 'Home', 'Menu', 'My bag', 'Articles')
      await expectReadable('Coffee of today', 'Cà phê phin, kem muối', '₫35,000', 'View menu', 'Message of the morning', 'Nguyễn Bỉnh Khiêm')
      // The cover of a book has colours of its own: ART_ANY_PAG_EC_007 in articles.spec.ts.
      await expectReadable('Read articles', 'New articles', 'Books', '1 min read', 'Read on', 'See all', 'Suggested book', 'What we thought of it')

      await page.getByRole('link', { name: 'First visit' }).click()
      await expect(page.getByRole('heading', { name: 'Watch the fish' })).toBeVisible()
      await expectReadable('Your first visit', 'Corners', 'Visit us', 'The reading room, air-conditioned')

      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Articles' }).click()
      await expect(page.getByRole('heading', { name: 'Articles' })).toBeVisible()
      await expectReadable('All', 'Knowledge', 'Bàn nhỏ bên cửa sổ', '1 min read', 'Read on')
      await page.getByRole('link', { name: 'Read on Khu vườn' }).click()
      await expect(page.getByRole('link', { name: 'All articles' })).toBeVisible()
      await expectReadable('Books', 'All articles', 'Khu vườn bí mật và niềm vui chăm chút')

      await page.getByRole('link', { name: 'Sign in' }).click()
      await signIn(page, { name: 'Alice Martin', isAdmin: true })
      await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
      await expect(page.getByRole('complementary').getByText('Administrator')).toBeVisible()
      await expectReadable('AM', 'Alice Martin', 'Administrator', 'My account', 'My orders')

      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Menu' }).click()
      const add = page.getByRole('button', { name: 'Add Brownie' })
      await expect(add).toBeVisible()
      await expect(page.getByText('In stock: 50').first()).toBeVisible()
      await expectReadable('Menu', 'All', 'Matcha', 'Brownie', 'Sô cô la đen, bơ', '₫38,000', 'CK-BROWN')
      await add.click()

      await page.getByRole('link', { name: /^My bag/ }).click()
      await expect(page.getByRole('button', { name: /Register|Place order/ })).toBeVisible()
      await expectReadable('My bag', '1', 'Brownie')

      await page.getByRole('link', { name: 'My orders' }).click()
      await expect(page.getByRole('link', { name: 'ORD-2026-000001' })).toBeVisible()
      await expectReadable('My orders', 'ORD-2026-000001')
    })
  }
})
