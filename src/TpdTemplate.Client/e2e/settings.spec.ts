import { expect, test, type Page } from '@playwright/test'
import { focusRingContrast, measureColours, signIn } from './testing'

// What only a real browser can show of the site settings. The rules are in src/app/site-tests/settings.test.ts and src/app/startVisit.test.ts.

interface Settings {
  language: string
  appearance: string
}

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

test.describe('how the site starts', () => {
  test('SDF_ANY_SIT_HP_002: light, on a device that asks for nothing', async ({ page }) => {
    await fakeSettings(page, { language: 'device', appearance: 'ByDevice' })
    await page.emulateMedia({ colorScheme: 'no-preference' })
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
  })

  test('DEFAULTS:BR7: the first page that appears already has the defaults', async ({ page }) => {
    await fakeSettings(page, { language: 'vi', appearance: 'Dark' }, 400)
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
      await fakeSettings(page, { language: 'device', appearance: 'ByDevice' })
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto('/sign-in?redirect=/site-settings')
      await signIn(page, { email: 'e2e-settings@example.com', name: 'E2E Administrator', isAdmin: true })
      await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
    })

    test('SETTINGS:BR5: every text is easy to read, and every choice large enough for a thumb', async ({ page }) => {
      await page.getByText('Dark', { exact: true }).click()
      await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
      const { texts } = await measureColours(page, { everyText: true })
      expect(texts.map(({ text }) => text)).toEqual(expect.arrayContaining(['Default language', 'By device', 'Tiếng Việt', 'Dark', 'Save']))
      expect(texts.filter(({ contrast }) => contrast < 4.5)).toEqual([])

      const heights = await page.locator('main label, main form > button').evaluateAll((targets) => targets.map((target) => target.getBoundingClientRect().height))
      expect(heights).toHaveLength(7)
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)
    })

    test('SSC_ADM_SET_HP_003: with the keyboard only', async ({ page }) => {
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
      await expect(page.getByRole('button', { name: 'Save' })).toBeFocused()
      expect(await focusRingContrast(focused)).toBeGreaterThanOrEqual(3)
      await page.keyboard.press('Enter')
      await expect(page.getByText('The site settings are saved', { exact: true }).first()).toBeVisible()
      await expect(page.getByRole('radio', { name: 'Tiếng Việt' })).toBeChecked()
      // DEFAULTS:BR6
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    })
  })
}
