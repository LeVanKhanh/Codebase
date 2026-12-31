import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, measureColours, tooSmallToTouch, unreadableTexts } from './testing'

// What only a real browser can show of the articles: places, sizes, contrast, the keyboard and other sites. The rules are in src/app/site-tests/articles.test.ts.

const ARTICLE = '/articles/khu-vuon-bi-mat'
const samples = ['Có gì trong một ly cà phê sữa đá?', 'Khu vườn bí mật và niềm vui chăm chút', 'Đọc xong một chương, bạn nhớ điều gì?', 'Bàn nhỏ bên cửa sổ']
const topics = (page: Page) => page.getByRole('main').getByRole('group')

async function openPage(page: Page, url: string): Promise<void> {
  await page.goto(url)
  await expect(page.getByRole('main').getByRole('article').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

for (const { width, height } of [
  { width: 375, height: 667 },
  { width: 1360, height: 900 },
]) {
  test(`ART_ANY_PAG_BR_002: on ${width} × ${height} pixels choosing a topic does not move the page`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openPage(page, '/articles')
    await page.evaluate(() => window.scrollBy(0, 60))
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(60)
    const before = (await topics(page).boundingBox())!.y
    await topics(page).getByRole('button', { name: 'Coffee' }).click()
    await expect(page.getByRole('main').getByRole('article')).toHaveCount(1)
    await expect(page).toHaveURL('/articles?topic=coffee')
    // Long enough for a page that would move.
    await page.waitForTimeout(300)
    expect((await topics(page).boundingBox())!.y).toBe(before)

    // The next page is as high as it needs to be.
    await page.getByRole('link', { name: /^Read on/ }).click()
    await expect(page.getByRole('link', { name: 'All articles' })).toBeVisible()
    expect(await page.locator('main').evaluate((main) => main.style.minHeight)).toBe('')
  })
}

/** The dev server gives the text of an article as a file of its own: here "Bàn nhỏ bên cửa sổ" starts with a link. */
async function putLinkInText(page: Page, href: string, text: string): Promise<void> {
  await page.route(/ban-nho-ben-cua-so\.md\?.*article-text/, async (route) => {
    const response = await route.fetch()
    const link = { tag: 'p', children: [{ tag: 'a', href, children: [text] }] }
    const body = (await response.text()).replace('export default [', `export default [${JSON.stringify(link)},`)
    await route.fulfill({ response, body })
  })
}

test('NAV:BR18: Back from an address without an article returns to where one was', async ({ page }) => {
  await putLinkInText(page, '/articles/gone', 'Another article')
  const notFound = page.getByRole('heading', { name: 'Page not found' })
  const article = page.getByRole('heading', { name: samples[3] })
  await openPage(page, '/articles')
  await page.getByRole('link', { name: `Read on ${samples[3]}` }).click()
  await page.getByRole('link', { name: 'Another article' }).click()
  await expect(notFound).toBeVisible()
  await expect(page).toHaveURL('/articles/gone')
  await page.goBack()
  await expect(article).toBeVisible()
  await page.goForward()
  await expect(notFound).toBeVisible()
  await expect(page).toHaveURL('/articles/gone')
  await page.goBack()
  await expect(article).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/articles')
})

test('ART_ANY_PAG_BR_007: only a link in the text asks another site, in a new tab', async ({ page, context }) => {
  const elsewhere: string[] = []
  context.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== 'localhost') elsewhere.push(request.url())
  })
  await context.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Another site' }))
  await putLinkInText(page, 'https://example.com/rain', 'About rain')
  await openPage(page, '/articles')
  for (const image of await page.getByRole('main').locator('img').all()) {
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  }
  await page.getByRole('link', { name: `Read on ${samples[3]}` }).click()
  const link = page.getByRole('link', { name: 'About rain' })
  await expect(link).toBeVisible()
  expect(elsewhere).toEqual([])

  const [other] = await Promise.all([context.waitForEvent('page'), link.click()])
  await expect(other.getByText('Another site')).toBeVisible()
  expect(other.url()).toBe('https://example.com/rain')
  await expect(page.getByRole('heading', { name: samples[3] })).toBeVisible()
})

for (const { width, place } of [
  { width: 569, place: 'above' },
  { width: 570, place: 'on the left of' },
]) {
  test(`ART_ANY_PAG_EC_004: at ${width} pixels each picture is ${place} its text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openPage(page, '/articles')
    const cards = await page.getByRole('main').getByRole('article').all()
    expect(cards).toHaveLength(4)
    for (const card of cards) {
      const picture = (await card.locator('> div').first().boundingBox())!
      const text = (await card.getByRole('heading').boundingBox())!
      expect(picture.width).toBeGreaterThan(100)
      expect(picture.height).toBeGreaterThan(100)
      if (place === 'above') expect(text.y).toBeGreaterThanOrEqual(picture.y + picture.height)
      else {
        expect(text.x).toBeGreaterThanOrEqual(picture.x + picture.width)
        expect(text.y).toBeLessThan(picture.y + picture.height)
      }
    }
  })
}

for (const { language, locale } of [
  { language: 'English', locale: 'en-US' },
  { language: 'Vietnamese', locale: 'vi-VN' },
]) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use({ locale, viewport: { width: 375, height: 667 } })

    for (const { name, url, controls } of [
      { name: 'Articles', url: '/articles', controls: 9 },
      { name: 'an article', url: ARTICLE, controls: 1 },
    ]) {
      test(`ART_ANY_PAG_EC_006: ${name} can be read and touched`, async ({ page }) => {
        await openPage(page, url)
        await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))
        await expect(page.locator('main a, main button')).toHaveCount(controls)
        expect(await unreadableTexts(page.locator('body'))).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
        expect(await tooSmallToTouch(page)).toEqual([])
      })
    }
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const { name, url, among } of [
    { name: 'Articles', url: '/articles', among: ['All', 'Coffee', '1 min read', ...samples, 'Read on', 'The Secret Garden', 'F. H. Burnett'] },
    { name: 'an article', url: ARTICLE, among: ['All articles', 'Books', samples[1]!, 'Dec 30, 2026', 'The Secret Garden', 'F. H. Burnett'] },
  ]) {
    test(`ART_ANY_PAG_EC_007: every text of ${name} is easy to read in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await openPage(page, url)
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
      const { texts } = await measureColours(page, { everyText: true })
      expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(among))
      expect(texts.filter(({ contrast }) => contrast < 4.5)).toEqual([])
    })
  }

  test(`ART_ANY_PAG_EC_008: with the keyboard only, in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await openPage(page, '/articles')
    const expected = ['All', 'Coffee', 'Books', 'Knowledge', 'Essays', ...samples.map((title) => `Read on ${title}`)]
    const reached: string[] = []
    for (let i = 0; i < 40 && reached.length < expected.length; i++) {
      await page.keyboard.press('Tab')
      const focused = page.locator('main :is(a, button):focus')
      if ((await focused.count()) === 0) continue
      await expect.poll(() => focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      reached.push((await focused.textContent())!.replace(/\s+/g, ' ').trim())
    }
    expect(reached).toEqual(expected)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/articles/ban-nho-ben-cua-so')
  })
}
