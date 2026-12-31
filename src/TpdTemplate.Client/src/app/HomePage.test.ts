import { de } from '@nuxt/ui/locale'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createToken } from '@/features/auth/testing'
import { languages } from '@/shared/language/texts'
import { shop } from '@/shared/shop/shop'
import { homeTitle, menuOf, open, writeArticles, type Answer } from './testing'

// Home in the whole client. What needs a layout, such as places, sizes and contrast, is in e2e/home.spec.ts.

const product = (productId: number, sku: string, name: string, description: string | null, price: number, picture: string | null) => ({
  productId,
  sku,
  name,
  description,
  picture,
  canBeOrdered: true,
  stockQuantity: null,
  price,
  currency: 'VND' as string | null,
})
const saltCoffee = product(1, 'CF-SALT', 'Cà phê muối', 'Cà phê phin, kem muối', 35_000, 'ca-phe-muoi.webp')
const peachTea = product(9, 'TE-PEACH', 'Trà đào', 'Trà đen, đào, hương thảo', 40_000, 'tra-dao.webp')

/** Answers as the API does: it finds a part of a SKU, name or description, sorts by SKU when asked to, and gives at most 50 at once. */
const catalogue =
  (...products: ReturnType<typeof product>[]): Answer =>
  (request) => {
    const query = new URL(request, 'http://localhost').searchParams
    const search = query.get('search')?.toLowerCase() ?? ''
    const [page, limit] = [Number(query.get('page') ?? 1), Math.min(Number(query.get('limit') ?? 10), 50)]
    const sortBy = query.get('orderBy')?.toLowerCase() === 'sku' ? 'sku' : 'name'
    const found = products
      .filter(({ sku, name, description }) => `${sku}|${name}|${description}`.toLowerCase().includes(search))
      .sort((a, b) => (a[sortBy] < b[sortBy] ? -1 : 1))
    const items = found.slice((page - 1) * limit, page * limit)
    return Response.json({ currentPage: page, totalItems: found.length, totalPages: Math.ceil(found.length / limit), items })
  }

/** Intl separates an amount and its currency with a space that does not break. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

async function openHome({ products = catalogue(saltCoffee, peachTea), token, api = {} }: { products?: Answer; token?: string; api?: Record<string, Answer> } = {}) {
  const opened = await open('/', { token, api: { ...api, '/products': products } })
  const { app } = opened
  const blocks = () => app.findAll('main section')
  const block = (title: string) => blocks().find((section) => section.find('h2').exists() && section.get('h2').text() === title)
  const today = () => block('Coffee of today')
  return {
    ...opened,
    blocks,
    block,
    today,
    textOfToday: () => plain(today()?.text() ?? ''),
    opening: () => blocks()[0]!,
    message: () => block('Message of the morning')!,
    expectToday: (text: string) => vi.waitFor(() => expect(plain(today()?.text() ?? '')).toContain(text)),
  }
}

beforeEach(() => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US'])
})

describe('Home', () => {
  it.each([
    ['somebody not signed in', undefined, false],
    ['Alice', createToken({ name: 'Alice' }), false],
    ['Root', createToken({ name: 'Root' }), true],
  ])('HOM_ANY_PAG_HP_001: shows %s the opening, the coffee of today, the message, the new articles and the book', async (_, token, isAdmin) => {
    const { app, title, blocks, opening, message, expectToday, today } = await openHome({ token, api: { '/users/me': () => Response.json({ isAdmin }) } })
    await expectToday('Cà phê muối')
    expect(title()).toBe(homeTitle)
    expect(blocks().map((block) => block.find('h2').exists() && block.get('h2').text())).toEqual([false, 'Coffee of today', 'Message of the morning', 'New articles', 'Suggested book'])

    expect(opening().get('img').attributes('src')).toBe(shop.picture)
    expect(opening().text()).toContain('Coffee & Books')
    expect(app.findAll('h1 > span').map((line) => line.text())).toEqual(['The shop without a name, without sorrow,', 'The shop with you, with love'])

    expect(message().get('blockquote').text()).toBe('Foolish, I look for a quiet place;\nthe wise, they go where the crowd is.')
    expect(message().get('figcaption').text()).toBe('Nguyễn Bỉnh Khiêm, Nhàn')
    // The same for everybody: an administrator does not get what the list of products has for them.
    expect(today()!.text()).not.toMatch(/CF-SALT|In stock/)
  })

  it('HOM_ANY_PAG_HP_002: has the coffee of today, and nothing that fills the bag', async () => {
    const { app, expectToday, today, textOfToday } = await openHome()
    await expectToday('Cà phê muối')
    expect(today()!.get('img').attributes('src')).toMatch(/ca-phe-muoi.*\.webp/)
    expect(textOfToday()).toContain('Cà phê phin, kem muối')
    expect(textOfToday()).toContain('₫35,000')
    expect(app.findAll('main button').map((button) => button.text())).toEqual(['All', 'Coffee', 'Books', 'Knowledge', 'Essays'])
    expect(menuOf(app).item('My bag').text()).toBe('My bag')
  })

  it.each([
    ['Menu', 'the opening'],
    ['View menu', 'Coffee of today'],
  ])('HOM_ANY_PAG_HP_003: "%s" of %s leads to the list of products', async (label, where) => {
    const { title, router, expectToday, opening, today } = await openHome()
    await expectToday('Cà phê muối')
    const block = where === 'the opening' ? opening() : today()!
    const link = block.findAll('a').find((candidate) => candidate.text() === label)
    expect(link).toBeDefined()
    await link!.trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Menu'), { timeout: 5000 })
    expect(router.currentRoute.value.fullPath).toBe('/products')
  })
})

describe('the coffee of today', () => {
  it('HOM_ANY_PAG_BR_001: is as the catalogue has it now', async () => {
    const { expectToday, textOfToday } = await openHome({
      products: catalogue({ ...saltCoffee, name: 'Cà phê kem muối', description: null, price: 39_000 }),
    })
    await expectToday('Cà phê kem muối')
    expect(textOfToday()).toContain('₫39,000')
    expect(textOfToday()).not.toMatch(/Cà phê phin|null/)
  })

  it.each([
    ['has no units left', { canBeOrdered: false }, 'Out of stock', 'No price yet'],
    ['has no price of today', { canBeOrdered: false, price: 0, currency: null }, 'No price yet', 'Out of stock'],
  ])('HOM_ANY_PAG_BR_002: stays and says so when it %s', async (_, state, text, otherText) => {
    const { expectToday, textOfToday } = await openHome({ products: catalogue({ ...saltCoffee, ...state }) })
    await expectToday('Cà phê muối')
    expect(textOfToday()).toContain(text)
    expect(textOfToday()).not.toContain(otherText)
  })

  it.each([
    ['has no picture', null],
    ['names a picture that does not exist', 'not-there.webp'],
  ])('HOM_ANY_PAG_BR_003: has a drawing when it %s', async (_, picture) => {
    const { expectToday, today } = await openHome({ products: catalogue({ ...saltCoffee, picture }) })
    await expectToday('Cà phê muối')
    expect(today()!.find('img').exists()).toBe(false)
    expect(today()!.find('.text-primary [class*="lucide"], .text-primary svg').exists()).toBe(true)
  })

  it('HOM_ANY_PAG_BR_003: has a drawing when its picture cannot be loaded', async () => {
    const { expectToday, today } = await openHome()
    await expectToday('Cà phê muối')
    await today()!.get('img').trigger('error')
    expect(today()!.find('img').exists()).toBe(false)
    expect(today()!.find('.text-primary [class*="lucide"], .text-primary svg').exists()).toBe(true)
  })

  it.each([
    ['the shop names none', undefined, [saltCoffee]],
    ['it was deleted', 'CF-SALT', [peachTea]],
    ['no product has the SKU, although one contains it', 'CF-SAL', [saltCoffee]],
  ])('HOM_ANY_PAG_BR_004: is left out when %s', async (_, sku, products) => {
    shop.productOfToday = sku === undefined ? undefined : { sku, title: 'Coffee of today' }
    const { app, blocks, today, message, fetch } = await openHome({ products: catalogue(...products) })
    if (sku !== undefined) await vi.waitFor(() => expect(fetch.mock.calls.some(([request]) => request.includes('/products'))).toBe(true))
    await vi.waitFor(() => expect(today()).toBeUndefined())
    await flushPromises()
    expect(today()).toBeUndefined()
    expect(blocks().map((block) => block.find('h2').exists() && block.get('h2').text())).toEqual([false, 'Message of the morning', 'New articles', 'Suggested book'])
    expect(message().text()).toContain('Foolish')
    expect(app.find('main [role="alert"]').exists()).toBe(false)
  })

  it('HOM_ANY_PAG_BR_005: is found among similar ones', async () => {
    const { expectToday, today, textOfToday } = await openHome({
      products: catalogue(
        product(10, 'A-CF-SALT', 'Cà phê muối đá', null, 36_000, null),
        product(11, 'CF-SALT-L', 'Cà phê muối lớn', null, 45_000, null),
        saltCoffee,
      ),
    })
    await expectToday('₫35,000')
    expect(today()!.get('h3').text()).toBe('Cà phê muối')
    expect(textOfToday()).not.toMatch(/36,000|45,000/)
  })

  it('HOME:BR4: is found behind more similar ones than the API gives at once', async () => {
    const similar = Array.from({ length: 60 }, (_, index) => product(100 + index, `A${100 + index}-CF-SALT`, `Drink ${index}`, null, 1_000, null))
    const { expectToday } = await openHome({ products: catalogue(...similar, saltCoffee) })
    await expectToday('₫35,000')
  })

  it.each([
    ['Our books', 'View our books'],
    ['BBQ & Grill', 'View BBQ & Grill'],
    ['Đồ uống Huế', 'View đồ uống Huế'],
  ])('HOME:BR4: leads to the list of products in the words of the shop: "%s"', async (word, label) => {
    shop.productsName = word
    const { app, expectToday, opening, today } = await openHome()
    await expectToday('Cà phê muối')
    expect(opening().get('a').text()).toBe(word)
    expect(today()!.get('a').text()).toBe(label)
    expect(app.get('main').text()).not.toMatch(/menu/i)
  })

  it('HOME:BR4: keeps the capital of a German noun', async () => {
    languages.de = { name: 'Deutsch', texts: { 'home.viewProducts': '{products} ansehen' }, refusals: {}, ui: de }
    Object.assign(shop, { languages: ['de'], productsName: { en: 'Menu', de: 'Speisekarte' } })
    try {
      const { app } = await openHome()
      await vi.waitFor(() => expect(app.get('main').text()).toContain('Cà phê muối'))
      expect(app.findAll('main a').map((link) => link.text()).slice(0, 4)).toEqual(['Speisekarte', 'Read articles', 'First visit', 'Speisekarte ansehen'])
    } finally {
      delete languages.de
    }
  })
})

describe('while the coffee of today is not there', () => {
  it('HOM_ANY_PAG_EC_002: has a placeholder while it is loading', async () => {
    const { title, today, message } = await openHome({ products: () => new Promise(() => {}) })
    expect(title()).toBe(homeTitle)
    expect(message().text()).toContain('Foolish')
    expect(today()!.attributes('aria-busy')).toBe('true')
    expect(today()!.find('.animate-pulse').exists()).toBe(true)
    expect(today()!.text()).toBe('Coffee of today')
  })

  // The client asks three times before it gives up, which takes 3 seconds.
  it('HOM_ANY_PAG_EC_002, HOM_ANY_PAG_EC_003: says what went wrong, and shows it after "Try again"', { timeout: 15_000 }, async () => {
    let isReachable = false
    const { title, today, message, expectToday } = await openHome({
      products: (request) => (isReachable ? catalogue(saltCoffee)(request) : Promise.reject(new TypeError('Failed to fetch'))),
    })
    const tryAgain = () => today()!.findAll('[role="alert"] button').find((button) => button.text() === 'Try again')
    expect(message().text()).toContain('Foolish')
    await vi.waitFor(() => expect(tryAgain()).toBeDefined(), { timeout: 10_000 })
    expect(today()!.get('[role="alert"]').text()).toMatch(/connection|reach/i)
    expect(title()).toBe(homeTitle)
    expect(message().text()).toContain('Foolish')

    isReachable = true
    await tryAgain()!.trigger('click')
    await expectToday('Cà phê muối')
    expect(today()!.find('[role="alert"]').exists()).toBe(false)
  })
})

describe('what the shop sets', () => {
  it.each([
    ['en', ['Tea & Music', 'A garden in town,', 'open for you', 'Tea of today', 'Slowly is also a way.', 'A guest', 'The guest book']],
    ['vi', ['Trà & Nhạc', 'Khu vườn trong phố,', 'mở cửa chờ bạn', 'Trà hôm nay', 'Chậm cũng là một cách đi.', 'Một vị khách', 'Sổ lưu niệm']],
  ])('SHP_ANY_SIT_HP_010: in "%s" Home says what the shop set', async (language, expected) => {
    // Those have a test of their own: SHP_ANY_SIT_HP_012 in site-tests/articles.test.ts.
    writeArticles({})
    Object.assign(shop, {
      suggestedBook: undefined,
      sloganIntro: { en: 'Tea & Music', vi: 'Trà & Nhạc' },
      slogan: [
        { en: 'A garden in town,', vi: 'Khu vườn trong phố,' },
        { en: 'open for you', vi: 'mở cửa chờ bạn' },
      ],
      productOfToday: { sku: 'TE-PEACH', title: { en: 'Tea of today', vi: 'Trà hôm nay' } },
      message: {
        text: { en: 'Slowly is also a way.', vi: 'Chậm cũng là một cách đi.' },
        author: { en: 'A guest', vi: 'Một vị khách' },
        work: { en: 'The guest book', vi: 'Sổ lưu niệm' },
      },
    })
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue([language])
    const { app } = await openHome()
    const text = () => app.get('main').text()
    await vi.waitFor(() => expect(text()).toContain('Trà đào'))
    for (const part of expected) expect(text()).toContain(part)
    expect(text()).not.toMatch(/Coffee|sorrow|with love|Foolish|muộn phiền|tình yêu|Cà phê|Ta dại|Khiêm|Nhàn/)
  })
})

describe('something to read', () => {
  /** The titles of the cards, the topics, and the chosen one. */
  const readingOf = ({ app }: Awaited<ReturnType<typeof openHome>>) => ({
    titles: () => app.findAll('main article h3').map((title) => title.text()),
    topics: () => app.findAll('main [aria-label="Topic"] button').map((button) => button.text()),
    chosen: () => app.findAll('main [aria-pressed="true"]').map((button) => button.text()),
    choose: (topic: string) => app.findAll('main [aria-label="Topic"] button').find((button) => button.text() === topic)!.trigger('click'),
    use: (link: string) => app.findAll('main a').find((candidate) => candidate.text() === link)!.trigger('click'),
  })
  const samples = ['Có gì trong một ly cà phê sữa đá?', 'Khu vườn bí mật và niềm vui chăm chút', 'Đọc xong một chương, bạn nhớ điều gì?', 'Bàn nhỏ bên cửa sổ']

  it('HOM_ANY_PAG_HP_005: "Read articles" leads to Articles, with "All" chosen', async () => {
    const home = await openHome()
    expect(home.opening().findAll('a').map((link) => link.text())).toEqual(['Menu', 'Read articles', 'First visit'])
    await readingOf(home).use('Read articles')
    await vi.waitFor(() => expect(home.title()).toBe('Articles'), { timeout: 5000 })
    expect(home.router.currentRoute.value.fullPath).toBe('/articles')
    expect(readingOf(home).chosen()).toEqual(['All'])
  })

  it('HOM_ANY_PAG_HP_006: has the new articles, by topic, and "See all" keeps the topic', async () => {
    const home = await openHome()
    const { titles, chosen, choose, use } = readingOf(home)
    expect(titles()).toEqual(samples)
    expect(chosen()).toEqual(['All'])
    await choose('Books')
    expect(titles()).toEqual([samples[1]])
    expect(chosen()).toEqual(['Books'])
    expect(home.router.currentRoute.value.fullPath).toBe('/')
    await use('See all')
    await vi.waitFor(() => expect(home.title()).toBe('Articles'), { timeout: 5000 })
    expect(chosen()).toEqual(['Books'])
    expect(home.app.findAll('main article h2').map((title) => title.text())).toEqual([samples[1]])
  })

  it('HOM_ANY_PAG_HP_007: has the suggested book, which leads to its article', async () => {
    const home = await openHome()
    const book = home.block('Suggested book')!
    expect(book.get('h3').text()).toBe('The Secret Garden')
    expect(book.text()).toContain('Frances Hodgson Burnett')
    expect(book.get('[aria-hidden="true"]').text()).toMatch(/The Secret Garden\s*F\. H\. Burnett/)
    await readingOf(home).use('What we thought of it')
    await vi.waitFor(() => expect(home.title()).toBe(samples[1]), { timeout: 5000 })
  })

  it.each([
    [3, ['Tea 3', 'Tea 2', 'Tea 1']],
    [4, ['Tea 4', 'Tea 3', 'Tea 2', 'Tea 1']],
    [5, ['Tea 5', 'Tea 4', 'Tea 3', 'Tea 2']],
  ])('HOM_ANY_PAG_BR_006: of %i articles it has the newest, at most four', async (number, expected) => {
    writeArticles(Object.fromEntries(Array.from({ length: number }, (_, index) => [`tea-${index + 1}`, { title: `Tea ${index + 1}`, date: `2026-12-0${index + 1}` }])))
    const home = await openHome()
    expect(readingOf(home).titles()).toEqual(expected)
  })

  it('HOM_ANY_PAG_BR_007: a topic shows its own newest, also when none is among the newest of all', async () => {
    const coffees = Array.from({ length: 5 }, (_, index) => [`coffee-${index + 1}`, { title: `Coffee ${index + 1}`, date: `2026-12-1${index}` }])
    writeArticles({ book: { title: 'An old book', topic: 'books', date: '2026-01-01' }, ...Object.fromEntries(coffees) })
    const { titles, topics, choose } = readingOf(await openHome())
    expect(titles()).toEqual(['Coffee 5', 'Coffee 4', 'Coffee 3', 'Coffee 2'])
    expect(topics()).toEqual(['All', 'Coffee', 'Books'])
    await choose('Books')
    expect(titles()).toEqual(['An old book'])
  })

  it.each([
    ['has no article', true, []],
    ['suggests no book', false, ['Read articles', 'New articles']],
  ])('HOM_ANY_PAG_BR_008: when the shop %s, Home says nothing about it', async (_, isWithoutArticles, seen) => {
    shop.suggestedBook = undefined
    if (isWithoutArticles) writeArticles({})
    const { app, expectToday, message } = await openHome()
    await expectToday('Cà phê muối')
    expect(message().text()).toContain('Foolish')
    const text = app.get('main').text()
    expect(['Read articles', 'New articles', 'Suggested book'].filter((part) => text.includes(part))).toEqual(seen)
    expect(app.find('main [role="alert"]').exists()).toBe(false)
  })
})
