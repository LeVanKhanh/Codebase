import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, homeTitle, measureColours, unreadableTexts } from './testing'

// What only a real browser can show of First visit: the pond, places, sizes, contrast, the keyboard and the clock. The rest is in src/app/FirstVisitPage.test.ts.

const pond = (page: Page) => page.getByRole('main').locator('canvas')
const heading = (page: Page, name: string) => page.getByRole('main').getByRole('heading', { name, exact: true })
const block = (page: Page, name: string) => page.getByRole('main').getByRole('region', { name, exact: true })

/** For a test that names the time zone: the one of the real API may be another for a moment, because of e2e/settings.spec.ts. */
const setTimeZone = (page: Page, timeZone: string) =>
  page.route('**/api/v1/site-settings', (route) => route.fulfill({ json: { language: 'device', appearance: 'ByDevice', timeZone } }))

async function openFirstVisit(page: Page, title = 'Watch the fish'): Promise<void> {
  await page.goto('/first-visit')
  await expect(heading(page, title)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** The food in the pond, by its colour: how many dots of the screen it covers, and where its middle is, in parts of the pond. */
const foodIn = (page: Page) =>
  pond(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    let [dots, x, y] = [0, 0, 0]
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 255 || data[i + 1] !== 202 || data[i + 2] !== 100 || data[i + 3] !== 255) continue
      dots++
      x += (i / 4) % width
      y += Math.floor(i / 4 / width)
    }
    return { dots, x: x / dots / width, y: y / dots / height }
  })
/** A single dot can have this colour by chance, at the edge of a fish. */
const hasFood = async (page: Page) => (await foodIn(page)).dots > 20
const picture = (page: Page) => pond(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
const isMoving = async (page: Page) => {
  const before = await picture(page)
  await page.waitForTimeout(300)
  return (await picture(page)) !== before
}

test('VIS_ANY_PAG_HP_003: the fish come and eat the food where it was dropped', async ({ page }) => {
  await openFirstVisit(page)
  await expect.poll(() => isMoving(page)).toBe(true)
  expect(await hasFood(page)).toBe(false)
  const { width, height } = (await pond(page).boundingBox())!
  await pond(page).click({ position: { x: width * 0.1, y: height * 0.4 } })
  const food = await foodIn(page)
  expect(food.dots).toBeGreaterThan(20)
  expect(food.x).toBeCloseTo(0.1, 1)
  expect(food.y).toBeCloseTo(0.4, 1)
  await expect.poll(() => hasFood(page), { timeout: 20_000 }).toBe(false)
})

test('VIS_ANY_PAG_HP_002: it starts at its top, and so does the page after it', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
  await page.mouse.move(600, 300)
  await page.mouse.wheel(0, 90)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await page.getByRole('main').getByRole('link', { name: 'First visit' }).click()
  await expect(heading(page, 'Watch the fish')).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.getByRole('button', { name: 'Visit us' }).click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: homeTitle })).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('VIS_ANY_PAG_HP_005, VIS_ANY_PAG_BR_005: only "Open the map" asks another site, in a new tab', async ({ page, context }) => {
  const elsewhere: string[] = []
  context.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== 'localhost') elsewhere.push(request.url())
  })
  await context.route(/^https:\/\/www\.google\.com\//, (route) => route.fulfill({ contentType: 'text/html', body: 'The map' }))
  await openFirstVisit(page)
  await pond(page).click()
  for (const title of ['Choose a corner', 'First time at the shop?', 'Visit us']) await heading(page, title).scrollIntoViewIfNeeded()
  for (const image of await block(page, 'Choose a corner').getByRole('img').all())
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  expect(elsewhere).toEqual([])

  const [map] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Open the map' }).click()])
  await expect(map.getByText('The map')).toBeVisible()
  expect(map.url()).toMatch(/^https:\/\/www\.google\.com\/maps\//)
  await expect(heading(page, 'Watch the fish')).toBeAttached()
})

for (const { button, title } of [
  { button: 'Corners', title: 'Choose a corner' },
  { button: 'Visit us', title: 'Visit us' },
]) {
  test(`VIS_ANY_PAG_BR_001: "${button}" brings "${title}" into view, below the top of the page`, async ({ page }) => {
    // So low that the last block can go up to the top too.
    await page.setViewportSize({ width: 375, height: 450 })
    await openFirstVisit(page)
    await page.getByRole('button', { name: button }).click()
    await expect(heading(page, title)).toBeInViewport({ ratio: 1 })
    const top = (await page.getByRole('banner').boundingBox())!
    expect((await heading(page, title).boundingBox())!.y).toBeGreaterThanOrEqual(top.y + top.height)
  })
}

for (const { place, timezoneId, now, text } of [
  { place: 'Hanoi, at 10:00', timezoneId: 'Asia/Ho_Chi_Minh', now: '2026-01-15T03:00:00Z', text: 'Open now' },
  { place: 'Paris, at 2:00', timezoneId: 'Europe/Paris', now: '2026-01-15T01:00:00Z', text: 'Open now' },
  { place: 'Paris, at 16:00', timezoneId: 'Europe/Paris', now: '2026-01-15T15:00:00Z', text: /^Closed now, opens at 7:00\sAM$/ },
]) {
  test.describe(`from ${place}`, () => {
    test.use({ timezoneId })
    test('VIS_ANY_PAG_BR_002: the clock at the shop counts', async ({ page }) => {
      await page.clock.setFixedTime(new Date(now))
      await setTimeZone(page, 'Asia/Ho_Chi_Minh')
      await openFirstVisit(page)
      await expect(block(page, 'Visit us').getByText(text)).toBeVisible()
      await expect(block(page, 'Visit us').getByText('Asia / Ho Chi Minh (GMT+7)')).toBeVisible()
    })
  })
}

test('VIS_ANY_PAG_BR_003: for less motion the fish stand still, except to eat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFirstVisit(page)
  const drawn = () =>
    pond(page).evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
      return data.filter((value, index) => index % 4 === 3 && value > 200).length
    })
  await expect.poll(drawn).toBeGreaterThan(1000)
  expect(await isMoving(page)).toBe(false)
  await pond(page).click()
  expect(await hasFood(page)).toBe(true)
  expect(await isMoving(page)).toBe(true)
  await expect.poll(() => hasFood(page), { timeout: 20_000 }).toBe(false)
  await expect.poll(() => isMoving(page)).toBe(false)
  expect(await drawn()).toBeGreaterThan(1000)
})

test('the pond rests while nobody can see it', async ({ page }) => {
  await page.addInitScript(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...area) {
      document.documentElement.dataset.drawn = String(Number(document.documentElement.dataset.drawn ?? 0) + 1)
      clear.apply(this, area)
    }
  })
  /** How many pictures of the fish it draws in half a second. */
  const drawn = async () => {
    const count = () => page.evaluate(() => Number(document.documentElement.dataset.drawn))
    const before = await count()
    await page.waitForTimeout(500)
    return (await count()) - before
  }
  await page.setViewportSize({ width: 375, height: 450 })
  await openFirstVisit(page)
  await expect.poll(drawn).toBeGreaterThan(5)
  await page.getByRole('button', { name: 'Visit us' }).click()
  await expect.poll(drawn).toBe(0)
  await pond(page).scrollIntoViewIfNeeded()
  await expect.poll(drawn).toBeGreaterThan(5)
})

test('the fish stay sharp when the window moves to a sharper screen', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: null, deviceScaleFactor: undefined })
  const page = await context.newPage()
  const screen = await context.newCDPSession(page)
  // The browser tells the page about another screen only when the window changes its width too. The pond has its full size at both widths.
  const moveTo = (deviceScaleFactor: number, width: number) =>
    screen.send('Emulation.setDeviceMetricsOverride', { width, height: 720, deviceScaleFactor, mobile: false })
  const look = () => pond(page).evaluate((canvas: HTMLCanvasElement) => ({ size: [canvas.clientWidth, canvas.clientHeight], dots: canvas.width / canvas.clientWidth }))
  await moveTo(1, 1600)
  await openFirstVisit(page)
  await expect.poll(async () => (await look()).dots).toBe(1)
  const { size } = await look()
  await moveTo(2, 1620)
  await expect.poll(look).toEqual({ size, dots: 2 })
  await context.close()
})

for (const { width, corners, pictures, blocks } of [
  { width: 539, corners: 'below each other', pictures: 'above', blocks: 'below each other' },
  { width: 540, corners: 'below each other', pictures: 'on the left', blocks: 'below each other' },
  { width: 979, corners: 'below each other', pictures: 'on the left', blocks: 'below each other' },
  { width: 980, corners: 'side by side', pictures: 'above', blocks: 'side by side' },
]) {
  test(`VIS_ANY_PAG_EC_003: at ${width} pixels the corners are ${corners}, their pictures ${pictures}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openFirstVisit(page)
    type Box = { x: number; y: number; width: number; height: number }
    const place = (one: Box, other: Box) =>
      other.x >= one.x + one.width - 1 ? 'side by side' : other.y >= one.y + one.height - 1 ? 'below each other' : 'on top of each other'
    const cards = await block(page, 'Choose a corner').getByRole('listitem').all()
    expect(cards).toHaveLength(3)
    const boxes = await Promise.all(cards.map(async (card) => (await card.boundingBox())!))
    expect([place(boxes[0]!, boxes[1]!), place(boxes[1]!, boxes[2]!)]).toEqual([corners, corners])
    for (const card of cards) {
      const image = (await card.getByRole('img').boundingBox())!
      const text = (await card.getByRole('heading').boundingBox())!
      expect(place(image, text)).toBe(pictures === 'above' ? 'below each other' : 'side by side')
      expect(image.width).toBeGreaterThan(100)
      expect(image.height).toBeGreaterThan(80)
    }
    const [steps, visit] = [(await block(page, 'First time at the shop?').boundingBox())!, (await block(page, 'Visit us').boundingBox())!]
    expect(place(steps, visit)).toBe(blocks)
  })
}

for (const key of ['Enter', 'Space']) {
  test(`VIS_ANY_PAG_EC_004: with the keyboard only, and ${key} on the pond`, async ({ page }) => {
    await openFirstVisit(page)
    const reached: string[] = []
    for (let i = 0; i < 30 && reached.length < 5; i++) {
      await page.keyboard.press('Tab')
      const focused = page.locator('main :is(a, button, canvas):focus')
      if ((await focused.count()) === 0) continue
      await expect.poll(() => focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      const isPond = await focused.evaluate((element) => element.matches('canvas'))
      reached.push(isPond ? 'the pond' : (await focused.innerText()).trim())
      if (!isPond) continue
      const before = await page.evaluate(() => scrollY)
      await page.keyboard.press(key)
      const food = await foodIn(page)
      expect(food.dots).toBeGreaterThan(20)
      expect(food.x).toBeCloseTo(0.5, 1)
      expect(food.y).toBeCloseTo(0.5, 1)
      expect(await page.evaluate(() => scrollY)).toBe(before)
    }
    expect(reached).toEqual(['Corners', 'Visit us', 'the pond', '0900 000 000', 'Open the map'])
  })
}

for (const { language, locale, title } of [
  { language: 'English', locale: 'en-US', title: 'Watch the fish' },
  { language: 'Vietnamese', locale: 'vi-VN', title: 'Ngắm cá' },
]) {
  test.describe(`on a small phone, in ${language}`, () => {
    test.use({ locale, viewport: { width: 375, height: 667 }, hasTouch: true })

    test('VIS_ANY_PAG_EC_005: everything can be read, touched and scrolled', async ({ page }) => {
      await setTimeZone(page, 'America/Argentina/Rio_Gallegos')
      await openFirstVisit(page, title)
      // One of the longest names.
      await expect(page.getByText('America / Argentina / Rio Gallegos (GMT-3)')).toBeVisible()
      expect(await unreadableTexts(page.locator('body'))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
      const controls = page.locator('main :is(a, button, canvas)')
      await expect(controls).toHaveCount(5)
      const sizes = await controls.evaluateAll((all) => all.map((control) => control.getBoundingClientRect()).map(({ width, height }) => Math.min(width, height)))
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44)

      const { x, y, width, height } = (await pond(page).boundingBox())!
      const finger = { x: x + width / 2, y: y + height / 2 }
      const browser = await page.context().newCDPSession(page)
      await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] })
      for (let up = 20; up <= 200; up += 20) await browser.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: finger.y - up }] })
      await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
      expect(await hasFood(page)).toBe(false)
    })
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`VIS_ANY_PAG_EC_006: every text is easy to read in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await setTimeZone(page, 'Asia/Ho_Chi_Minh')
    await openFirstVisit(page)
    await expect(block(page, 'Visit us').getByText('Asia / Ho Chi Minh (GMT+7)')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
    const expectReadable = async (...expected: string[]) => {
      const { texts } = await measureColours(page, { everyText: true })
      expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(expected))
      expect(texts.filter(({ contrast }) => contrast < 4.5)).toEqual([])
    }
    await expectReadable('Your first visit', 'Watch the fish', 'Corners', 'Visit us', 'Find a seat', '1', 'Address', 'Asia / Ho Chi Minh (GMT+7)', '0900 000 000', 'Open the map')
    for (const control of [page.getByRole('button', { name: 'Corners' }), page.getByRole('button', { name: 'Visit us' }), page.getByRole('link', { name: 'Open the map' })]) {
      await control.hover()
      await control.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
      await expectReadable((await control.innerText()).trim())
    }
  })
}
