import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, homeTitle, tooSmallToTouch, unreadableTexts } from './testing'

// What only a real browser can show of Home: places, sizes, contrast and the keyboard. Its rules are in src/app/HomePage.test.ts.

const block = (page: Page, title: string) => page.getByRole('main').getByRole('region', { name: title })
const today = (page: Page, title = 'Coffee of today') => block(page, title)
const message = (page: Page, title = 'Message of the morning') => block(page, title)

async function openHome(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByRole('main').getByText('Cà phê muối')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

for (const { width, place } of [
  { width: 679, place: 'below each other' },
  { width: 680, place: 'side by side' },
  { width: 1024, place: 'side by side' },
]) {
  test(`HOM_ANY_PAG_EC_001: at ${width} pixels the coffee of today and the message are ${place}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openHome(page)
    const left = (await today(page).boundingBox())!
    const right = (await message(page).boundingBox())!
    if (place === 'side by side') {
      expect(right.x).toBeGreaterThanOrEqual(left.x + left.width)
      expect(right.y).toBe(left.y)
    } else {
      expect(right.y).toBeGreaterThanOrEqual(left.y + left.height)
      expect(right.x).toBe(left.x)
    }
  })
}

/** The dev server gives the settings of the shop as a file of its own, here without a product of today. */
async function nameNoProduct(page: Page): Promise<void> {
  await page.route(/\/src\/shared\/shop\/shop\.ts(\?|$)/, async (route) => {
    const response = await route.fetch()
    const settings = await response.text()
    const changed = settings.replace(/\bproductOfToday:/, 'nothing:')
    expect(changed).not.toBe(settings)
    await route.fulfill({ response, body: changed })
  })
}

for (const { why, prepare, isAsked } of [
  {
    why: 'the catalogue does not have it',
    prepare: (page: Page) => page.route(/\/api\/v1\/products\?/, (route) => route.fulfill({ json: { currentPage: 1, totalItems: 0, totalPages: 0, items: [] } })),
    isAsked: true,
  },
  { why: 'the shop names none', prepare: nameNoProduct, isAsked: false },
]) {
  test(`HOM_ANY_PAG_BR_004: without a coffee of today, as ${why}, the message has the whole width`, async ({ page }) => {
    const asked: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/products?')) asked.push(request.url())
    })
    await prepare(page)
    await page.setViewportSize({ width: 1024, height: 900 })
    await page.goto('/')
    await expect(message(page)).toBeVisible()
    await expect(today(page)).toHaveCount(0)
    expect(asked.length > 0).toBe(isAsked)
    const opening = (await page.locator('main section').first().boundingBox())!
    const { x, width } = (await message(page).boundingBox())!
    expect({ x, width }).toEqual({ x: opening.x, width: opening.width })
  })
}

/** The lowest contrast between each text of the opening and what the browser really paints behind it. */
async function contrastsOfOpening(page: Page): Promise<{ text: string; contrast: number }[]> {
  const texts = page.locator('main section').first().locator('p, h1 > span, a > [data-slot="label"]')
  const results: { text: string; contrast: number }[] = []
  for (const text of await texts.all()) {
    const colour = await text.evaluate((element) => getComputedStyle(element).color)
    await text.evaluate((element) => element.style.setProperty('color', 'transparent', 'important'))
    const picture = (await page.screenshot({ clip: (await text.boundingBox())!, animations: 'disabled' })).toString('base64')
    await text.evaluate((element) => element.style.removeProperty('color'))
    const contrast = await page.evaluate(
      async ({ picture, colour }) => {
        const image = new Image()
        image.src = `data:image/png;base64,${picture}`
        await image.decode()
        const canvas = document.createElement('canvas')
        ;[canvas.width, canvas.height] = [image.width, image.height]
        const context = canvas.getContext('2d', { willReadFrequently: true })!
        const luminance = ([r, g, b]: number[]) => {
          const [red, green, blue] = [r!, g!, b!].map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
          return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
        }
        context.fillStyle = colour
        context.fillRect(0, 0, 1, 1)
        const ofText = luminance([...context.getImageData(0, 0, 1, 1).data])
        context.drawImage(image, 0, 0)
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
        let lowest = Infinity
        for (let i = 0; i < data.length; i += 4) {
          const behind = luminance([data[i]!, data[i + 1]!, data[i + 2]!])
          lowest = Math.min(lowest, (Math.max(ofText, behind) + 0.05) / (Math.min(ofText, behind) + 0.05))
        }
        return Math.round(lowest * 100) / 100
      },
      { picture, colour },
    )
    results.push({ text: (await text.innerText()).trim(), contrast })
  }
  return results
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [375, 1440]) {
    test(`HOM_ANY_PAG_EC_004: text on a white picture can be read in ${colorScheme} mode, ${width} pixels wide`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize({ width, height: 900 })
      let isReplaced = false
      await page.route(/\/shared\/shop\/picture\.webp(\?|$)|\/picture-[\w-]+\.webp$/, (route) => {
        isReplaced = true
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1300"><rect width="1000" height="1300" fill="#fff"/></svg>',
        })
      })
      await openHome(page)
      await expect.poll(() => page.locator('main section img').first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1000)
      expect(isReplaced).toBe(true)
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
      const contrasts = await contrastsOfOpening(page)
      expect(contrasts.map(({ text }) => text.toLowerCase())).toEqual(['coffee & books', 'the shop without a name, without sorrow,', 'the shop with you, with love', 'menu', 'read articles', 'first visit'])
      expect(contrasts.filter(({ contrast }) => contrast < 4.5)).toEqual([])
    })
  }
}

for (const { language, locale, titles } of [
  { language: 'English', locale: 'en-US', titles: ['Coffee of today', 'Message of the morning'] },
  { language: 'Vietnamese', locale: 'vi-VN', titles: ['Cà phê hôm nay', 'Lời nhắn ban mai'] },
]) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use({ locale, viewport: { width: 375, height: 667 } })

    test('HOM_ANY_PAG_EC_005: everything can be read and touched', async ({ page }) => {
      await openHome(page)
      await expect(today(page, titles[0])).toBeVisible()
      await expect(message(page, titles[1])).toBeVisible()
      expect(await unreadableTexts(page.locator('body'))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
      // Three buttons of the opening, one of the coffee, four articles, "See all", the book, and the five topics.
      await expect(page.locator('main a')).toHaveCount(10)
      await expect(page.locator('main button')).toHaveCount(5)
      expect(await tooSmallToTouch(page)).toEqual([])

      await page.route(/\/api\/v1\/products\?/, (route) => route.abort())
      await page.reload()
      // The client asks three times before it gives up.
      await expect(page.getByRole('main').getByRole('alert').getByRole('button')).toBeVisible({ timeout: 15_000 })
      expect(await tooSmallToTouch(page)).toEqual([])
      expect(await unreadableTexts(page.locator('body'))).toEqual([])
    })
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`HOM_ANY_PAG_EC_006: with the keyboard only, in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await openHome(page)
    await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
    const reached: string[] = []
    const samples = ['Có gì trong một ly cà phê sữa đá?', 'Khu vườn bí mật và niềm vui chăm chút', 'Đọc xong một chương, bạn nhớ điều gì?', 'Bàn nhỏ bên cửa sổ']
    const expected = [
      ...['Menu', 'Read articles', 'First visit', 'View menu', 'All', 'Coffee', 'Books', 'Knowledge', 'Essays'],
      ...samples.map((title) => `Read on ${title}`),
      ...['See all', 'What we thought of it'],
    ]
    for (let i = 0; i < 40 && reached.length < expected.length; i++) {
      await page.keyboard.press('Tab')
      const focused = page.locator('main :is(a, button):focus')
      if ((await focused.count()) === 0) continue
      // She sees where she is: 3 is what WCAG 2.2 asks for in 1.4.11.
      await expect.poll(() => focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      reached.push((await focused.textContent())!.replace(/\s+/g, ' ').trim())
    }
    expect(reached).toEqual(expected)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/articles/khu-vuon-bi-mat')
  })
}

test('HOM_ANY_PAG_HP_006: choosing a topic does not move the page', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  await openHome(page)
  const topics = page.getByRole('group', { name: 'Topic' })
  await topics.evaluate((row) => window.scrollBy(0, row.getBoundingClientRect().top - 200))
  const before = (await topics.boundingBox())!.y
  expect(before).toBeCloseTo(200, -1)
  // One article in place of four makes the page a lot shorter.
  await topics.getByRole('button', { name: 'Books' }).click()
  await expect(block(page, 'New articles').getByRole('article')).toHaveCount(1)
  expect((await topics.boundingBox())!.y).toBe(before)
  await topics.getByRole('button', { name: 'All' }).click()
  await expect(block(page, 'New articles').getByRole('article')).toHaveCount(4)
  expect((await topics.boundingBox())!.y).toBe(before)
})
