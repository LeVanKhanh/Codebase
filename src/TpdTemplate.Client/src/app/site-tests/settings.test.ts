import { fr } from '@nuxt/ui/locale'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { heldBack, homeTitle, open, signOut, type Answer } from '@/app/testing'
import { createToken } from '@/features/auth/testing'
import { languages } from '@/shared/language/texts'
import { shop } from '@/shared/shop/shop'

// The page in the whole client. Light and dark, sizes and the keyboard are in e2e/settings.spec.ts: jsdom has no layout.

const LANGUAGE = 'Default language'
const APPEARANCE = 'Default for light or dark'

/** An API that keeps the settings, and what was sent to change them. */
function settingsApi(settings = { language: 'device', appearance: 'ByDevice' }, change?: Answer) {
  const sent: object[] = []
  const api: Record<string, Answer> = {
    '/users/me': () => Response.json({ isAdmin: true }),
    'PATCH /api/v1/site-settings': (request) => {
      if (change) return change(request)
      Object.assign(settings, sent.at(-1))
      return new Response(null, { status: 204 })
    },
    'GET /api/v1/site-settings': () => Response.json(settings),
  }
  return { settings, sent, api }
}

async function openSettings({ sent, api }: Pick<ReturnType<typeof settingsApi>, 'sent' | 'api'>) {
  const opened = await open('/site-settings', { token: createToken({ name: 'Test User' }), api })
  const { app, fetch } = opened
  // Before the answer is made, so that the API above can use it.
  const answer = fetch.getMockImplementation()!
  fetch.mockImplementation((request, init) => {
    if (init?.method === 'PATCH') sent.push(JSON.parse(String(init.body)))
    return answer(request, init)
  })
  const main = () => app.get('main')
  const group = (name: string) => main().findAll('fieldset').find((fieldset) => fieldset.find('legend').text() === name)
  const radios = (name: string) => group(name)!.findAll('[role="radio"]')
  const nameOf = (radio: ReturnType<typeof radios>[number]) => radio.element.closest('label')!.textContent!.trim()
  return {
    ...opened,
    main,
    group,
    options: (name: string) => radios(name).map(nameOf),
    chosen: (name: string) => radios(name).filter((radio) => radio.attributes('aria-checked') === 'true').map(nameOf),
    choose: (name: string, option: string) => radios(name).find((radio) => nameOf(radio) === option)!.trigger('click'),
    save: () => main().findAll('button').find((button) => button.text() === 'Save'),
    submit: () => main().get('form').trigger('submit'),
    isLoaded: () => vi.waitFor(() => expect(main().find('form').exists()).toBe(true), { timeout: 5000 }),
  }
}

const refusal = () => Promise.resolve(new Response(null, { status: 404 }))

/** From now on reading the settings is refused, or gets another answer. Returns how often that happened. */
function cannotReadAgain({ fetch }: Pick<Awaited<ReturnType<typeof openSettings>>, 'fetch'>, instead: () => Promise<Response> = refusal) {
  const answer = fetch.getMockImplementation()!
  let reads = 0
  fetch.mockImplementation((request, init) => {
    if ((init?.method ?? 'GET') !== 'GET' || !request.includes('/site-settings')) return answer(request, init)
    reads++
    return instead()
  })
  return () => reads
}

const isLocked = (button: { attributes: (name: string) => string | undefined } | undefined) => button!.attributes('disabled') !== undefined

describe('the page', () => {
  it('SSC_ADM_SET_HP_003: shows the defaults, and saves another one', async () => {
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    expect(page.title()).toBe('Site settings')
    expect(page.chosen(LANGUAGE)).toEqual(['By device'])
    expect(page.options(LANGUAGE)).toEqual(['By device', 'English', 'Tiếng Việt'])
    expect(page.chosen(APPEARANCE)).toEqual(['By device'])
    expect(page.options(APPEARANCE)).toEqual(['By device', 'Light', 'Dark'])
    expect(page.main().text()).toMatch(/has not chosen for themselves.*next time somebody loads the site/)
    expect(isLocked(page.save())).toBe(true)

    await page.choose(LANGUAGE, 'Tiếng Việt')
    expect(isLocked(page.save())).toBe(false)
    await page.submit()

    await vi.waitFor(() => expect(document.body.textContent).toContain('The site settings are saved'))
    expect(page.chosen(LANGUAGE)).toEqual(['Tiếng Việt'])
    expect(isLocked(page.save())).toBe(true)
  })

  it('SETTINGS:BR6: "Save" is locked again when the choice is taken back', async () => {
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    await page.choose(APPEARANCE, 'Dark')
    await page.choose(APPEARANCE, 'By device')
    expect(isLocked(page.save())).toBe(true)
  })

  it('SETTINGS:BR6: shows what is saved, also when it cannot be read again', async () => {
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    const reads = cannotReadAgain(page)
    await page.choose(APPEARANCE, 'Dark')
    await page.submit()

    await vi.waitFor(() => expect(document.body.textContent).toContain('The site settings are saved'))
    await vi.waitFor(() => expect(reads()).toBe(1))
    await flushPromises()
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    expect(isLocked(page.save())).toBe(true)
    expect(page.main().find('[role="alert"]').exists()).toBe(false)
  })

  it('SETTINGS:BR6: keeps the choice when the administrator comes back to the tab and the settings cannot be read again', async () => {
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    await page.choose(APPEARANCE, 'Dark')
    const reads = cannotReadAgain(page)
    window.dispatchEvent(new Event('visibilitychange'))

    await vi.waitFor(() => expect(reads()).toBe(1))
    await flushPromises()
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    expect(isLocked(page.save())).toBe(false)
  })

  it('SSC_ADM_SET_BR_003: sends only what was chosen, and then shows what another administrator changed', async () => {
    const shared = settingsApi()
    const page = await openSettings(shared)
    await page.isLoaded()
    shared.settings.language = 'vi'

    await page.choose(APPEARANCE, 'Dark')
    await page.submit()

    await vi.waitFor(() => expect(page.chosen(LANGUAGE)).toEqual(['Tiếng Việt']))
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    expect(shared.sent).toEqual([{ appearance: 'Dark' }])
  })

  it('SSC_ADM_SET_BR_004: a second click sends nothing', async () => {
    let answer: (response: Response) => void = () => {}
    const shared = settingsApi(undefined, () => new Promise((resolve) => (answer = resolve)))
    const page = await openSettings(shared)
    await page.isLoaded()
    await page.choose(APPEARANCE, 'Dark')

    void page.submit()
    void page.submit()
    await flushPromises()
    expect(isLocked(page.save())).toBe(true)
    await page.submit()
    expect(shared.sent).toHaveLength(1)

    answer(new Response(null, { status: 204 }))
    await vi.waitFor(() => expect(document.body.textContent).toContain('The site settings are saved'))
    expect(shared.sent).toHaveLength(1)
  })

  it.each<[string, Answer, string]>([
    ['cannot be reached', () => Promise.reject(new TypeError('Failed to fetch')), 'No connection'],
    [
      'refuses it with "CONCURRENCY_CONFLICT"',
      () => Response.json({ title: 'Conflict', status: 409, detail: 'The data was changed by someone else. Reload it and try again.', errorCode: 'CONCURRENCY_CONFLICT' }, { status: 409 }),
      'The data was changed by someone else.',
    ],
  ])('SSC_ADM_SET_BR_005: keeps the choice when the API %s', async (_, failure, message) => {
    const shared = settingsApi(undefined, failure)
    const page = await openSettings(shared)
    await page.isLoaded()
    await page.choose(APPEARANCE, 'Dark')
    await page.submit()

    await vi.waitFor(() => expect(page.main().find('[role="alert"]').exists()).toBe(true))
    expect(page.main().get('[role="alert"]').text()).toContain(message)
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    expect(isLocked(page.save())).toBe(false)
    expect(document.body.textContent).not.toContain('The site settings are saved')
    expect(shared.sent).toHaveLength(1)
  })

  it('SSC_ADM_SET_BR_006: a shop with one language has no setting for it', async () => {
    shop.languages = ['en']
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    expect(page.group(LANGUAGE)).toBeUndefined()
    await page.choose(APPEARANCE, 'Light')
    expect(isLocked(page.save())).toBe(false)
  })

  it('SSC_ADM_SET_BR_007: a language that is gone is shown as "By device"', async () => {
    languages.fr = { name: 'Français', texts: {}, refusals: {}, ui: fr }
    shop.languages = ['en', 'fr']
    try {
      const page = await openSettings(settingsApi({ language: 'vi', appearance: 'ByDevice' }))
      await page.isLoaded()
      expect(page.options(LANGUAGE)).toEqual(['By device', 'English', 'Français'])
      expect(page.chosen(LANGUAGE)).toEqual(['By device'])
      expect(isLocked(page.save())).toBe(true)
    } finally {
      delete languages.fr
    }
  })

  it.each([
    ['load the site settings', 'GET /api/v1/site-settings'],
    ['find out whether they are an administrator', '/users/me'],
  ])('SSC_ADM_SET_BR_008: offers to try again when it cannot %s', async (_, path) => {
    const shared = settingsApi()
    const works = shared.api[path]!
    // A refusal, because a failure of the server is asked for three times before the page gives up.
    shared.api[path] = () => new Response(null, { status: 404 })
    const page = await openSettings(shared)
    const retry = () => page.main().findAll('[role="alert"] button').find((button) => button.text() === 'Try again')
    await vi.waitFor(() => expect(retry()).toBeDefined())
    expect(page.save()).toBeUndefined()
    expect(page.main().findAll('[role="radio"]')).toEqual([])

    const answer = page.fetch.getMockImplementation()!
    page.fetch.mockImplementation((request, init) => (`GET ${request}`.includes(path) ? Promise.resolve(works(request)) : answer(request, init)))
    await retry()!.trigger('click')
    await page.isLoaded()
    expect(page.save()).toBeDefined()
  })

  it.each<[string, string, () => Promise<Response>, boolean]>([
    ['SSC_ADM_SET_BR_008', 'offers to try again when they cannot be loaded', refusal, true],
    ['SETTINGS:BR8', 'has a placeholder while they load', () => new Promise(() => {}), false],
  ])('%s: opened again, it %s, and not the values of the last time', async (_, __, answer, canRetry) => {
    const page = await openSettings(settingsApi())
    await page.isLoaded()
    await page.router.push('/first-visit')
    await vi.waitFor(() => expect(page.title()).not.toBe('Site settings'), { timeout: 5000 })

    const reads = cannotReadAgain(page, answer)
    await page.router.push('/site-settings')
    await vi.waitFor(() => expect(reads()).toBe(1))
    await flushPromises()
    expect(page.title()).toBe('Site settings')
    expect(page.main().find('form').exists()).toBe(false)
    expect(page.main().findAll('button').some((button) => button.text() === 'Try again')).toBe(canRetry)
    // The placeholder is there to be seen only. Its parts are marked as busy, which is how a test finds them.
    expect(page.main().find('[aria-busy="true"]').exists()).toBe(!canRetry)
  })
})

describe('the page was left before the answer', () => {
  async function saveAndHold() {
    const { answer, arrive } = heldBack()
    const shared = settingsApi(undefined, answer)
    const page = await openSettings(shared)
    await page.isLoaded()
    await page.choose(APPEARANCE, 'Dark')
    void page.submit()
    await vi.waitFor(() => expect(shared.sent).toHaveLength(1))
    return { page, arrive }
  }
  const message = 'The site settings could not be saved'

  it('SSC_ADM_SET_BR_010: a failure is reported on the page that is open, until the message is closed', async () => {
    const { page, arrive } = await saveAndHold()
    await page.router.push('/')
    await vi.waitFor(() => expect(page.title()).toBe(homeTitle), { timeout: 5000 })
    vi.useFakeTimers()
    try {
      arrive(new TypeError('Failed to fetch'))
      await vi.advanceTimersByTimeAsync(60_000)
    } finally {
      vi.useRealTimers()
    }
    expect(document.body.textContent).toContain(message)
    document.querySelector<HTMLElement>('[data-slot="close"]')!.click()
    await vi.waitFor(() => expect(document.body.textContent).not.toContain(message))
  })

  it('SSC_ADM_SET_BR_010: there is no message after signing out', async () => {
    const { page, arrive } = await saveAndHold()
    await signOut(page.app, 'Test User')
    await vi.waitFor(() => expect(page.title()).not.toBe('Site settings'), { timeout: 5000 })
    arrive(new TypeError('Failed to fetch'))
    await flushPromises()
    expect(document.body.textContent).not.toContain(message)
  })

  it('SSC_ADM_SET_BR_011: back on the page, settings that were read before the change do not replace it', async () => {
    const { page, arrive } = await saveAndHold()
    await page.router.push('/')
    await vi.waitFor(() => expect(page.title()).toBe(homeTitle), { timeout: 5000 })
    const old = heldBack()
    const reads = cannotReadAgain(page, () => old.answer('') as Promise<Response>)
    await page.router.push('/site-settings')
    await vi.waitFor(() => expect(reads()).toBe(1))

    const readAfterwards = cannotReadAgain(page, () => Promise.resolve(Response.json({ language: 'device', appearance: 'Dark' })))
    arrive(new Response(null, { status: 204 }))
    await flushPromises()
    old.arrive(Response.json({ language: 'device', appearance: 'ByDevice' }))
    await page.isLoaded()
    await flushPromises()
    expect(readAfterwards()).toBeGreaterThan(0)
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
  })
})

describe('who may see it', () => {
  it('SSC_ANY_SET_PM_001: a visitor signs in first', async () => {
    const { title } = await open('/site-settings', { api: settingsApi().api })
    expect(title()).toBe('Sign in')
  })

  it('SSC_ANY_SET_PM_001: somebody else reads that it is for administrators only', async () => {
    const page = await openSettings({ sent: [], api: { ...settingsApi().api, '/users/me': () => Response.json({ isAdmin: false }) } })
    await vi.waitFor(() => expect(page.main().text()).toContain('This page is for administrators only.'))
    expect(page.main().findAll('[role="radio"], button')).toEqual([])
    expect(page.main().text()).not.toMatch(/Default/)
  })
})
