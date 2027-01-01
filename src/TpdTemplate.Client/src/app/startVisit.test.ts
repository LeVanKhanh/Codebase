import { fr } from '@nuxt/ui/locale'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { RouteComponent } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import { language } from '@/shared/language/language'
import { languages } from '@/shared/language/texts'
import { shop } from '@/shared/shop/shop'
import { startVisit } from './startVisit'
import { accountsApi, chooseBrightness, chooseLanguage, heldBack, open, READ_MINE, signOut, site, type Answer } from './testing'

// What the site starts with, in the whole client. A device that asks for nothing is in e2e/settings.spec.ts: jsdom has no device.

type Device = 'light' | 'dark'
const BY_DEVICE = { language: 'device', appearance: 'ByDevice' }
const VIETNAMESE_AND_DARK = { language: 'vi', appearance: 'Dark' }

const defaults = (settings: object): Record<string, Answer> => ({ '/site-settings': () => Response.json(settings) })
const failing: Record<string, Answer> = { '/site-settings': () => Promise.reject(new TypeError('Failed to fetch')) }
const browserPrefers = (...tags: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(tags)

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

  it('DEFAULTS:BR7: what this browser kept before the shop had a time zone still counts', async () => {
    localStorage.setItem('tpdtemplate.site-defaults', '{"language":"vi","appearance":"Dark"}')
    await open('/', { api: failing })
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
  })

  it('DEFAULTS:BR7: what this browser kept, but cannot be read, counts as nothing', async () => {
    localStorage.setItem('tpdtemplate.site-defaults', '{"language":7')
    await open('/', { api: failing })
    expect(site()).toEqual({ language: 'en', brightness: 'light' })
  })
})

describe('the settings of a signed-in user', () => {
  const alice = () => createToken({ name: 'Alice' })
  const vietnamese = () => Response.json({ language: 'vi', appearance: null, timeZone: null })
  const remember = (language?: string, brightness?: string) => {
    if (language) localStorage.setItem('tpdtemplate.language', language)
    if (brightness) localStorage.setItem('vueuse-color-scheme', brightness)
  }

  it('MSF_ANY_SET_HP_002: come along to another device, before the page they wanted appears', async () => {
    const { api } = accountsApi({ Alice: { language: 'vi', appearance: 'Dark' } })
    const phone = await open('/sign-in?redirect=/cart', { api })
    expect(site()).toEqual({ language: 'en', brightness: 'light' })
    const seen: object[] = []
    phone.router.afterEach(() => void seen.push(site()))
    await phone.signInWithGoogle('Alice')
    expect(phone.router.currentRoute.value.path).toBe('/cart')
    expect(seen).toEqual([{ language: 'vi', brightness: 'dark' }])

    await open('/cart', { token: alice(), api })
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
  })

  it.each([
    ['dark', 'Light', 'light'],
    ['light', 'Dark', 'dark'],
    ['light', 'BySite', 'dark'],
    ['dark', 'ByDevice', 'light'],
    [undefined, 'ByDevice', 'light'],
    ['light', undefined, 'light'],
    [undefined, undefined, 'dark'],
  ] as const)('MSF_ANY_SET_BR_001: a browser with %s and an account with %s give %s, also after signing out', async (browser, appearance, expected) => {
    remember(undefined, browser)
    const api = { ...accountsApi({ Alice: appearance ? { appearance } : {} }).api, ...defaults({ language: 'device', appearance: 'Dark' }) }
    const { app, signInWithGoogle } = await open('/sign-in', { api })
    await signInWithGoogle('Alice')
    expect(site().brightness).toBe(expected)
    await signOut(app, 'Alice')
    expect(site().brightness).toBe(expected)

    await open('/', { api })
    expect(site().brightness).toBe(expected)
  })

  it('MSF_ANY_SET_BR_002: are decided each for itself', async () => {
    remember('vi', 'dark')
    const { signInWithGoogle } = await open('/sign-in', { api: accountsApi({ Alice: { language: 'en' } }).api })
    await signInWithGoogle('Alice')
    expect(site()).toEqual({ language: 'en', brightness: 'dark' })
  })

  it('MSF_ANY_SET_BR_003: do not get into the account of the next one on a shared computer', async () => {
    const { accounts, sent, api } = accountsApi({ Alice: { language: 'vi' } })
    const first = await open('/sign-in', { api })
    await first.signInWithGoogle('Alice')
    await signOut(first.app, 'Alice', 'Đăng xuất')
    const second = await open('/sign-in', { api })
    await second.signInWithGoogle('Bob')
    expect(site().language).toBe('vi')
    expect(accounts.Bob).toBeUndefined()
    expect(sent).toEqual([])
  })

  it('MSF_ANY_SET_BR_004: come before what was just chosen on the sign-in page', async () => {
    const { signInWithGoogle } = await open('/sign-in', { api: accountsApi({ Alice: { language: 'en' } }).api })
    await chooseLanguage('Tiếng Việt')
    await signInWithGoogle('Alice')
    expect(site().language).toBe('en')
  })

  it('MSF_ANY_SET_BR_005: do not change a page that is open', async () => {
    const { accounts, api } = accountsApi({ Alice: { language: 'en' } })
    const { router, title } = await open('/', { token: alice(), api })
    accounts.Alice = { language: 'vi' }
    await router.push('/products')
    await vi.waitFor(() => expect(title()).toBe('Menu'), { timeout: 5000 })
    await flushPromises()
    expect(site().language).toBe('en')

    await open('/', { token: alice(), api })
    expect(site().language).toBe('vi')
  })

  it.each([
    ['a visitor', false, undefined, 'vi'],
    ['a visitor', false, 'en', 'en'],
    ['a user without settings', true, undefined, 'vi'],
    ['a user without settings', true, 'en', 'en'],
  ])('MSF_ANY_SET_BR_009: %s (signed in: %s) in a browser with %s sees the site in "%s"', async (_, isSignedIn, browser, language) => {
    remember(browser)
    const api = { ...accountsApi().api, ...defaults({ language: 'vi', appearance: 'ByDevice' }) }
    await open('/', { token: isSignedIn ? alice() : undefined, api })
    expect(site().language).toBe(language)
  })

  it('FOLLOW:BR1, DEFAULTS:BR7: who has set both does not wait for the defaults of the site', async () => {
    const start = performance.now()
    const api = { ...accountsApi({ Alice: { language: 'vi', appearance: 'Dark' } }).api, '/site-settings': () => new Promise<Response>(() => {}) }
    await open('/', { token: alice(), api })
    expect(performance.now() - start).toBeLessThan(900)
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
  })

  it.each<[string, () => Promise<Response>, string, number, number]>([
    ['come after half a second', () => new Promise((resolve) => setTimeout(() => resolve(vietnamese()), 500)), 'vi', 490, 950],
    ['cannot be loaded', () => Promise.reject(new TypeError('Failed to fetch')), 'en', 0, 450],
  ])('MSF_ANY_SET_IN_001: when they %s', async (_, answer, shown, atLeast, lessThan) => {
    remember('en')
    vi.stubGlobal('fetch', answer)
    const start = performance.now()
    await startVisit(true)
    const waited = performance.now() - start
    expect(language.value).toBe(shown)
    expect(waited).toBeGreaterThanOrEqual(atLeast)
    expect(waited).toBeLessThan(lessThan)
  })

  it('MSF_ANY_SET_IN_001: too late leaves the site as it is after 1 second, without a message', async () => {
    remember('en')
    const { answer, arrive } = heldBack()
    const start = performance.now()
    const { app } = await open('/', { token: alice(), api: { [READ_MINE]: answer } })
    expect(performance.now() - start).toBeGreaterThanOrEqual(990)
    arrive(vietnamese())
    await flushPromises()
    expect(site().language).toBe('en')
    expect(app.find('[role="alert"]').exists()).toBe(false)
  })

  it('MSF_ANY_SET_IN_001: a signed-in user waits exactly 1 second when neither their settings nor the defaults come', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    vi.useFakeTimers()
    try {
      const started = vi.fn()
      void startVisit(true).then(started)
      await vi.advanceTimersByTimeAsync(999)
      expect(started).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(started).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('MSF_ANY_SET_IN_002: count the next time when they came too late', async () => {
    const { answer, arrive } = heldBack()
    await open('/', { token: alice(), api: { [READ_MINE]: answer } })
    arrive(vietnamese())
    await flushPromises()
    expect(site().language).toBe('en')

    await open('/', { token: alice(), api: { [READ_MINE]: () => Promise.reject(new TypeError('Failed to fetch')) } })
    expect(site().language).toBe('vi')
  })

  it('FOLLOW:BR3: give another open tab the brightness at once, and the language the next time', async () => {
    await open('/')
    // What the other tab of this browser does when the settings of its user come.
    remember('vi', 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: 'vueuse-color-scheme', newValue: 'dark' }))
    await vi.waitFor(() => expect(site()).toEqual({ language: 'en', brightness: 'dark' }))
    await open('/')
    expect(site()).toEqual({ language: 'vi', brightness: 'dark' })
  })

  it('MSF_ANY_SET_IN_003: do not undo a switch that was used before they came', async () => {
    const { answer, arrive } = heldBack()
    const { app } = await open('/', { token: alice(), api: { [READ_MINE]: answer } })
    await chooseBrightness(app, 'dark')
    arrive(Response.json({ language: null, appearance: 'Light', timeZone: null }))
    await flushPromises()
    expect(site().brightness).toBe('dark')

    await open('/')
    expect(site().brightness).toBe('dark')
  })

  it('MSF_ANY_SET_IN_003: change nothing for somebody who has signed out', async () => {
    remember(undefined, 'dark')
    const { answer, arrive } = heldBack()
    const { app } = await open('/', { token: alice(), api: { [READ_MINE]: answer } })
    await signOut(app, 'Alice')
    arrive(Response.json({ language: 'vi', appearance: 'Light', timeZone: null }))
    await flushPromises()
    expect(site()).toEqual({ language: 'en', brightness: 'dark' })

    await open('/')
    expect(site()).toEqual({ language: 'en', brightness: 'dark' })
  })

  it('MSF_ANY_SET_IN_004: let somebody who signs in wait for 1 second only', async () => {
    const { signInWithGoogle, router } = await open('/sign-in?redirect=/cart', { api: { [READ_MINE]: () => new Promise(() => {}) } })
    const start = performance.now()
    await signInWithGoogle('Alice')
    expect(router.currentRoute.value.path).toBe('/cart')
    expect(performance.now() - start).toBeGreaterThanOrEqual(990)
    expect(performance.now() - start).toBeLessThan(2500)
  })

  describe('SIGNIN:BR2: while somebody who signed in waits for them', () => {
    /** Alice has used the button of Google, and her settings do not come. */
    async function signInAndWait(redirect: string, settings: Answer = () => new Promise(() => {})) {
      const opened = await open(`/sign-in?redirect=${redirect}`, { api: { [READ_MINE]: settings } })
      await vi.waitFor(() => expect(document.head.querySelector('script')).not.toBeNull())
      document.head.querySelector('script')!.dispatchEvent(new Event('load'))
      await flushPromises()
      const { google } = globalThis as unknown as { google: { accounts: { id: { initialize: Mock } } } }
      const useGoogle = (credential: string) => (google.accounts.id.initialize.mock.lastCall![0] as { callback: (answer: { credential: string }) => void }).callback({ credential })
      useGoogle(alice())
      await flushPromises()
      return { ...opened, useGoogle, path: () => opened.router.currentRoute.value.path }
    }
    const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

    it('a second sign-in changes neither the page they wanted nor their bag', async () => {
      const { useGoogle, path } = await signInAndWait('/cart')
      const session = useSessionStore()
      const first = session.token
      await wait(300)
      // The bag is emptied when one sign-in takes the place of another.
      useGoogle(createToken({ name: 'Alice', expiresInSeconds: 600 }))
      expect(session.token).toBe(first)
      await vi.waitFor(() => expect(path()).toBe('/cart'), { timeout: 3000 })
      await wait(1200)
      expect(path()).toBe('/cart')
    })

    it('another page that they open stays open', async () => {
      const { router, path } = await signInAndWait('/cart')
      await router.push('/articles')
      await wait(1200)
      expect(path()).toBe('/articles')
    })

    it.each([
      ['before', 200],
      ['after', 1300],
    ])('another page that does not load, and fails %s the wait is over, does not keep them from the one they wanted', async (_, delay) => {
      const { router, path } = await signInAndWait('/cart')
      const load = vi.fn(() => wait(delay).then(() => Promise.reject(new Error('The file could not be loaded'))))
      router.getRoutes().find(({ name }) => name === 'articles')!.components = { default: load }
      // The router says so in the console, because the user sees nothing.
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await router.push('/articles').catch(() => {})
      expect(load).toHaveBeenCalled()
      await vi.waitFor(() => expect(path()).toBe('/cart'), { timeout: 3000 })
    })

    it.each([
      ['does not load', () => Promise.reject(new Error('The file could not be loaded'))],
      ['loads first', () => Promise.resolve({ render: () => null })],
    ])('the last page that they open counts, also when one before it %s', async (_, end) => {
      const { router, path } = await signInAndWait('/cart')
      const load = (name: string, file: () => Promise<RouteComponent>) => (router.getRoutes().find((route) => route.name === name)!.components = { default: file })
      vi.spyOn(console, 'error').mockImplementation(() => {})
      load('articles', () => wait(300).then(end))
      load('products', () => wait(1500).then(() => ({ render: () => null })))
      void router.push('/articles').catch(() => {})
      await wait(100)
      await router.push('/products')
      await wait(100)
      expect(path()).toBe('/products')
    })

    it('choosing the sign-in page again gives up the other page', async () => {
      const { router, path } = await signInAndWait('/cart')
      router.getRoutes().find(({ name }) => name === 'articles')!.components = { default: () => new Promise(() => {}) }
      void router.push('/articles')
      await wait(1200)
      expect(path()).toBe('/sign-in')
      await router.push('/sign-in?redirect=/cart')
      await vi.waitFor(() => expect(path()).toBe('/cart'), { timeout: 3000 })
    })

    it.each([
      ['before', 300],
      ['after', 1300],
    ])('a sign-in that is refused %s the wait is over can be done again', async (_, delay) => {
      const { answer, arrive } = heldBack()
      let reads = 0
      const settings: Answer = (request) => (++reads === 1 ? answer(request) : Response.json({ language: null, appearance: null, timeZone: null }))
      const { app, router, useGoogle, path } = await signInAndWait('/cart', settings)
      // "My orders" is still loading, so the answer finds them on the sign-in page.
      router.getRoutes().find(({ name }) => name === 'orders')!.components = { default: () => wait(1600).then(() => ({ render: () => null })) }
      void router.push('/orders')
      await wait(delay)
      arrive(new Response(null, { status: 401 }))
      await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/sign-in?redirect=/orders'))
      await vi.waitFor(() => expect(app.find('[inert]').exists()).toBe(false))
      useGoogle(createToken({ name: 'Alice', expiresInSeconds: 600 }))
      await vi.waitFor(() => expect(path()).toBe('/orders'), { timeout: 3000 })
    })
  })
})
