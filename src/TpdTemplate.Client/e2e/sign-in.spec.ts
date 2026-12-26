import { expect, test, type Page } from '@playwright/test'

// What only a real browser can show: places, colours and tabs. The rules of signing in are in src/app/App.test.ts.

async function signIn(page: Page): Promise<void> {
  await page.getByLabel('E-mail').fill('e2e-sign-in@example.com')
  await page.getByLabel('Name', { exact: true }).fill('E2E User')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

/** The page as it is when connected to Google, with a stand-in for the button that Google draws. */
async function connectGoogle(page: Page): Promise<void> {
  // Vite adds a time to the address of a file that has changed since it started.
  await page.route(/\/SignInPage\.vue(\?t=\d+)?$/, async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replaceAll('import.meta.env.VITE_GOOGLE_CLIENT_ID', '"e2e"')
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

/** The lowest contrast of a text that is in a colour of the shop, or on one, and how many there are. */
function shopContrast(page: Page): Promise<{ lowest: number; text: string; count: number }> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    // Lets the browser mix the layers, whatever notation a colour has.
    const paint = (layers: string[]) => {
      context.clearRect(0, 0, 1, 1)
      for (const layer of layers) {
        context.fillStyle = layer
        context.fillRect(0, 0, 1, 1)
      }
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const root = getComputedStyle(document.documentElement)
    const colour = (name: string) => root.getPropertyValue(name).trim()
    const shop = ['--ui-primary', '--ui-secondary'].map((name) => String(paint([colour(name)])))

    const found: { contrast: number; text: string }[] = []
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join('')
      if (!text || !element.checkVisibility() || element.matches('script, style')) continue
      const layers: string[] = []
      let onGradient = false
      for (let parent: HTMLElement | null = element; parent && !onGradient; parent = parent.parentElement) {
        const style = getComputedStyle(parent)
        layers.unshift(style.backgroundColor)
        onGradient = style.backgroundImage.includes('gradient')
      }
      const textColour = getComputedStyle(element).color
      const isShop = onGradient || shop.includes(String(paint([textColour]))) || layers.some((layer) => shop.includes(String(paint(['white', layer]))))
      if (!isShop) continue
      // On the gradient, the end where the text is harder to read counts.
      const bases = onGradient ? [colour('--shop-background'), colour('--shop-background-end')] : [colour('--ui-bg') || 'white']
      for (const base of bases) {
        const [light, dark] = [luminance(paint([base, ...layers])), luminance(paint([base, ...layers, textColour]))].sort((a, b) => b - a)
        found.push({ contrast: (light! + 0.05) / (dark! + 0.05), text })
      }
    }
    const worst = found.sort((a, b) => a.contrast - b.contrast)[0]
    return { lowest: worst?.contrast ?? 0, text: worst?.text ?? '', count: found.length }
  })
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
      // It is drawn over the picture, and must not disappear behind it.
      const html = page.locator('html')
      const before = await html.getAttribute('class')
      await page.getByRole('button', { name: /^Switch to (light|dark) mode$/ }).click()
      await expect(html).not.toHaveClass(before ?? '')
    })
  }

  test('SIN_ANY_USR_HP_004: on a small phone the Google button is visible without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await connectGoogle(page)
    await page.goto('/sign-in')
    const button = page.getByRole('button', { name: 'Sign in with Google' })
    await expect(button).toBeInViewport({ ratio: 1 })
    const picture = (await page.locator('main img').boundingBox())!
    expect(picture.y + picture.height).toBeLessThanOrEqual((await button.boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  })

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
    await page.addInitScript(() => {
      const useBlue = () => document.documentElement?.style.setProperty('--color-shop-primary-500', 'rgb(0, 0, 255)')
      document.addEventListener('DOMContentLoaded', useBlue)
    })
    const blue = 'rgb(0, 0, 255)'
    await page.goto('/sign-in')
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCSS('background-color', blue)
    await signIn(page)
    await expect(page.getByRole('button', { name: 'Add Domain-Driven Design to cart' })).toHaveCSS('color', blue)
  })

  for (const colorScheme of ['light', 'dark'] as const) {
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
      const expectReadable = async (atLeast: number) => {
        const { lowest, text, count } = await shopContrast(page)
        expect(count).toBeGreaterThanOrEqual(atLeast)
        expect(lowest, `"${text}" on ${page.url()}`).toBeGreaterThanOrEqual(4.5)
      }

      await page.goto('/sign-in')
      const submit = page.getByRole('button', { name: 'Sign in', exact: true })
      await expect(submit).toBeVisible()
      await expectReadable(6)
      await submit.hover()
      await submit.evaluate((button) => Promise.all(button.getAnimations().map((animation) => animation.finished)))
      await expectReadable(6)

      await signIn(page)
      const add = page.getByRole('button', { name: 'Add Domain-Driven Design to cart' })
      await expect(add).toBeVisible()
      await expectReadable(2)
      await add.click()

      await page.getByRole('link', { name: /Cart/ }).click()
      await expect(page.getByRole('button', { name: /Register|Place order/ })).toBeVisible()
      await expectReadable(2)

      await page.getByRole('link', { name: 'My orders' }).click()
      await expect(page.getByRole('link', { name: 'ORD-2026-000001' })).toBeVisible()
      await expectReadable(2)
    })
  }
})
