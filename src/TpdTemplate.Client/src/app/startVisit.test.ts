import { fr } from '@nuxt/ui/locale'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createToken } from '@/features/auth/testing'
import { languages } from '@/shared/language/texts'
import { shop } from '@/shared/shop/shop'
import { startVisit } from './startVisit'
import { chooseLanguage, open, signOut, type Answer } from './testing'

// What the site starts with, in the whole client. A device that asks for nothing is in e2e/settings.spec.ts: jsdom has no device.

type Device = 'light' | 'dark'
const BY_DEVICE = { language: 'device', appearance: 'ByDevice' }
const VIETNAMESE_AND_DARK = { language: 'vi', appearance: 'Dark' }

const defaults = (settings: object): Record<string, Answer> => ({ '/site-settings': () => Response.json(settings) })
const failing: Record<string, Answer> = { '/site-settings': () => Promise.reject(new TypeError('Failed to fetch')) }
const browserPrefers = (...tags: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(tags)
const site = () => ({
  language: document.documentElement.lang,
  brightness: ['light', 'dark'].filter((name) => document.documentElement.classList.contains(name)).join(),
})
const chooseBrightness = async (app: Awaited<ReturnType<typeof open>>['app'], name: Device) => {
  await app.get(`button:is([aria-label="Switch to ${name} mode"], [aria-label="Chuyển sang chế độ ${name === 'dark' ? 'tối' : 'sáng'}"])`).trigger('click')
  await vi.waitFor(() => expect(site().brightness).toBe(name))
}

beforeEach(() => {
  browserPrefers('en-US')
})

describe('the defaults of the site', () => {
  it.each<[string, string, Device, string, string]>([
    ['device', 'ByDevice', 'light', 'en', 'light'],
    ['device', 'ByDevice', 'dark', 'en', 'dark'],
    ['vi', 'ByDevice', 'dark', 'vi', 'dark'],
    ['device', 'Dark', 'light', 'en', 'dark'],
    ['vi', 'Light', 'dark', 'vi', 'light'],
  ])('SDF_ANY_SIT_HP_002: "%s" and "%s" on a device that asks for %s give %s and %s', async (language, appearance, device, expected, brightness) => {
    await open('/', { api: defaults({ language, appearance }), device })
    expect(site()).toEqual({ language: expected, brightness })
  })

  it.each<[string, { language?: string; brightness?: Device }, string, string]>([
    ['English', { language: 'English' }, 'en', 'dark'],
    ['light', { brightness: 'light' }, 'vi', 'light'],
    ['English and light', { language: 'English', brightness: 'light' }, 'en', 'light'],
  ])('SDF_ANY_SIT_BR_001: %s, once chosen, comes first', async (_, choice, language, brightness) => {
    const api = defaults(VIETNAMESE_AND_DARK)
    const { app } = await open('/', { api })
    if (choice.brightness) await chooseBrightness(app, choice.brightness)
    if (choice.language) await chooseLanguage(choice.language)
    await open('/', { api })
    expect(site()).toEqual({ language, brightness })
  })

  it('SDF_ANY_SIT_BR_002: are not remembered as a choice', async () => {
    await open('/', { api: defaults(VIETNAMESE_AND_DARK) })
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
    await open('/', { api: defaults(BY_DEVICE) })
    expect(site()).toEqual({ language: 'en', brightness: 'light' })
  })

  it('SDF_ANY_SIT_BR_004: hold on the sign-in page', async () => {
    const { title } = await open('/sign-in', { api: defaults(VIETNAMESE_AND_DARK) })
    expect(title()).toBe('Đăng nhập')
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
  })

  it('SDF_ANY_SIT_BR_005: do not change a page that is open', async () => {
    const settings = { ...BY_DEVICE }
    const { router, title } = await open('/', { api: defaults(settings) })
    settings.language = 'vi'
    await router.push('/products')
    await vi.waitFor(() => expect(title()).toBe('Menu'), { timeout: 5000 })
    await router.push('/first-visit')
    await flushPromises()
    expect(site().language).toBe('en')

    await open('/', { api: defaults(settings) })
    expect(site().language).toBe('vi')
  })

  it('SDF_ANY_SIT_BR_006: a language that is gone counts as "by device"', async () => {
    languages.fr = { name: 'Français', texts: {}, refusals: {}, ui: fr }
    shop.languages = ['en', 'fr']
    browserPrefers('fr')
    try {
      await open('/', { api: defaults({ language: 'vi', appearance: 'ByDevice' }) })
      expect(site().language).toBe('fr')
    } finally {
      delete languages.fr
    }
  })
})

describe('a choice of a language that is gone', () => {
  it.each<[string, Device | undefined]>([
    ['who has chosen light too', 'light'],
    ['who has not chosen light or dark', undefined],
  ])('LANG:BR6, DEFAULTS:BR1: is no choice, so the default counts for %s', async (_, brightness) => {
    languages.fr = { name: 'Français', texts: {}, refusals: {}, ui: fr }
    shop.languages = ['en', 'vi', 'fr']
    try {
      const { app } = await open('/', { api: defaults(BY_DEVICE) })
      if (brightness) {
        // The switch of a site that is light offers dark only.
        await chooseBrightness(app, 'dark')
        await chooseBrightness(app, brightness)
      }
      await chooseLanguage('Français')
    } finally {
      delete languages.fr
    }
    shop.languages = ['en', 'vi']
    await open('/', { api: defaults(VIETNAMESE_AND_DARK) })
    expect(site()).toEqual({ language: 'vi', brightness: brightness ?? 'dark' })
  })
})

describe('light or dark', () => {
  it('SDF_ANY_SIT_BR_003: is remembered after signing out, and for the next user', async () => {
    const api = defaults(BY_DEVICE)
    const { app } = await open('/', { token: createToken({ name: 'Alice' }), api })
    await chooseBrightness(app, 'dark')
    await signOut(app, 'Alice')

    const again = await open('/sign-in', { api })
    expect(site().brightness).toBe('dark')
    await again.signInWithGoogle('Bob')
    expect(site().brightness).toBe('dark')
  })

  it('DEFAULTS:BR2: "auto", which the browser kept for somebody who never used the switch, is no choice', async () => {
    localStorage.setItem('vueuse-color-scheme', 'auto')
    await open('/', { api: defaults(VIETNAMESE_AND_DARK) })
    expect(site().brightness).toBe('dark')
  })
})

describe('when the defaults are late or do not come', () => {
  const vietnamese = { language: 'vi', appearance: 'ByDevice' }
  const gotVietnameseBefore = () => open('/', { api: defaults(vietnamese) })

  /** Opens Home with an answer that comes after some time, or when `arrive` is called. */
  async function openTimed(answer: Record<string, Answer>) {
    const start = performance.now()
    const opened = await open('/', { api: answer })
    return { ...opened, waited: performance.now() - start }
  }
  function late() {
    let arrive = () => {}
    const answer = new Promise<Response>((resolve) => (arrive = () => resolve(Response.json(vietnamese))))
    return { api: { '/site-settings': () => answer }, arrive: () => arrive() }
  }

  it('SDF_ANY_SIT_IN_001: after half a second they still count', async () => {
    const answer = () => new Promise<Response>((resolve) => setTimeout(() => resolve(Response.json(vietnamese)), 500))
    const { waited } = await openTimed({ '/site-settings': answer })
    expect(site().language).toBe('vi')
    expect(waited).toBeGreaterThanOrEqual(490)
  })

  it.each([
    ['English to who never got any', false, 'en'],
    ['Vietnamese to who got it the last time', true, 'vi'],
  ])('SDF_ANY_SIT_IN_001: too late gives %s, after 1 second, and stays that way', async (_, wasHere, language) => {
    if (wasHere) await gotVietnameseBefore()
    const { api, arrive } = late()
    const { app, waited } = await openTimed(api)
    expect(waited).toBeGreaterThanOrEqual(990)
    expect(site().language).toBe(language)

    arrive()
    await flushPromises()
    expect(site().language).toBe(language)
    expect(app.find('[role="alert"]').exists()).toBe(false)
  })

  it('SDF_ANY_SIT_IN_001: the site waits exactly 1 second for an answer that does not come', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    vi.useFakeTimers()
    try {
      const started = vi.fn()
      void startVisit().then(started)
      await vi.advanceTimersByTimeAsync(999)
      expect(started).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(started).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['English to who never got any', false, 'en'],
    ['Vietnamese to who got it the last time', true, 'vi'],
  ])('SDF_ANY_SIT_IN_001: a failure gives %s, without waiting longer', async (_, wasHere, language) => {
    if (wasHere) await gotVietnameseBefore()
    const { app, waited } = await openTimed(failing)
    expect(waited).toBeLessThan(900)
    expect(site().language).toBe(language)
    expect(app.find('[role="alert"]').exists()).toBe(false)
  })

  it('SDF_ANY_SIT_IN_002: who has chosen both does not wait', async () => {
    const { app } = await open('/', { api: defaults(vietnamese) })
    await chooseBrightness(app, 'dark')
    await chooseLanguage('English')
    const { waited } = await openTimed(late().api)
    expect(waited).toBeLessThan(900)
    expect(site()).toEqual({ language: 'en', brightness: 'dark' })
  })

  it('SDF_ANY_SIT_IN_002: in a shop with one language, who has chosen light or dark does not wait', async () => {
    shop.languages = ['en']
    const { app } = await open('/', { api: defaults(BY_DEVICE) })
    await chooseBrightness(app, 'dark')
    const { waited } = await openTimed(late().api)
    expect(waited).toBeLessThan(900)
    expect(site()).toEqual({ language: 'en', brightness: 'dark' })
  })

  it('SDF_ANY_SIT_IN_003: a late answer counts the next time', async () => {
    const { api, arrive } = late()
    await open('/', { api })
    expect(site().language).toBe('en')
    arrive()
    await flushPromises()

    await open('/', { api: failing })
    expect(site().language).toBe('vi')
  })

  it('DEFAULTS:BR7: what this browser kept, but cannot be read, counts as nothing', async () => {
    localStorage.setItem('tpdtemplate.site-defaults', '{"language":7')
    await open('/', { api: failing })
    expect(site()).toEqual({ language: 'en', brightness: 'light' })
  })
})
