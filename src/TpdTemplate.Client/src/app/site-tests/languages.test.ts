import { fr } from '@nuxt/ui/locale'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allTexts, chooseLanguage, homeTitle, languageSwitches, open, openLanguages, signOut, type Answer } from '@/app/testing'
import { createToken } from '@/features/auth/testing'
import { isVietnamese } from '@/shared/language/testing'
import { languages } from '@/shared/language/texts'
import { texts as vietnamese } from '@/shared/language/texts/vi'
import { articles } from '@/shared/shop/articles'
import { articleTexts } from '@/shared/shop/articleTexts'
import { shop } from '@/shared/shop/shop'

// The languages in the whole client. Whether longer texts fit is in e2e/languages.spec.ts: jsdom has no layout.

type App = Awaited<ReturnType<typeof open>>['app']

const cappuccino = { productId: 1, sku: 'CAPPU', name: 'Cappuccino', description: null, picture: null, canBeOrdered: true, stockQuantity: 1200, price: 3.5, currency: 'EUR' }
const order = {
  orderId: 7,
  number: 'ORD-2026-000007',
  status: 'Pending',
  placedDate: '2026-12-30T10:00:00Z',
  total: 1234.5,
  currency: 'EUR',
  lines: [{ productId: 1, productName: 'Cappuccino', quantity: 1200, unitPrice: 3.5 }],
}
const page = (...items: object[]): Answer => () => Response.json({ currentPage: 1, totalItems: items.length, totalPages: 1, items })
const refusal = (body: object, status = 422): Answer => () => Response.json({ title: 'Validation Failure', status, ...body }, { status })

/** One product, one order and a customer. */
const shopWithData: Record<string, Answer> = {
  '/orders/7': () => Response.json(order),
  '/orders': page(order, { ...order, orderId: 8, number: 'ORD-2026-000008', status: 'Confirmed' }, { ...order, orderId: 9, number: 'ORD-2026-000009', status: 'Cancelled' }),
  '/products': page(cappuccino),
  '/customers/me': () => Response.json({ customerId: 1, email: 'alice@example.com', fullName: 'Alice' }),
  '/users/me': () => Response.json({ isAdmin: true }),
  '/site-settings': () => Response.json({ language: 'device', appearance: 'ByDevice', timeZone: 'Asia/Ho_Chi_Minh' }),
}
const notRegistered = refusal({ detail: 'Please register as a customer first.', errorCode: 'CUSTOMER_NOT_REGISTERED' }, 404)

const browserPrefers = (...tags: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(tags)
const pageLanguage = () => document.documentElement.lang
/** Intl separates an amount and its currency with a space that does not break. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')
const textOf = (app: App) => plain(app.get('main').text())
const sent = (fetch: Awaited<ReturnType<typeof open>>['fetch'], method: string) => fetch.mock.calls.filter(([, init]) => init?.method === method)
const buttonOf = (app: App, name: RegExp) => app.get('main').findAll('button').find((button) => name.test(button.text()))!
/** What a screen reader says about a field besides its name. */
const messageOf = (field: Element) =>
  (field.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()

/** Opens the bag with some cappuccinos in it. */
async function openBag(units: number, { language = 'en', api = {} }: { language?: string; api?: Record<string, Answer> } = {}) {
  browserPrefers(language)
  const opened = await open('/products', { token: createToken({ name: 'Alice' }), api: { ...api, ...shopWithData, ...api } })
  const { app, router } = opened
  await vi.waitFor(() => expect(app.text()).toContain('Cappuccino'))
  const add = app.get('main article button')
  for (let unit = 0; unit < units; unit++) await add.trigger('click')
  await router.push('/cart')
  await vi.waitFor(() => expect(app.find('main input').exists()).toBe(true), { timeout: 5000 })
  await flushPromises()
  return opened
}

beforeEach(() => {
  browserPrefers('en-US')
})

describe('changing the language', () => {
  it('LNG_ANY_SIT_HP_001: changes the page at once, and stays on it', async () => {
    const { app, router, title } = await open('/')
    expect(title()).toBe(homeTitle)

    const { names, choose } = await openLanguages()
    expect(names).toEqual(['English', 'Tiếng Việt'])
    await choose('Tiếng Việt')

    await vi.waitFor(() => expect(isVietnamese(title())).toBe(true))
    expect(router.currentRoute.value.fullPath).toBe('/')
    const items = app.findAll('aside nav a').map((item) => item.text())
    expect(items).toHaveLength(4)
    expect(items.filter((item) => !isVietnamese(item))).toEqual([])
    expect(document.title).toBe('Trang chủ · Coffee Shop')
  })

  it.each([
    ['not signed in', 'Home', '/', undefined],
    ['not signed in', 'the sign-in page', '/sign-in', undefined],
    ['not signed in', 'an address that is unknown', '/tea/ceremony', undefined],
    ['signed in', 'her orders', '/orders', createToken()],
  ])('LNG_ANY_SIT_BR_001: somebody who is %s can do it on %s', async (_, __, url, token) => {
    const { title } = await open(url, { token })
    expect(languageSwitches()).toHaveLength(1)
    await chooseLanguage('Tiếng Việt')
    expect(isVietnamese(title())).toBe(true)
  })

  it('LNG_ANY_SIT_BR_002: loses neither the bag nor what was typed', async () => {
    const { app, router } = await openBag(2, { api: { '/customers/me': notRegistered } })
    await app.get('main form input').setValue('Alice Martin')
    await chooseLanguage('Tiếng Việt')

    expect(isVietnamese(app.get('h1').text())).toBe(true)
    expect(router.currentRoute.value.fullPath).toBe('/cart')
    expect(app.get<HTMLInputElement>('main li input').element.value).toBe('2')
    expect(app.get<HTMLInputElement>('main form input').element.value).toBe('Alice Martin')
  })

  it('LNG_ANY_SIT_BR_003: changes a message that is already on a field', async () => {
    const { app, fetch } = await openBag(1, { api: { '/customers/me': notRegistered } })
    const message = () => messageOf(app.get('main form input').element)
    await app.get('main form').trigger('submit')
    await vi.waitFor(() => expect(message()).toBe('Enter your full name.'))

    await chooseLanguage('Tiếng Việt')
    await vi.waitFor(() => expect(isVietnamese(message())).toBe(true))
    expect(sent(fetch, 'POST')).toEqual([])
  })

  it('LNG_ANY_SIT_BR_008: tells the browser and screen readers', async () => {
    await open('/')
    expect(pageLanguage()).toBe('en')
    await chooseLanguage('Tiếng Việt')
    expect(pageLanguage()).toBe('vi')
  })
})

describe('the translation', () => {
  const timeZone = 'Asia / Ho Chi Minh (GMT+7)'
  // The same in both languages: what people entered, the name of the shop, what it says in one way only, the names of the languages and of the time zones, and codes.
  const notTranslated = ['Coffee & Books', 'Nguyễn Bỉnh Khiêm', 'Nhàn', 'Cappuccino', 'CAPPU', 'Cappuccino (CAPPU)', 'Coffee', 'Coffee Shop', 'Alice', 'A', 'English', 'Tiếng Việt', 'EUR', timeZone]
  // An article stays in the language it was written in, and so does the cover of a book.
  const ofArticles = [
    ...articles.flatMap(({ title, opening, image }) => [title, `${title} · Coffee Shop`, opening, ...Object.values(image)]),
    ...Object.values(articleTexts).flatMap((text) => text.flatMap((node) => (typeof node === 'string' ? node : node.children))),
    'Frances Hodgson Burnett',
  ]
  const isTranslatable = (text: string) => /\p{L}/u.test(text) && !notTranslated.includes(text) && !ofArticles.includes(text) && !/^ORD-\d+-\d+$/.test(text)

  const readPage = async (url: string, language: string, api = shopWithData) => {
    browserPrefers(language)
    const token = url === '/sign-in' ? undefined : createToken({ name: 'Alice' })
    await open(url, { token, api })
    await flushPromises()
    await vi.waitFor(() => expect(document.querySelector('[data-slot="skeleton"], [aria-busy="true"]')).toBeNull())
  }
  /** With a coffee of today, which has to be the one that the shop names. */
  const readHome = (url: string, language: string) => readPage(url, language, { ...shopWithData, '/products': page({ ...cappuccino, sku: 'CF-SALT' }) })
  /** With what the page says when it has the time zone of the shop. */
  const readFirstVisit = async (url: string, language: string) => {
    await readPage(url, language)
    await vi.waitFor(() => expect(allTexts()).toContain(timeZone))
  }
  const readBag = async (_: string, language: string) => void (await openBag(1, { language }))
  const readRegistration = async (_: string, language: string) => void (await openBag(1, { language, api: { '/customers/me': notRegistered } }))
  const readStockDialog = async (url: string, language: string) => {
    await readPage(url, language)
    Array.from(document.querySelectorAll<HTMLElement>('main article button')).at(-1)!.click()
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"] form')).not.toBeNull())
  }
  const readPhoneMenu = async (url: string, language: string) => {
    await readPage(url, language)
    document.querySelector<HTMLElement>('header button:is([aria-label="Open navigation"], [aria-label="Mở điều hướng"])')!.click()
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"] nav')).not.toBeNull())
  }

  it.each([
    ['LNG_ANY_SIT_HP_002', 'Home', '/', readHome, ['Cappuccino']],
    ['LANG:BR2', 'First visit', '/first-visit', readFirstVisit, [timeZone]],
    ['LANG:BR2', 'Articles', '/articles', readPage, ['Bàn nhỏ bên cửa sổ']],
    ['LANG:BR2', 'an article', '/articles/ban-nho-ben-cua-so', readPage, ['Bàn nhỏ bên cửa sổ', 'Bánh sừng bò']],
    ['LNG_ANY_SIT_HP_002', 'the list of products', '/products', readPage, ['Cappuccino']],
    ['LNG_ANY_SIT_HP_002', 'her bag, empty', '/cart', readPage, []],
    ['LNG_ANY_SIT_HP_002', 'her bag, with a cappuccino', '/cart', readBag, ['Cappuccino']],
    ['LNG_ANY_SIT_HP_002', 'her orders', '/orders', readPage, []],
    ['LNG_ANY_SIT_HP_002', 'her pending order', '/orders/7', readPage, []],
    ['LNG_ANY_SIT_HP_002', 'an address that is unknown', '/tea/ceremony', readPage, []],
    ['LANG:BR2', 'the sign-in page', '/sign-in', readPage, []],
    ['LANG:BR2', 'the form to register', '/cart', readRegistration, ['Cappuccino']],
    ['LANG:BR2', 'the dialog to adjust the stock', '/products', readStockDialog, ['Cappuccino']],
    ['LANG:BR2', 'the menu of a small screen', '/', readPhoneMenu, []],
    ['LANG:BR2', 'the site settings', '/site-settings', readPage, [timeZone]],
  ])('%s: %s has no text left in English', async (_, __, url, read, entered) => {
    await read(url, 'en')
    const english = allTexts().filter(isTranslatable)
    await read(url, 'vi')
    const texts = allTexts()

    expect(english.length).toBeGreaterThan(5)
    expect(texts.filter((text) => english.includes(text))).toEqual([])
    expect(texts).toEqual(expect.arrayContaining(entered))
  })

  it('LNG_ANY_SIT_HP_002: the name of a category stays as it was entered', async () => {
    browserPrefers('vi')
    const { app } = await open('/products', { token: createToken(), api: shopWithData, categories: [{ categoryId: 1, name: 'Coffee', description: null }] })
    const names = () => app.findAll('main [role="group"] button').map((button) => button.text())
    await vi.waitFor(() => expect(names()).toHaveLength(2))
    expect(isVietnamese(names()[0]!)).toBe(true)
    expect(names()[1]).toBe('Coffee')
  })

  describe('a text that has none', () => {
    const complete = { ...vietnamese }
    afterEach(() => void Object.assign(vietnamese, complete))

    it('LNG_ANY_SIT_BR_006: is shown in English', async () => {
      delete vietnamese['bag.browse']
      browserPrefers('vi')
      const { app, title } = await open('/cart', { token: createToken() })
      expect(isVietnamese(title())).toBe(true)
      expect(app.get('main a').text()).toBe('Browse products')
    })

    it('LANG:BR7: is shown in English when it is one of the shop', async () => {
      shop.welcomeText = { en: 'Good to see you.' }
      browserPrefers('vi')
      const { app, title } = await open('/sign-in')
      expect(isVietnamese(title())).toBe(true)
      expect(app.text()).toContain('Good to see you.')
    })
  })
})

describe('the language of a visit', () => {
  it.each([
    [['vi'], 'vi'],
    [['en-GB', 'vi'], 'en'],
    [['fr', 'vi', 'en'], 'vi'],
    [['fr', 'de'], 'en'],
  ])('LNG_ANY_SIT_HP_003: the first one of a browser that prefers %j is in "%s"', async (preferred, language) => {
    browserPrefers(...preferred)
    const { title } = await open('/')
    expect(pageLanguage()).toBe(language)
    expect(isVietnamese(title())).toBe(language === 'vi')
  })

  it('LNG_ANY_SIT_BR_004: the browser remembers the choice, after signing out and for the next user', async () => {
    const first = await open('/', { token: createToken({ name: 'Alice' }) })
    await chooseLanguage('Tiếng Việt')
    expect(isVietnamese(first.title())).toBe(true)
    await signOut(first.app, 'Alice', 'Đăng xuất')
    await vi.waitFor(() => expect(first.app.text()).not.toContain('Alice'))

    const second = await open('/')
    expect(isVietnamese(second.title())).toBe(true)
    await second.router.push('/sign-in')
    await second.signInWithGoogle('Bob')
    expect(second.app.text()).toContain('Bob')
    expect(isVietnamese(second.title())).toBe(true)
  })

  it('LNG_ANY_SIT_BR_005: a remembered language that is no longer offered does not count', async () => {
    browserPrefers('fr')
    await open('/')
    await chooseLanguage('Tiếng Việt')

    shop.languages = ['en']
    const { title } = await open('/')
    expect(title()).toBe(homeTitle)
    expect(pageLanguage()).toBe('en')
  })

  it('LNG_ANY_SIT_BR_011: is the main language of the shop when the browser prefers none of its languages', async () => {
    shop.languages = ['vi', 'en']
    browserPrefers('fr')
    const { title } = await open('/')
    expect(isVietnamese(title())).toBe(true)
  })
})

describe('the languages that the shop offers', () => {
  it.each([
    ['en', 'Home', '/'],
    ['vi', 'Home', '/'],
    ['vi', 'the sign-in page', '/sign-in'],
  ])('LNG_ANY_SIT_BR_009: with "%s" only, there is nothing to choose on %s', async (language, _, url) => {
    shop.languages = [language]
    browserPrefers('fr')
    const { title } = await open(url)
    expect(pageLanguage()).toBe(language)
    expect(isVietnamese(title())).toBe(language === 'vi')
    expect(languageSwitches()).toEqual([])
  })

  it.each(['/', '/sign-in'])('SHP_ANY_SIT_HP_007: %s does not offer a language that the owner took out', async (url) => {
    shop.languages = ['en']
    await open(url)
    expect(languageSwitches()).toEqual([])
    expect(allTexts().join()).not.toContain('Tiếng Việt')
  })

  it('LNG_ANY_SIT_BR_010: another language needs its texts and its name in the list, and no page', async () => {
    languages.fr = { name: 'Français', texts: { 'page.home': 'Accueil' }, refusals: {}, ui: fr }
    shop.languages = ['en', 'vi', 'fr']
    try {
      await open('/')
      const { names, choose } = await openLanguages()
      expect(names).toEqual(['English', 'Tiếng Việt', 'Français'])
      await choose('Français')
      await vi.waitFor(() => expect(document.title).toBe('Accueil · Coffee Shop'))
      expect(pageLanguage()).toBe('fr')
    } finally {
      delete languages.fr
    }
  })

  it.each([
    ['en', 'Good to see you.', 'Our drinks', 'My basket', /menu|\bbags?\b|\bcarts?\b/i],
    ['vi', 'Rất vui được gặp bạn.', 'Đồ uống', 'Túi của tôi', /thực đơn|giỏ/i],
  ])('SHP_ANY_SIT_HP_006: in "%s" the site has the texts that the shop set', async (language, welcome, products, bag, oldWords) => {
    Object.assign(shop, {
      name: 'Garden Coffee',
      welcomeText: { en: 'Good to see you.', vi: 'Rất vui được gặp bạn.' },
      productsName: { en: 'Our drinks', vi: 'Đồ uống' },
      bagName: { en: 'My basket', vi: 'Túi của tôi' },
    })
    browserPrefers(language)
    const expectPage = (title: string, expected: string[]) => {
      const texts = allTexts()
      expect(texts).toEqual(expect.arrayContaining(['Garden Coffee', `${title} · Garden Coffee`, ...expected]))
      expect(texts.filter((text) => oldWords.test(text) || text.includes('Coffee Shop'))).toEqual([])
    }

    const signIn = await open('/sign-in')
    expectPage(signIn.title(), [welcome])
    const list = await open('/products', { token: createToken(), api: shopWithData })
    await vi.waitFor(() => expect(list.app.text()).toContain('Cappuccino'))
    expectPage(products, [products, bag])
    const { app } = await openBag(1, { language })
    expectPage(bag, [products, bag])
    await app.get('main li button:last-child').trigger('click')
    expectPage(bag, [products, bag])
  })
})

describe('dates, numbers and amounts', () => {
  it.each([
    ['en', '€1,234.50', '1,200', /Dec 30, 2026/],
    ['vi', '1.234,50 €', '1.200', /30 thg 12, 2026/],
  ])('LNG_ANY_SIT_HP_004: are written the way of "%s"', async (language, amount, stock, date) => {
    browserPrefers(language)
    const { app, router } = await open('/orders/7', { token: createToken(), api: shopWithData })
    await vi.waitFor(() => expect(textOf(app)).toContain(amount))
    expect(textOf(app)).toMatch(date)

    await router.push('/orders')
    await vi.waitFor(() => expect(app.find('tbody a').exists()).toBe(true), { timeout: 5000 })
    expect(textOf(app)).toContain(amount)
    expect(textOf(app)).toMatch(date)

    await router.push('/products')
    await vi.waitFor(() => expect(textOf(app)).toContain('Cappuccino'), { timeout: 5000 })
    await vi.waitFor(() => expect(app.get('main article').findAll('p').map((text) => text.text().split(' ').at(-1))).toContain(stock))
  })

  it('LNG_ANY_SIT_BR_007: the language changes neither the price nor the currency', async () => {
    const { app } = await open('/products', { token: createToken(), api: shopWithData })
    await vi.waitFor(() => expect(textOf(app)).toContain('€3.50'))
    await chooseLanguage('Tiếng Việt')
    expect(textOf(app)).toContain('3,50 €')
    expect(textOf(app)).not.toContain('€3.50')
  })
})

describe('messages', () => {
  /** An administrator asks for this adjustment of the stock. */
  async function adjustStock(quantity: number, answer?: Answer, language = 'vi') {
    browserPrefers(language)
    const { app, fetch } = await open('/products', { token: createToken(), api: { ...(answer && { '/stock-adjustments': answer }), ...shopWithData } })
    const dialog = () => document.querySelector('[role="dialog"]')!
    await vi.waitFor(() => expect(app.findAll('main article button')).toHaveLength(2))
    await app.findAll('main article button')[1]!.trigger('click')
    await vi.waitFor(() => expect(dialog().querySelector('input')).not.toBeNull())
    const field = dialog().querySelector('input')!
    field.value = String(quantity)
    field.dispatchEvent(new Event('input'))
    dialog().querySelector<HTMLElement>('button[type="submit"]')!.click()
    return { fetch, dialog, field }
  }

  it('LNG_ANY_SIT_FV_001: a quantity of 0 is refused on its field, before anything is sent', async () => {
    const { fetch, field } = await adjustStock(0)
    await vi.waitFor(() => expect(field.getAttribute('aria-invalid')).toBe('true'))
    expect(isVietnamese(messageOf(field))).toBe(true)
    expect(sent(fetch, 'POST')).toEqual([])
  })

  it.each([
    [128, true],
    [129, false],
  ])('LANG:BR10: a name of %i characters is sent: %s', async (length, isSent) => {
    const { app, fetch } = await openBag(1, { language: 'vi', api: { 'POST /api/v1/customers/me': () => new Promise(() => {}), '/customers/me': notRegistered } })
    const field = app.get('main form input')
    await field.setValue('a'.repeat(length))
    await app.get('main form').trigger('submit')
    if (isSent) await vi.waitFor(() => expect(sent(fetch, 'POST')).toHaveLength(1))
    else {
      await vi.waitFor(() => expect(field.attributes('aria-invalid')).toBe('true'))
      expect(messageOf(field.element)).toContain('128')
      expect(isVietnamese(messageOf(field.element))).toBe(true)
      expect(sent(fetch, 'POST')).toEqual([])
    }
  })

  it('LNG_ANY_SIT_IN_001: a refused order names the product that is short, also after another change of language', async () => {
    const detail = 'Not enough stock for: CAPPU.'
    const diagnostic = { data: { lines: [{ sku: 'CAPPU', requestedQuantity: 4, availableQuantity: 3 }] } }
    const { app } = await openBag(4, {
      language: 'vi',
      api: { 'POST /api/v1/orders': refusal({ detail, errorCode: 'ORDER_STOCK_INSUFFICIENT', diagnostic }) },
    })
    await buttonOf(app, /Đặt hàng/).trigger('click')
    await vi.waitFor(() => expect(app.find('main [role="alert"]').exists()).toBe(true))
    const alert = () => app.get('main [role="alert"]').text()
    expect(isVietnamese(alert())).toBe(true)
    expect(alert()).toContain('CAPPU')
    expect(alert()).not.toContain('Not enough')

    // LANG:BR4: the message is there already.
    await chooseLanguage('English')
    expect(alert()).toContain(detail)
    expect(isVietnamese(alert())).toBe(false)
  })

  it('LANG:BR9: a refused adjustment names the product and the stock that is left', async () => {
    const diagnostic = { data: { productId: 1, sku: 'CAPPU', adjustment: -5000, availableQuantity: 1200 } }
    const { dialog } = await adjustStock(-5000, refusal({ detail: 'Only 1200 unit(s) of CAPPU are in stock.', errorCode: 'PRODUCT_ADJUSTMENT_EXCEEDS_STOCK', diagnostic }))
    await vi.waitFor(() => expect(dialog().querySelector('[role="alert"]')).not.toBeNull())
    const alert = dialog().querySelector('[role="alert"]')!.textContent!
    expect(isVietnamese(alert)).toBe(true)
    expect(alert).toContain('CAPPU')
    expect(alert).toContain('1.200')
    expect(alert).not.toContain('in stock')
  })

  it('LNG_ANY_SIT_IN_003: a refusal without a code is the one of the API, under a heading in Vietnamese', async () => {
    const detail = 'FullName must be at most 128 characters long.'
    const { app } = await openBag(1, { language: 'vi', api: { 'POST /api/v1/customers/me': refusal({ detail, errors: { FullName: [detail] } }), '/customers/me': notRegistered } })
    await app.get('main form input').setValue('Alice Martin')
    await app.get('main form').trigger('submit')
    await vi.waitFor(() => expect(app.find('main [role="alert"]').exists()).toBe(true))
    const alert = app.get('main [role="alert"]').text()
    expect(alert).toContain(detail)
    expect(isVietnamese(alert.replace(detail, ''))).toBe(true)
    expect(alert).not.toContain('Validation Failure')
  })

  it.each([
    ['en', /not allowed/i, /again|later/i],
    ['vi', /không được phép/i, /thử lại|lát nữa/i],
  ])('LNG_ANY_SIT_IN_005: in "%s", somebody who is no administrator any more is told so, and not to try again', async (language, notAllowed, advice) => {
    const { dialog } = await adjustStock(5, () => new Response(null, { status: 403 }), language)
    await vi.waitFor(() => expect(dialog().querySelector('[role="alert"]')).not.toBeNull())
    const alert = dialog().querySelector('[role="alert"]')!.textContent!
    expect(alert).toMatch(notAllowed)
    expect(alert).not.toMatch(advice)
    expect(isVietnamese(alert)).toBe(language === 'vi')
  })

  // The client asks three times before it gives up, which takes 3 seconds.
  it.each<[string, Answer]>([
    ['cannot be reached', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['fails with a 500', refusal({ title: 'Internal Server Error' }, 500)],
  ])('LNG_ANY_SIT_IN_004: when the API %s, the site says so and offers to try again', { timeout: 15_000 }, async (_, answer) => {
    browserPrefers('vi')
    const { app, fetch } = await open('/orders', { token: createToken(), api: { '/orders': answer } })
    await vi.waitFor(() => expect(app.find('main [role="alert"]').exists()).toBe(true), { timeout: 10_000 })
    const alert = app.get('main [role="alert"]')
    const paragraphs = [...alert.element.querySelectorAll('[data-slot="title"], [data-slot="description"], button')].map((part) => part.textContent!)
    expect(paragraphs).toHaveLength(3)
    expect(paragraphs.filter((text) => !isVietnamese(text))).toEqual([])
    expect(alert.text()).not.toMatch(/Internal Server Error|Failed to fetch/)

    const before = fetch.mock.calls.length
    await alert.get('button').trigger('click')
    await vi.waitFor(() => expect(fetch.mock.calls.length).toBeGreaterThan(before))
  })
})
