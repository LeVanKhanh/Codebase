import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, measureColours, signIn, tooSmallToTouch, unreadableTexts } from './testing'

// What only a real browser can show of the site settings. The rules are in src/app/site-tests/settings.test.ts and src/app/startVisit.test.ts.

interface Settings {
  language: string
  appearance: string
  timeZone: string
}
const UNCHANGED: Settings = { language: 'device', appearance: 'ByDevice', timeZone: 'Asia/Ho_Chi_Minh' }

/** Its name says what is chosen too. */
const timeZone = (page: Page, chosen = '') =>
  page.getByRole('button', { name: new RegExp(`^(Time zone of the shop|Múi giờ của quán): ${chosen.replace(/[()+]/g, '\\$&')}`) })
const searchTimeZone = (page: Page) => page.getByLabel(/^(Search by region or city|Tìm theo khu vực hoặc thành phố)$/)

/** An API of this test alone: the defaults of the real one would change every other test that runs at the same time. */
async function fakeSettings(page: Page, settings: Settings, delay = 0): Promise<void> {
  await page.route('**/api/v1/site-settings', async (route) => {
    if (route.request().method() === 'PATCH') {
      Object.assign(settings, route.request().postDataJSON())
      return route.fulfill({ status: 204 })
    }
    await new Promise((resolve) => setTimeout(resolve, delay))
    return route.fulfill({ json: settings })
  })
}

test('SSC_ADM_SET_HP_004, VIS_ANY_PAG_HP_005: with the real API, First visit names the time zone that was saved', async ({ page }) => {
  // Bangkok has the same clock: no day moves for the tests that use this database at the same time.
  const [bangkok, hoChiMinh] = ['Asia / Bangkok (GMT+7)', 'Asia / Ho Chi Minh (GMT+7)']
  const visitUs = page.getByRole('region', { name: 'Visit us' })

  async function save(city: string, typed: string): Promise<void> {
    await page.goto('/site-settings')
    await timeZone(page).click()
    const options = page.getByRole('option')
    await expect.poll(() => options.count()).toBeGreaterThan(300)
    await searchTimeZone(page).fill(typed)
    await expect(options).toHaveCount(1)
    await page.getByRole('option', { name: city }).click()
    const answer = page.waitForResponse((response) => response.request().method() === 'PATCH')
    await page.getByRole('button', { name: 'Save' }).click()
    expect((await answer).status()).toBe(204)
    expect(Object.keys((await answer).request().postDataJSON() as object)).toEqual(['timeZone'])
    await expect(page.getByText('The site settings are saved', { exact: true }).first()).toBeVisible()
  }

  await page.goto('/sign-in?redirect=/site-settings')
  await signIn(page, { email: 'e2e-settings@example.com', name: 'E2E Administrator', isAdmin: true })
  await expect(timeZone(page)).toBeVisible()
  // What an earlier run left behind when it was stopped half way.
  if (await timeZone(page, bangkok).isVisible()) await save(hoChiMinh, 'ho chi')
  for (const [city, typed] of [[bangkok, 'bangkok'], [hoChiMinh, 'ho chi']] as const) {
    await save(city, typed)
    await page.reload()
    await expect(timeZone(page, city)).toBeVisible()
    await page.goto('/first-visit')
    await expect(visitUs.getByText(city)).toBeVisible()
    await expect(visitUs.getByText(/^(Open now|Closed now, opens at 7:00\sAM)$/)).toBeVisible()
    await expect(visitUs.getByText(/^7:00\sAM to 9:00\sPM, every day$/)).toBeVisible()
  }
})

test.describe('how the site starts', () => {
  test('SDF_ANY_SIT_HP_002: light, on a device that asks for nothing', async ({ page }) => {
    await fakeSettings(page, { ...UNCHANGED })
    await page.emulateMedia({ colorScheme: 'no-preference' })
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
  })

  test('DEFAULTS:BR7: the first page that appears already has the defaults', async ({ page }) => {
    await fakeSettings(page, { ...UNCHANGED, language: 'vi', appearance: 'Dark' }, 400)
    await page.emulateMedia({ colorScheme: 'light' })
    // Every state of the site in which there is something to see.
    await page.addInitScript(() => {
      const seen = new Set<string>()
      Object.assign(window, { seen })
      new MutationObserver(() => {
        const { lang, classList } = document.documentElement
        if (document.querySelector('#app')?.childElementCount) seen.add(`${lang} ${classList.contains('dark') ? 'dark' : 'light'}`)
      }).observe(document, { subtree: true, childList: true, attributes: true })
    })
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(['vi dark'])
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`the page on a phone, in ${colorScheme} mode`, () => {
    test.use({ viewport: { width: 375, height: 667 } })

    test.beforeEach(async ({ page }) => {
      await fakeSettings(page, { ...UNCHANGED })
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto('/sign-in?redirect=/site-settings')
      await signIn(page, { email: 'e2e-settings@example.com', name: 'E2E Administrator', isAdmin: true })
      await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
    })

    test('SETTINGS:BR5: every text is easy to read, and every choice large enough for a thumb', async ({ page }) => {
      await page.getByText('Dark', { exact: true }).click()
      await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
      const { texts } = await measureColours(page, { everyText: true })
      expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(['Default language', 'By device', 'Tiếng Việt', 'Dark', 'Time zone of the shop', 'Asia / Ho Chi Minh (GMT+7)', 'Save']))
      expect(texts.filter(({ text }) => /decides when a day starts|can move today by a day/.test(text))).toHaveLength(2)
      expect(texts.filter(({ contrast }) => contrast < 4.5)).toEqual([])

      // The round part of a choice is small, but all of its card can be touched.
      const heights = await page.locator('main label:has([role="radio"]), main form button:not([role="radio"])').evaluateAll((targets) => targets.map((target) => target.getBoundingClientRect().height))
      expect(heights).toHaveLength(8)
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)
    })

    test('SETTINGS:BR5: every text is whole on the phone, in both languages, with a long time zone too', async ({ page }) => {
      for (const [language, title] of [['en', 'Site settings'], ['vi', 'Cài đặt trang']] as const) {
        await page.evaluate((code) => localStorage.setItem('tpdtemplate.language', code), language)
        await page.reload()
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
        await expect(timeZone(page, 'Asia / Ho Chi Minh (GMT+7)')).toBeVisible()
        await timeZone(page).click()
        const options = page.getByRole('option')
        await expect(options.first()).toBeVisible()
        await searchTimeZone(page).fill('rio gallegos')
        await expect(options).toHaveCount(1)
        const box = (await options.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(44)
        expect(box.x + box.width).toBeLessThanOrEqual(375)
        await options.click()
        await expect(timeZone(page, 'America / Argentina / Rio Gallegos (GMT-3)')).toBeVisible()
        expect(await unreadableTexts(page.locator('main'))).toEqual([])
        expect((await tooSmallToTouch(page)).filter((name) => !name.startsWith(':'))).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
      }
    })

    test('SSC_ADM_SET_HP_003, SSC_ADM_SET_HP_004: with the keyboard only', async ({ page }) => {
      const focused = page.locator(':focus')
      const choice = page.locator('main label', { has: focused })
      await page.getByRole('radio', { name: 'By device' }).first().focus()
      // Held for a moment, as a finger does: the radio button is chosen while the key is down.
      await page.keyboard.press('ArrowRight', { delay: 50 })
      await expect(page.getByRole('radio', { name: 'English' })).toBeChecked()
      await page.keyboard.press('ArrowRight', { delay: 50 })
      await expect(page.getByRole('radio', { name: 'Tiếng Việt' })).toBeChecked()
      expect(await focusRingContrast(choice)).toBeGreaterThanOrEqual(3)
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(timeZone(page)).toBeFocused()
      expect(await focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      await page.keyboard.press('Enter', { delay: 150 })
      await expect(searchTimeZone(page)).toBeFocused()
      await page.keyboard.type('paris')
      await expect(page.getByRole('option')).toHaveCount(1)
      await page.keyboard.press('ArrowDown', { delay: 150 })
      await page.keyboard.press('Enter', { delay: 150 })
      // With its distance from Greenwich in winter or in summer.
      await expect(timeZone(page, 'Europe / Paris (GMT+')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Save' })).toBeFocused()
      expect(await focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      await page.keyboard.press('Enter')
      await expect(page.getByText('The site settings are saved', { exact: true }).first()).toBeVisible()
      await expect(page.getByRole('radio', { name: 'Tiếng Việt' })).toBeChecked()
      await expect(timeZone(page, 'Europe / Paris (GMT+')).toBeVisible()
      // DEFAULTS:BR6
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    })
  })
}
