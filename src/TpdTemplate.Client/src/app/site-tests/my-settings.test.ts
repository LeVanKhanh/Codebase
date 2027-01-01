import { DOMWrapper, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { accountsApi, CHANGE_MINE, chooseBrightness, chooseLanguage, heldBack, homeTitle, open, READ_MINE, signOut, site, type Answer } from '@/app/testing'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'

// The page and the switches in the whole client. How the site starts with the settings is in src/app/startVisit.test.ts; sizes, the keyboard
// and the list of time zones in a real browser are in e2e/my-settings.spec.ts.

const SAVED = 'Your settings are saved'
const NOT_SAVED = 'Your settings could not be saved'
const NOT_IN_ACCOUNT = 'Your choice is not in your account'
const noConnection = () => Promise.reject(new TypeError('Failed to fetch'))
const bodyText = () => document.body.textContent
const inBody = () => new DOMWrapper(document.body)
const saved = () => new Response(null, { status: 204 })
const refused = () => new Response(null, { status: 401 })
/** Time for everything that an answer sets off, to see that something does not happen. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
const isLocked = (button: { attributes: (name: string) => string | undefined } | undefined) => button!.attributes('disabled') !== undefined
const closeMessage = () => document.querySelector<HTMLElement>('[data-slot="close"]')!.click()

beforeEach(() => void vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']))
afterEach(() => vi.useRealTimers())

async function openPage({ api, url = '/my-settings' }: { api: Record<string, Answer>; url?: string }) {
  const opened = await open(url, { token: createToken({ name: 'Alice' }), api })
  const main = () => opened.app.get('main')
  /** By the start of its name, in either language: a hint may follow. */
  const group = (name: RegExp) => main().findAll('fieldset').find((fieldset) => name.test(fieldset.get('legend').text()))
  const radios = (name: RegExp) => group(name)!.findAll('[role="radio"]')
  const nameOf = (radio: ReturnType<typeof radios>[number]) => radio.element.closest('label')!.textContent!.trim()
  return {
    ...opened,
    main,
    group,
    options: (name: RegExp) => radios(name).map(nameOf),
    chosen: (name: RegExp) => radios(name).filter((radio) => radio.attributes('aria-checked') === 'true').map(nameOf),
    choose: (name: RegExp, option: string) => radios(name).find((radio) => nameOf(radio) === option)!.trigger('click'),
    timeZone: () => main().get('button[aria-haspopup="listbox"]'),
    save: () => main().findAll('button').find((button) => /^(Save|Lưu)$/.test(button.text())),
    submit: () => main().get('form').trigger('submit'),
    isLoaded: () => vi.waitFor(() => expect(main().find('form').exists()).toBe(true), { timeout: 5000 }),
    goHome: async () => {
      await opened.router.push('/')
      await vi.waitFor(() => expect(opened.title()).toBe(homeTitle), { timeout: 5000 })
    },
  }
}
const LANGUAGE = /^(Language|Ngôn ngữ)/
const APPEARANCE = /^(Light or dark|Sáng hay tối)/

async function openLoaded(api: Record<string, Answer>) {
  const page = await openPage({ api })
  await page.isLoaded()
  return page
}

describe('the page', () => {
  it('MSC_ANY_SET_HP_002: shows what holds, and changes the site with "Save" only', async () => {
    const { api, accounts } = accountsApi()
    const page = await openLoaded(api)
    expect(page.title()).toBe('My settings')
    expect(page.options(LANGUAGE)).toEqual(['Default of the site', 'By device', 'English', 'Tiếng Việt'])
    expect(page.chosen(LANGUAGE)).toEqual(['Default of the site'])
    expect(page.options(APPEARANCE)).toEqual(['Default of the site', 'By device', 'Light', 'Dark'])
    expect(page.chosen(APPEARANCE)).toEqual(['Default of the site'])
    expect(page.timeZone().text()).toBe('By device')
    expect(page.timeZone().attributes('aria-label')).toBe('Time zone: By device')
    expect(page.main().text()).toContain('every device on which you sign in')
    expect(isLocked(page.save())).toBe(true)

    await page.choose(LANGUAGE, 'Tiếng Việt')
    await page.choose(APPEARANCE, 'Dark')
    await flushPromises()
    expect(site()).toEqual({ language: 'en', brightness: 'light' })
    await page.submit()

    await vi.waitFor(() => expect(bodyText()).toContain('Đã lưu cài đặt của bạn'))
    await vi.waitFor(() => expect(site()).toEqual({ language: 'vi', brightness: 'dark' }))
    expect(isLocked(page.save())).toBe(true)
    expect(accounts.Alice).toEqual({ language: 'vi', appearance: 'Dark' })
  })

  it.each([
    ['ByDevice', 'Default of the site', 'light'],
    ['Dark', 'Default of the site', 'dark'],
    ['Dark', 'By device', 'light'],
  ])('MSC_ANY_SET_BR_004: with the default "%s", "%s" makes the site %s', async (appearance, choice, brightness) => {
    const { api } = accountsApi({ Alice: { appearance: 'Dark' } })
    const page = await openLoaded({ ...api, '/site-settings': () => Response.json({ language: 'device', appearance }) })
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    await page.choose(APPEARANCE, choice)
    await page.submit()
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    await vi.waitFor(() => expect(site().brightness).toBe(brightness))
  })

  it('MSC_ANY_SET_BR_005: says what is in this browser only, and saves that', async () => {
    localStorage.setItem('tpdtemplate.language', 'vi')
    const { api, accounts, sent } = accountsApi()
    const page = await openLoaded(api)
    const onlyHere = 'Chỉ có ở trình duyệt này, cho đến khi bạn lưu'
    expect(page.chosen(LANGUAGE)).toEqual(['Tiếng Việt'])
    expect(page.group(LANGUAGE)!.text()).toContain(onlyHere)
    expect(page.chosen(APPEARANCE)).toEqual(['Mặc định của trang'])
    expect(page.group(APPEARANCE)!.text()).not.toContain(onlyHere)
    expect(accounts.Alice).toBeUndefined()

    expect(isLocked(page.save())).toBe(false)
    await page.submit()
    await vi.waitFor(() => expect(page.group(LANGUAGE)!.text()).not.toContain(onlyHere))
    expect(sent).toEqual([{ name: 'Alice', change: { language: 'vi' } }])
    expect(isLocked(page.save())).toBe(true)
  })

  it('MSC_ANY_SET_BR_006: sends only what was changed here, and then shows what another device saved', async () => {
    const { api, accounts, sent } = accountsApi()
    const page = await openLoaded(api)
    accounts.Alice = { language: 'vi' }
    await page.choose(APPEARANCE, 'Dark')
    await page.submit()
    await vi.waitFor(() => expect(page.chosen(LANGUAGE)).toEqual(['Tiếng Việt']))
    expect(sent).toEqual([{ name: 'Alice', change: { appearance: 'Dark' } }])
    expect(accounts.Alice).toEqual({ language: 'vi', appearance: 'Dark' })
  })

  it('MSC_ANY_SET_BR_007: a second click sends nothing', async () => {
    const { answer, arrive } = heldBack()
    const change = vi.fn(answer)
    const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: change })
    await page.choose(APPEARANCE, 'Dark')
    void page.submit()
    void page.submit()
    await flushPromises()
    expect(isLocked(page.save())).toBe(true)
    await page.submit()
    arrive(new Response(null, { status: 204 }))
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    expect(change).toHaveBeenCalledTimes(1)
  })

  it.each<[string, Answer, string]>([
    ['cannot be reached', noConnection, 'No connection'],
    [
      'refuses it with "CONCURRENCY_CONFLICT"',
      () => Response.json({ title: 'Conflict', status: 409, detail: 'The data was changed by someone else. Reload it and try again.', errorCode: 'CONCURRENCY_CONFLICT' }, { status: 409 }),
      'The data was changed by someone else.',
    ],
  ])('MSC_ANY_SET_BR_008: keeps the choice, and the site as it was, when the API %s', async (_, failure, message) => {
    const change = vi.fn(failure)
    const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: change })
    await page.choose(APPEARANCE, 'Dark')
    await page.submit()
    await vi.waitFor(() => expect(page.main().find('[role="alert"]').exists()).toBe(true))
    expect(page.main().get('[role="alert"]').text()).toContain(message)
    expect(site().brightness).toBe('light')
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    expect(isLocked(page.save())).toBe(false)
    expect(bodyText()).not.toContain(SAVED)
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('MSC_ANY_SET_BR_013: a shop with one language has no setting for it', async () => {
    shop.languages = ['en']
    localStorage.setItem('tpdtemplate.language', 'en')
    const page = await openLoaded(accountsApi().api)
    expect(page.group(LANGUAGE)).toBeUndefined()
    expect(page.timeZone().text()).toBe('By device')
    expect(isLocked(page.save())).toBe(true)
    await page.choose(APPEARANCE, 'Light')
    expect(isLocked(page.save())).toBe(false)
  })

  it('MSC_ANY_SET_BR_014: offers to try again when the settings cannot be loaded', async () => {
    const { api } = accountsApi({ Alice: { appearance: 'Dark' } })
    let works = false
    const page = await openPage({ api: { ...api, [READ_MINE]: (request, init) => (works ? api[READ_MINE]!(request, init) : new Response(null, { status: 404 })) } })
    const retry = () => page.main().findAll('[role="alert"] button').find((button) => button.text() === 'Try again')
    await vi.waitFor(() => expect(retry()).toBeDefined())
    expect(page.save()).toBeUndefined()
    expect(page.main().findAll('[role="radio"]')).toEqual([])
    works = true
    await retry()!.trigger('click')
    await page.isLoaded()
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
  })

  it('MYSET:BR8: has a placeholder while the settings load', async () => {
    const page = await openPage({ api: { [READ_MINE]: () => new Promise(() => {}) } })
    await vi.waitFor(() => expect(page.main().find('[aria-busy="true"]').exists()).toBe(true))
    expect(page.save()).toBeUndefined()
  })

  it('MSC_ANY_SET_PM_001: a visitor signs in first', async () => {
    const { title, signInWithGoogle } = await open('/my-settings', { api: accountsApi().api })
    expect(title()).toBe('Sign in')
    await signInWithGoogle('Alice')
    expect(title()).toBe('My settings')
  })
})

/** The list has more than 400 entries. jsdom takes 2 seconds for them, and much longer on a computer that is busy. */
const OPENS_LIST = { timeout: 15_000 }

describe('the list of time zones', OPENS_LIST, () => {
  // jsdom has no layout: the list cannot scroll to what is chosen.
  beforeEach(() => void (Element.prototype.scrollIntoView = vi.fn()))
  const options = () => inBody().findAll('[role="option"]')
  async function search(page: Awaited<ReturnType<typeof openLoaded>>, text: string) {
    await page.timeZone().trigger('click')
    await vi.waitFor(() => expect(options().length).toBeGreaterThan(0))
    await inBody().get('input[aria-label="Search by region or city"]').setValue(text)
    await flushPromises()
  }

  it.each([
    ['ho chi', 'Asia / Ho Chi Minh (GMT+7)'],
    ['Hồ Chí Minh', 'Asia / Ho Chi Minh (GMT+7)'],
    ['saigon', 'Asia / Ho Chi Minh (GMT+7)'],
    ['tokyo', 'Asia / Tokyo (GMT+9)'],
  ])('MSC_ANY_SET_HP_004: "%s" finds %s', async (text, entry) => {
    const { api, accounts } = accountsApi()
    const page = await openLoaded(api)
    await search(page, text)
    await vi.waitFor(() => expect(options().map((option) => option.text())).toEqual([entry]))
    await options()[0]!.trigger('click')
    await vi.waitFor(() => expect(page.timeZone().text()).toBe(entry))
    await page.submit()
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    expect(page.timeZone().text()).toBe(entry)
    expect(accounts.Alice!.timeZone).toMatch(/^Asia\//)
  })

  it.each([
    ['Asia/Ho_Chi_Minh', 'Asia / Ho Chi Minh (GMT+7)'],
    ['Asia/Saigon', 'Asia / Ho Chi Minh (GMT+7)'],
    ['Mars/Base', 'By device'],
  ])('MYSET:BR3, FOLLOW:BR7: an account with %s has "%s"', async (timeZone, shown) => {
    const page = await openLoaded(accountsApi({ Alice: { timeZone } }).api)
    expect(page.timeZone().text()).toBe(shown)
    expect(isLocked(page.save())).toBe(true)
  })
})

describe('the switches', () => {
  it.each([
    ['the language', async () => chooseLanguage('Tiếng Việt'), { language: 'vi', brightness: 'light' }, { language: 'vi' }],
    ['light or dark', async (app: Awaited<ReturnType<typeof open>>['app']) => chooseBrightness(app, 'dark'), { language: 'en', brightness: 'dark' }, { appearance: 'Dark' }],
  ])('MSC_ANY_SET_HP_003: that of %s saves too, without a message', async (_, use, shown, account) => {
    const { api, accounts } = accountsApi()
    const { app } = await openPage({ api, url: '/' })
    await use(app)
    expect(site()).toEqual(shown)
    await vi.waitFor(() => expect(accounts.Alice).toEqual(account))
    await flushPromises()
    expect(inBody().findAll('[data-slot="close"]')).toEqual([])
  })

  it('NAV:BR6: send nothing for a visitor', async () => {
    const { sent, api } = accountsApi()
    const { app } = await open('/', { api })
    await chooseBrightness(app, 'dark')
    await flushPromises()
    expect(sent).toEqual([])
    expect(bodyText()).not.toContain(NOT_IN_ACCOUNT)
  })

  it('MSC_ANY_SET_BR_009: that cannot save keep the choice, and say so until the message is closed', async () => {
    const { app } = await openPage({ api: { ...accountsApi().api, [CHANGE_MINE]: noConnection }, url: '/' })
    vi.useFakeTimers()
    await app.get('button[aria-label="Switch to dark mode"]').trigger('click')
    await vi.advanceTimersByTimeAsync(60_000)
    vi.useRealTimers()
    expect(site().brightness).toBe('dark')
    expect(bodyText()).toContain(NOT_IN_ACCOUNT)
    expect(bodyText()).toContain('may be gone the next time you load the site')
    closeMessage()
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_IN_ACCOUNT))
  })

  it('MYSET:BR6: that cannot save say so for as long, however many other messages come', async () => {
    const latte = { productId: 1, sku: 'C1', name: 'Latte', description: null, picture: null, canBeOrdered: true, categoryId: 1, categoryName: 'Coffee', isActive: true, price: 4, currency: 'EUR', stockQuantity: 50 }
    const api = { ...accountsApi().api, [CHANGE_MINE]: noConnection, '/products': () => Response.json({ currentPage: 1, totalItems: 1, totalPages: 1, items: [latte] }) }
    const { app, main } = await openPage({ api, url: '/products' })
    const messages = () => inBody().findAll('[data-slot="title"]').filter((title) => title.text() === NOT_IN_ACCOUNT).length
    await chooseBrightness(app, 'dark')
    await vi.waitFor(() => expect(messages()).toBe(1))
    const add = () => main().find('button[aria-label="Add Latte"]')
    await vi.waitFor(() => expect(add().exists()).toBe(true), { timeout: 5000 })
    for (let count = 0; count < 8; count++) {
      await add().trigger('click')
      await flushPromises()
    }
    expect(messages()).toBe(1)
    // The message of the other switch does not push it out either.
    await chooseLanguage('Tiếng Việt')
    await chooseLanguage('English')
    await vi.waitFor(() => expect(messages()).toBe(2))
  })

  it('MYSET:BR5: say nothing when a choice could not be saved, but a later one was', async () => {
    const { api, accounts } = accountsApi()
    const first = heldBack()
    let calls = 0
    const { app } = await openPage({ url: '/', api: { ...api, [CHANGE_MINE]: (request, init) => (++calls === 1 ? first.answer(request) : api[CHANGE_MINE]!(request, init)) } })
    await chooseBrightness(app, 'dark')
    await chooseBrightness(app, 'light')
    first.arrive(new TypeError('Failed to fetch'))
    await vi.waitFor(() => expect(accounts.Alice).toEqual({ appearance: 'Light' }))
    await settle()
    expect(bodyText()).not.toContain(NOT_IN_ACCOUNT)
  })

  it('MYSET:BR5: used while "Save" is on its way are the later choice, on the page too', async () => {
    const save = heldBack()
    let calls = 0
    const page = await openLoaded({ ...accountsApi({ Alice: { appearance: 'Dark' } }).api, [CHANGE_MINE]: (request) => (++calls === 1 ? save.answer(request) : new Promise(() => {})) })
    await page.choose(APPEARANCE, 'By device')
    void page.submit()
    await flushPromises()
    await chooseBrightness(page.app, 'light')
    save.arrive(saved())
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    await settle()
    expect(page.chosen(APPEARANCE)).toEqual(['Light'])
    expect(site().brightness).toBe('light')
  })

  it('MSC_ANY_SET_BR_010: of several choices in a row the last one counts', async () => {
    const { api, accounts } = accountsApi()
    const first = heldBack()
    const bodies: unknown[] = []
    const { app } = await openPage({
      url: '/',
      api: {
        ...api,
        [CHANGE_MINE]: (request, init) => {
          bodies.push(JSON.parse(String(init!.body)))
          return bodies.length === 1 ? Promise.resolve(first.answer(request)).then(() => api[CHANGE_MINE]!(request, init)) : api[CHANGE_MINE]!(request, init)
        },
      },
    })
    await chooseBrightness(app, 'dark')
    await chooseBrightness(app, 'light')
    await chooseBrightness(app, 'dark')
    await flushPromises()
    // The next one waits for the answer, so no order of answers can turn them around.
    expect(bodies).toEqual([{ appearance: 'Dark' }])
    first.arrive(new Response(null, { status: 204 }))
    await vi.waitFor(() => expect(bodies).toHaveLength(3))
    await flushPromises()
    expect(accounts.Alice).toEqual({ appearance: 'Dark' })
    expect(site().brightness).toBe('dark')
  })

  it('MYSET:BR1: a choice that waits for its turn never gets into the account of the next user', async () => {
    const { api, sent } = accountsApi()
    const first = heldBack()
    let calls = 0
    const change: Answer = (request, init) => (++calls === 1 ? first.answer(request) : api[CHANGE_MINE]!(request, init))
    const { app, signInWithGoogle, router } = await openPage({ url: '/', api: { ...api, [CHANGE_MINE]: change } })
    await chooseBrightness(app, 'dark')
    await chooseBrightness(app, 'light')
    await signOut(app, 'Alice')
    await router.push('/sign-in')
    await signInWithGoogle('Bob')
    first.arrive(new Response(null, { status: 204 }))
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(sent).toEqual([])
  })

  it('MSC_ANY_SET_BR_011: change the setting on the page too', async () => {
    const { api, accounts } = accountsApi()
    const page = await openLoaded(api)
    await page.choose(APPEARANCE, 'Light')
    await chooseBrightness(page.app, 'dark')
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    await vi.waitFor(() => expect(accounts.Alice).toEqual({ appearance: 'Dark' }))
    await vi.waitFor(() => expect(isLocked(page.save())).toBe(true))
  })

  it('MYSET:BR5: that cannot save leave their choice on the page, where "Save" tries again and takes the message away', async () => {
    const { api, accounts } = accountsApi()
    let works = false
    const page = await openLoaded({ ...api, [CHANGE_MINE]: (request, init) => (works ? api[CHANGE_MINE]!(request, init) : noConnection()) })
    await chooseBrightness(page.app, 'dark')
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_IN_ACCOUNT))
    expect(page.chosen(APPEARANCE)).toEqual(['Dark'])
    const onlyHere = 'In this browser only, until you save'
    expect(page.group(APPEARANCE)!.text()).toContain(onlyHere)
    await page.choose(APPEARANCE, 'Light')
    expect(page.group(APPEARANCE)!.text()).not.toContain(onlyHere)
    await page.choose(APPEARANCE, 'Dark')
    expect(isLocked(page.save())).toBe(false)
    works = true
    await page.submit()
    await vi.waitFor(() => expect(accounts.Alice).toEqual({ appearance: 'Dark' }))
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_IN_ACCOUNT))
    expect(isLocked(page.save())).toBe(true)
  })
})

describe('a change that fails later', () => {
  async function saveAndHold() {
    const { answer, arrive } = heldBack()
    const change = vi.fn(answer)
    const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: change })
    await page.choose(APPEARANCE, 'Dark')
    void page.submit()
    await vi.waitFor(() => expect(change).toHaveBeenCalled())
    return { page, arrive }
  }

  it('MSC_ANY_SET_BR_012: is reported on Home, until the message is closed', async () => {
    const { page, arrive } = await saveAndHold()
    await page.goHome()
    vi.useFakeTimers()
    arrive(new TypeError('Failed to fetch'))
    await vi.advanceTimersByTimeAsync(60_000)
    vi.useRealTimers()
    expect(bodyText()).toContain(NOT_SAVED)
    expect(site().brightness).toBe('light')
    closeMessage()
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_SAVED))
  })

  const failures: [string, () => Response | Error][] = [
    ['the API cannot be reached', () => new TypeError('Failed to fetch')],
    ['the sign-in is refused', refused],
  ]

  it.each(failures)('MSC_ANY_SET_BR_012: is not reported to somebody who has signed out, when %s', async (_, failure) => {
    const { page, arrive } = await saveAndHold()
    // This one waits for its turn.
    await chooseBrightness(page.app, 'dark')
    await signOut(page.app, 'Alice')
    await vi.waitFor(() => expect(page.title()).not.toBe('My settings'), { timeout: 5000 })
    arrive(failure())
    await settle()
    expect(bodyText()).not.toContain(NOT_SAVED)
    expect(bodyText()).not.toContain(NOT_IN_ACCOUNT)
  })

  it('MSC_ANY_SET_BR_012: is reported on the sign-in page when the sign-in has expired, until somebody signs in', async () => {
    const { page, arrive } = await saveAndHold()
    arrive(refused())
    await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_SAVED))
    await page.signInWithGoogle('Bob')
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_SAVED))
  })

  it('MYSET:BR6: is reported too when it was waiting for a switch whose sign-in has expired', async () => {
    const { answer, arrive } = heldBack()
    const change = vi.fn(answer)
    const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: change })
    await chooseBrightness(page.app, 'dark')
    await page.choose(LANGUAGE, 'English')
    void page.submit()
    await flushPromises()
    arrive(refused())
    await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_SAVED))
    expect(bodyText()).toContain(NOT_IN_ACCOUNT)
    // Without a sign-in there is nobody to save it for.
    expect(change).toHaveBeenCalledTimes(1)
  })

  describe('after another request found that the sign-in has expired', () => {
    async function expire() {
      const { answer, arrive } = heldBack()
      let isExpired = true
      const orders: Answer = () => (isExpired ? refused() : Response.json({ currentPage: 1, totalItems: 0, totalPages: 0, items: [] }))
      const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: answer, '/orders': orders })
      await page.choose(APPEARANCE, 'Dark')
      void page.submit()
      await flushPromises()
      await page.router.push('/orders')
      await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
      isExpired = false
      return { page, arrive }
    }

    it.each(failures)('MYSET:BR6: is reported when %s', async (_, failure) => {
      const { arrive } = await expire()
      expect(bodyText()).not.toContain(NOT_SAVED)
      arrive(failure())
      await vi.waitFor(() => expect(bodyText()).toContain(NOT_SAVED))
    })

    it.each(failures)('MYSET:BR6: is not reported to the next user, when %s', async (_, failure) => {
      const { page, arrive } = await expire()
      await page.signInWithGoogle('Bob')
      arrive(failure())
      await settle()
      expect(bodyText()).not.toContain(NOT_SAVED)
    })
  })

  it('MYSET:BR6: whose message is open stays there when the sign-in expires, until somebody signs in', async () => {
    let isExpired = true
    const orders: Answer = () => (isExpired ? refused() : Response.json({ currentPage: 1, totalItems: 0, totalPages: 0, items: [] }))
    const page = await openPage({ url: '/', api: { ...accountsApi().api, [CHANGE_MINE]: noConnection, '/orders': orders } })
    await chooseBrightness(page.app, 'dark')
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_IN_ACCOUNT))
    await page.router.push('/orders')
    await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
    isExpired = false
    await settle()
    expect(bodyText()).toContain(NOT_IN_ACCOUNT)
    await page.signInWithGoogle('Bob')
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_IN_ACCOUNT))
  })

  it('MYSET:BR6: is reported when the time of the sign-in was over before the answer', async () => {
    const { page, arrive } = await saveAndHold()
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await page.router.push('/orders')
    await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
    arrive(new TypeError('Failed to fetch'))
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_SAVED))
  })

  it('MYSET:BR6: is not reported when its user signed out, and the sign-in of the next one has expired', async () => {
    const { answer, arrive } = heldBack()
    const page = await openLoaded({ ...accountsApi().api, [CHANGE_MINE]: answer, '/orders': refused })
    await page.choose(APPEARANCE, 'Dark')
    void page.submit()
    await flushPromises()
    await signOut(page.app, 'Alice')
    await page.router.push('/sign-in')
    await page.signInWithGoogle('Bob')
    await page.router.push('/orders')
    await vi.waitFor(() => expect(page.title()).toBe('Sign in'), { timeout: 5000 })
    arrive(new TypeError('Failed to fetch'))
    await settle()
    expect(bodyText()).not.toContain(NOT_SAVED)
  })

  it('MYSET:BR6: whose message is open goes away with the user', async () => {
    const { page, arrive } = await saveAndHold()
    await page.goHome()
    arrive(new TypeError('Failed to fetch'))
    await vi.waitFor(() => expect(bodyText()).toContain(NOT_SAVED))
    await signOut(page.app, 'Alice')
    await vi.waitFor(() => expect(bodyText()).not.toContain(NOT_SAVED))
  })

  it('MYSET:BR1: and one that is saved later show nothing to the next user', async () => {
    const { api } = accountsApi({ Bob: { appearance: 'Light' } })
    const { answer, arrive } = heldBack()
    let isLastRead = false
    // Reading them again would put right at once what the test looks for.
    const read: Answer = (request, init) => (isLastRead ? new Promise(() => {}) : api[READ_MINE]!(request, init))
    const page = await openLoaded({ ...api, [READ_MINE]: read, [CHANGE_MINE]: answer })
    await page.choose(APPEARANCE, 'Dark')
    void page.submit()
    await flushPromises()
    await signOut(page.app, 'Alice')
    await page.router.push('/sign-in?redirect=/my-settings')
    await page.signInWithGoogle('Bob')
    await page.isLoaded()
    isLastRead = true
    expect(page.chosen(APPEARANCE)).toEqual(['Light'])
    arrive(saved())
    await settle()
    expect(page.chosen(APPEARANCE)).toEqual(['Light'])
    expect(site().brightness).toBe('light')
    expect(bodyText()).not.toContain(SAVED)
  })

  it('MYSET:BR4: a change that is saved after the page was left still changes the site', async () => {
    const { page, arrive } = await saveAndHold()
    await page.goHome()
    arrive(new Response(null, { status: 204 }))
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    await vi.waitFor(() => expect(site().brightness).toBe('dark'))
  })
})

describe('the time of an order', () => {
  const order = { orderId: 7, number: 'ORD-2026-000007', status: 'Pending', placedDate: '2026-12-31T18:30:00Z', total: 4, currency: 'EUR' }
  const orders: Record<string, Answer> = {
    '/orders/7': () => Response.json({ ...order, lines: [{ productId: 1, productName: 'Cappuccino', quantity: 1, unitPrice: 4 }] }),
    '/orders': () => Response.json({ currentPage: 1, totalItems: 1, totalPages: 1, items: [order] }),
  }
  const LONDON = /Dec 31, 2026, 6:30\sPM/
  const shows = (page: Awaited<ReturnType<typeof openPage>>, time: RegExp) => vi.waitFor(() => expect(page.main().text()).toMatch(time), { timeout: 5000 })
  beforeEach(() => void vi.stubEnv('TZ', 'Europe/London'))

  it.each([
    [undefined, '/orders', LONDON],
    ['device', '/orders', LONDON],
    ['Asia/Ho_Chi_Minh', '/orders', /Jan 1, 2027, 1:30\sAM/],
    ['Asia/Ho_Chi_Minh', '/orders/7', /Jan 1, 2027, 1:30\sAM/],
    ['America/New_York', '/orders/7', /Dec 31, 2026, 1:30\sPM/],
  ])('MSF_ANY_SET_HP_003: with %s, on %s', async (timeZone, url, time) => {
    await shows(await openPage({ url, api: { ...accountsApi({ Alice: { timeZone } }).api, ...orders } }), time)
  })

  it('MYSET:BR4: goes by a time zone as soon as it is saved', OPENS_LIST, async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const page = await openLoaded({ ...accountsApi().api, ...orders })
    await page.timeZone().trigger('click')
    const tokyo = () => inBody().findAll('[role="option"]').find((option) => option.text().startsWith('Asia / Tokyo'))
    await inBody().get('input[aria-label="Search by region or city"]').setValue('tokyo')
    await vi.waitFor(() => expect(tokyo()).toBeDefined())
    await tokyo()!.trigger('click')
    await page.submit()
    await vi.waitFor(() => expect(bodyText()).toContain(SAVED))
    await page.router.push('/orders')
    await shows(page, /Jan 1, 2027, 3:30\sAM/)
  })

  it('MSF_ANY_SET_BR_007: goes by the device again for the next user', async () => {
    const api = { ...accountsApi({ Alice: { timeZone: 'Asia/Tokyo' } }).api, ...orders }
    const page = await openPage({ url: '/orders', api })
    await shows(page, /Jan 1, 2027, 3:30\sAM/)
    await signOut(page.app, 'Alice')
    await page.router.push('/sign-in?redirect=/orders')
    await page.signInWithGoogle('Bob')
    await shows(page, LONDON)
  })

  it('MSF_ANY_SET_BR_008: a language and a time zone that are gone count as not set', async () => {
    localStorage.setItem('tpdtemplate.language', 'vi')
    const page = await openPage({ url: '/orders', api: { ...accountsApi({ Alice: { language: 'fr', timeZone: 'Mars/Base' } }).api, ...orders } })
    await shows(page, /18:30.*31.*2026|31.*2026.*18:30/)
    expect(site().language).toBe('vi')
  })

  it('MSF_ANY_SET_IN_005: follows as soon as late settings are there', async () => {
    const { answer, arrive } = heldBack()
    const page = await openPage({ url: '/orders', api: { [READ_MINE]: answer, ...orders } })
    await shows(page, LONDON)
    arrive(Response.json({ language: null, appearance: null, timeZone: 'Asia/Ho_Chi_Minh' }))
    await shows(page, /Jan 1, 2027, 1:30\sAM/)
  })

  it('MSF_ANY_SET_BR_006: the opening hours go by the clock of the shop', async () => {
    // 10:30 in the morning at the shop, 22:30 in New York: only one of them is open.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-02T03:30:00Z') })
    const ofTheShop = { '/site-settings': () => Response.json({ language: 'device', appearance: 'ByDevice', timeZone: 'Asia/Ho_Chi_Minh' }) }
    const first = await openPage({ url: '/first-visit', api: { ...accountsApi().api, ...ofTheShop } })
    await vi.waitFor(() => expect(first.main().text()).toContain('Open now'))
    const hours = first.main().text()
    const second = await openPage({ url: '/first-visit', api: { ...accountsApi({ Alice: { timeZone: 'America/New_York' } }).api, ...ofTheShop } })
    await vi.waitFor(() => expect(second.main().text()).toBe(hours))
  })
})
