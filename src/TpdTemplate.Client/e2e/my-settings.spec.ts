import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, measureColours, signIn, tooSmallToTouch, unreadableTexts } from './testing'

// What only a real browser, and the real API, can show of one's own settings. The rules are in src/app/site-tests/my-settings.test.ts and
// src/app/startVisit.test.ts.

/** Everybody here has an account of their own, which has no settings yet: tests run more than once on one database. */
const newEmail = () => `e2e-${crypto.randomUUID()}@example.com`
/** Its name says what is chosen too. */
const timeZone = (page: Page, chosen = '') => page.getByRole('button', { name: new RegExp(`^(Time zone|Múi giờ): ${chosen.replace(/[()+]/g, '\\$&')}`) })
const save = (page: Page) => page.getByRole('button', { name: /^(Save|Lưu)$/ })

async function openMySettings(page: Page, email = newEmail()): Promise<void> {
  await page.goto('/sign-in?redirect=/my-settings')
  await signIn(page, { email })
  await expect(save(page)).toBeVisible()
}

test.describe('with the real API', () => {
  test('MSC_ANY_SET_HP_002, MSF_ANY_SET_HP_002: what was saved is there on another device', async ({ page, browser }) => {
    const email = newEmail()
    await page.emulateMedia({ colorScheme: 'light' })
    await openMySettings(page, email)
    await page.getByText('Tiếng Việt', { exact: true }).click()
    await page.getByText('Dark', { exact: true }).click()
    await timeZone(page).click()
    await page.getByLabel('Search by region or city').fill('ho chi')
    await page.getByRole('option', { name: 'Asia / Ho Chi Minh (GMT+7)' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await save(page).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(save(page)).toBeDisabled()

    const phone = await browser.newPage({ colorScheme: 'light' })
    await phone.goto('/sign-in?redirect=/my-settings')
    await expect(phone.locator('html')).toHaveClass(/\blight\b/)
    await signIn(phone, { email })
    await expect(phone.locator('h1')).toHaveText('Cài đặt của tôi')
    await expect(phone.locator('html')).toHaveClass(/\bdark\b/)
    await expect(timeZone(phone, 'Asia / Ho Chi Minh (GMT+7)')).toBeVisible()
    await phone.reload()
    await expect(phone.locator('h1')).toHaveText('Cài đặt của tôi')
    await phone.close()
  })

  test('MSC_ANY_SET_HP_003: a switch saves too', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await openMySettings(page)
    const saved = page.waitForResponse((response) => response.url().endsWith('/users/me/settings') && response.request().method() === 'PATCH')
    await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect((await saved).status()).toBe(204)
    await expect(save(page)).toBeDisabled()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  })

  test('FOLLOW:BR3: settings that come late change another open tab, and not the one that asked', async ({ page, context, browser }) => {
    const email = newEmail()
    const phone = await browser.newPage({ colorScheme: 'light' })
    await openMySettings(phone, email)
    await phone.getByText('Dark', { exact: true }).click()
    await save(phone).click()
    await expect(phone.locator('html')).toHaveClass(/\bdark\b/)
    await phone.close()

    await page.emulateMedia({ colorScheme: 'light' })
    const other = await context.newPage()
    await other.emulateMedia({ colorScheme: 'light' })
    await other.goto('/')
    await expect(other.locator('html')).toHaveClass(/\blight\b/)
    await page.goto('/sign-in')
    await page.route('**/api/v1/users/me/settings', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.continue()
    })
    await signIn(page, { email })
    await expect(other.locator('html')).toHaveClass(/\bdark\b/)
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
    await page.unroute('**/api/v1/users/me/settings')
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`on a phone, in ${colorScheme} mode`, () => {
    test.use({ viewport: { width: 375, height: 667 } })

    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      // Something that is in this browser only, so that the page has every text it can have.
      await page.addInitScript(() => localStorage.setItem('tpdtemplate.language', 'en'))
      await openMySettings(page)
    })

    test('MSC_ANY_SET_BR_015: everything can be read and touched', async ({ page }) => {
      await expect(page.getByText('In this browser only, until you save')).toBeVisible()
      const { texts } = await measureColours(page, { everyText: true })
      expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(['My settings', 'Language', 'Default of the site', 'Time zone', 'Save']))
      expect(texts.filter(({ contrast }) => contrast < 4.5)).toEqual([])
      expect(await unreadableTexts(page.locator('main'))).toEqual([])
      // The round part of a choice is small, but all of its card can be touched.
      const heights = await page.locator('main label:has([role="radio"]), main form button:not([role="radio"])').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height))
      expect(heights).toHaveLength(10)
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)
      expect((await tooSmallToTouch(page)).filter((name) => !name.startsWith(':'))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

      await timeZone(page).click()
      const options = page.getByRole('option')
      await expect(options.first()).toBeVisible()
      const sizes = await options.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect))
      expect(sizes.length).toBeGreaterThan(300)
      expect(Math.min(...sizes.map(({ height }) => height))).toBeGreaterThanOrEqual(44)
      expect(Math.max(...sizes.map(({ right }) => right))).toBeLessThanOrEqual(375)
      const shortened = await options.evaluateAll((all) =>
        all.flatMap((one) => [one, ...one.querySelectorAll('*')].filter((part) => part.scrollWidth > part.clientWidth + 1 && getComputedStyle(part).display !== 'inline').map(() => one.textContent)),
      )
      expect(shortened).toEqual([])
      // One of the longest names, chosen: whole on the button too.
      await page.getByLabel('Search by region or city').fill('rio gallegos')
      await page.getByRole('option', { name: 'America / Argentina / Rio Gallegos (GMT-3)' }).click()
      await expect(timeZone(page, 'America / Argentina / Rio Gallegos')).toBeVisible()
      expect(await unreadableTexts(page.locator('main'))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    })

    test('MSC_ANY_SET_BR_015: with the keyboard only', async ({ page }) => {
      const focused = page.locator(':focus')
      // Held for a moment, as a finger does: the radio button is chosen while the key is down.
      const press = (key: string) => page.keyboard.press(key, { delay: 150 })
      await page.getByRole('radio', { name: 'English' }).focus()
      await press('ArrowRight')
      await expect(page.getByRole('radio', { name: 'Tiếng Việt' })).toBeChecked()
      expect(await focusRingContrast(page.locator('main label', { has: focused }))).toBeGreaterThanOrEqual(3)
      await press('Tab')
      await press('ArrowRight')
      await expect(page.getByRole('group', { name: 'Light or dark' }).getByRole('radio', { name: 'By device' })).toBeChecked()
      await press('Tab')
      await expect(timeZone(page, 'By device')).toBeFocused()
      expect(await focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      await press('Enter')
      await expect(page.getByLabel('Search by region or city')).toBeFocused()
      await page.keyboard.type('tokyo')
      await expect(page.getByRole('option')).toHaveCount(1)
      await press('ArrowDown')
      await press('Enter')
      await expect(timeZone(page, 'Asia / Tokyo (GMT+9)')).toBeFocused()
      await press('Tab')
      await expect(save(page)).toBeFocused()
      await press('Enter')
      await expect(page.getByText('Đã lưu cài đặt của bạn', { exact: true }).first()).toBeVisible()
      await expect(timeZone(page, 'Asia / Tokyo (GMT+9)')).toBeVisible()
    })
  })
}

test('MSC_ANY_SET_BR_009: on a phone the message about a switch can be read and closed', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await openMySettings(page)
  await page.route('**/api/v1/users/me/settings', (route) => route.abort())
  await page.getByRole('button', { name: /^Switch to/ }).click()
  const message = page.getByRole('listitem').filter({ hasText: 'Your choice is not in your account' })
  await expect(message).toBeVisible()
  expect(await unreadableTexts(message)).toEqual([])
  const close = message.getByRole('button')
  const box = (await close.boundingBox())!
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await close.click()
  await expect(message).toBeHidden()
})
