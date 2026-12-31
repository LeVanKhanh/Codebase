import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { homeTitle, menuOf, open, signOut, type Answer } from '@/app/testing'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'

// The page with the products, in the whole client. What needs a layout, such as columns, colours and sizes, is in e2e/products.spec.ts.

const categories = ['Bánh ngọt', 'Cà phê', 'Matcha', 'Trà trái cây'].map((name, index) => ({ categoryId: index + 1, name, description: null }))
const [CAKES, COFFEE, MATCHA, TEA] = [1, 2, 3, 4]
const product = (productId: number, categoryId: number, sku: string, name: string, description: string, price: number, picture: string) => ({
  productId,
  categoryId,
  sku,
  name,
  description,
  picture,
  canBeOrdered: true,
  stockQuantity: null as number | null,
  price,
  currency: 'VND' as string | null,
})
/** The sample menu of product-menu-specs.md. */
const sample = [
  product(1, CAKES!, 'CK-BROWN', 'Brownie', 'Sô cô la đen, bơ', 38_000, 'brownie.webp'),
  product(2, COFFEE!, 'CF-SALT', 'Cà phê muối', 'Cà phê phin, kem muối', 35_000, 'ca-phe-muoi.webp'),
  product(3, COFFEE!, 'CF-MILK', 'Cà phê sữa đá', 'Cà phê phin, sữa đặc', 30_000, 'ca-phe-sua-da.webp'),
  product(4, COFFEE!, 'CF-CAPPU', 'Cappuccino', 'Espresso, bọt sữa nóng', 40_000, 'cappuccino.webp'),
  product(5, CAKES!, 'CK-MATCH', 'Cheesecake matcha', 'Phô mai, matcha Nhật', 55_000, 'cheesecake-matcha.webp'),
  product(6, CAKES!, 'CK-CROIS', 'Croissant bơ', 'Bánh sừng bò bơ Pháp', 32_000, 'croissant-bo.webp'),
  product(7, MATCHA!, 'MT-LATTE', 'Matcha Latte', 'Matcha Nhật, sữa tươi', 45_000, 'matcha-latte.webp'),
  product(8, TEA!, 'TE-HIBIS', 'Trà dâu hibiscus', 'Atisô đỏ, dâu tươi, bạc hà', 45_000, 'tra-dau-hibiscus.webp'),
  product(9, TEA!, 'TE-PEACH', 'Trà đào', 'Trà đen, đào, hương thảo', 40_000, 'tra-dao.webp'),
]

/** Answers as the API does, page by page. How the API searches is tested there. */
const catalogue =
  (products: object[] = sample): Answer =>
  (request) => {
    const query = new URL(request, 'http://localhost').searchParams
    const [search, categoryId, page, limit] = [query.get('search')?.toLowerCase(), query.get('categoryId'), Number(query.get('page')), Number(query.get('limit'))]
    const found = (products as typeof sample).filter(
      (item) => (!search || `${item.name} ${item.description}`.toLowerCase().includes(search)) && (!categoryId || item.categoryId === Number(categoryId)),
    )
    const items = found.slice((page - 1) * limit, page * limit)
    return Response.json({ currentPage: page, totalItems: found.length, totalPages: Math.ceil(found.length / limit), items })
  }
/** The sample, with one product changed. */
const sampleWith = (name: string, change: object) => sample.map((item) => (item.name === name ? { ...item, ...change } : item))

const alice = { '/customers/me': () => Response.json({ customerId: 1, email: 'alice@example.com', fullName: 'Alice' }) }
/** Intl separates an amount and its currency with a space that does not break. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

async function openMenu({ url = '/products', products = catalogue(), token, api = {} }: { url?: string; products?: Answer; token?: string; api?: Record<string, Answer> } = {}) {
  const opened = await open(url, { token, categories, api: { ...api, ...alice, '/products': products } })
  const { app } = opened
  const names = () => app.findAll('main article h2').map((name) => name.text())
  const card = (name: string) => app.findAll('main article').find((article) => article.get('h2').text() === name)!
  const categoryButtons = () => app.findAll('main [role="group"][aria-label="Category"] button')
  await vi.waitFor(() => expect(categoryButtons()).toHaveLength(5))
  return {
    ...opened,
    names,
    card,
    categoryButtons,
    add: (name: string) => app.get(`button[aria-label="Add ${name}"]`),
    chosen: () => categoryButtons().filter((button) => button.attributes('aria-pressed') === 'true').map((button) => button.text()),
    choose: (name: string) => categoryButtons().find((button) => button.text() === name)!.trigger('click'),
    search: (text: string) => app.get('input[aria-label="Search products"]').setValue(text),
    bag: () => menuOf(app).item('My bag').text(),
    expectNames: (...expected: string[]) => vi.waitFor(() => expect(names()).toEqual(expected), { timeout: 3000 }),
  }
}

const scrollIntoView = vi.fn()
beforeEach(() => {
  scrollIntoView.mockClear()
  // jsdom has no layout, so it has no scrolling either.
  Element.prototype.scrollIntoView = scrollIntoView
})

describe('the menu', () => {
  it.each([
    ['is not signed in', undefined],
    ['is signed in', createToken({ name: 'Alice' })],
  ])('MEN_ANY_PRD_HP_001: shows the nine products to somebody who %s', async (_, token) => {
    const { title, names, card } = await openMenu({ token })
    expect(title()).toBe('Menu')
    await vi.waitFor(() => expect(names()).toEqual(sample.map(({ name }) => name)))
    const peachTea = card('Trà đào')
    expect(peachTea.get('img').attributes('src')).toMatch(/tra-dao.*\.webp/)
    expect(plain(peachTea.text())).toContain('Trà đen, đào, hương thảo')
    expect(plain(peachTea.text())).toContain('₫40,000')
  })

  it('MEN_ANY_PRD_HP_002: shows one category, also after loading the page again', async () => {
    const { router, categoryButtons, chosen, choose, expectNames } = await openMenu()
    expect(categoryButtons().map((button) => button.text())).toEqual(['All', 'Bánh ngọt', 'Cà phê', 'Matcha', 'Trà trái cây'])
    expect(chosen()).toEqual(['All'])

    await choose('Trà trái cây')
    await expectNames('Trà dâu hibiscus', 'Trà đào')
    expect(chosen()).toEqual(['Trà trái cây'])

    const again = await openMenu({ url: router.currentRoute.value.fullPath })
    await again.expectNames('Trà dâu hibiscus', 'Trà đào')
    expect(again.chosen()).toEqual(['Trà trái cây'])
  })

  it('MEN_ANY_PRD_HP_003: searches within a category, and keeps the search in another one', async () => {
    const { app, choose, search, expectNames } = await openMenu()
    await choose('Bánh ngọt')
    await expectNames('Brownie', 'Cheesecake matcha', 'Croissant bơ')
    await search('matcha')
    await expectNames('Cheesecake matcha')
    await choose('All')
    await expectNames('Cheesecake matcha', 'Matcha Latte')
    expect(app.get<HTMLInputElement>('input[aria-label="Search products"]').element.value).toBe('matcha')
  })

  it('MENU:BR5: the chosen category stands out by more than its colour', async () => {
    const { categoryButtons, choose, chosen } = await openMenu()
    await choose('Matcha')
    await vi.waitFor(() => expect(chosen()).toEqual(['Matcha']))
    const withSign = categoryButtons().filter((button) => button.find('[data-slot="leadingIcon"]').exists())
    expect(withSign.map((button) => button.text())).toEqual(['Matcha'])
  })
})

describe('the bag', () => {
  it('MEN_ANY_PRD_HP_004: gets one unit each time, which is confirmed', async () => {
    const { title, add, bag, names } = await openMenu()
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    const confirmations = () => document.body.textContent!.split('Cappuccino added').length - 1
    await add('Cappuccino').trigger('click')
    await vi.waitFor(() => expect(confirmations()).toBeGreaterThan(0))
    const once = confirmations()
    await add('Cappuccino').trigger('click')
    await vi.waitFor(() => expect(confirmations()).toBeGreaterThan(once))
    expect(title()).toBe('Menu')
    expect(bag()).toMatch(/^My bag\s*2$/)
  })

  it('MEN_ANY_PRD_HP_005: is still full after a visitor has signed in', async () => {
    const { app, title, add, names, signInWithGoogle } = await openMenu()
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await add('Trà đào').trigger('click')
    await menuOf(app).item('My bag').trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Sign in'), { timeout: 5000 })

    await signInWithGoogle('Alice')
    expect(title()).toBe('My bag')
    expect(app.get('main ul').text()).toContain('Trà đào')
    expect(app.get<HTMLInputElement>('input[aria-label="Quantity of Trà đào"]').element.value).toBe('1')
  })

  it('MEN_ANY_PRD_BR_004: is empty after she signs out', async () => {
    const { app, title, add, bag, names } = await openMenu({ token: createToken({ name: 'Alice' }) })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await add('Trà đào').trigger('click')
    expect(bag()).toMatch(/1$/)
    await signOut(app, 'Alice')
    await vi.waitFor(() => expect(title()).toBe(homeTitle), { timeout: 5000 })
    expect(bag()).toBe('My bag')
  })

  it('MEN_ANY_PRD_BR_004: is empty after her sign-in has expired', async () => {
    const { app, router, add, bag, names } = await openMenu({
      token: createToken({ name: 'Alice' }),
      api: { '/orders': () => new Response(null, { status: 401 }) },
    })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await add('Trà đào').trigger('click')
    expect(bag()).toMatch(/1$/)
    await router.push('/orders')
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('sign-in'), { timeout: 5000 })
    await router.push('/products')
    await vi.waitFor(() => expect(app.find('aside').exists()).toBe(true))
    expect(bag()).toBe('My bag')
  })

  it('SHP_ANY_SIT_HP_008: is in the only currency of the shop, without a choice', async () => {
    const { app, router, add, names, fetch } = await openMenu({
      token: createToken({ name: 'Alice' }),
      api: { 'POST /api/v1/orders': () => new Promise(() => {}) },
    })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await add('Trà đào').trigger('click')
    await add('Trà đào').trigger('click')
    await router.push('/cart')
    await vi.waitFor(() => expect(app.text()).toContain('Your order is in VND.'), { timeout: 5000 })
    expect(app.find('main [role="combobox"]').exists()).toBe(false)

    await app.findAll('main button').find((button) => button.text() === 'Place order')!.trigger('click')
    await vi.waitFor(() => expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true))
    const [, init] = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(init!.body))).toEqual({ currency: 'VND', lines: [{ productId: 9, quantity: 2 }] })
  })

  it('SHP_ANY_SIT_HP_009: proposes the first of several currencies', async () => {
    shop.currencies = ['EUR', 'USD']
    const { app, router, add, names } = await openMenu({ token: createToken({ name: 'Alice' }) })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await add('Trà đào').trigger('click')
    await router.push('/cart')
    await vi.waitFor(() => expect(app.find('main [role="combobox"]').exists()).toBe(true), { timeout: 5000 })
    expect(app.get('main [role="combobox"]').text()).toBe('EUR')
    await app.get('main [role="combobox"]').trigger('click')
    const options = () => [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent!.trim())
    await vi.waitFor(() => expect(options()).toEqual(['EUR', 'USD']))
  })
})

describe('a card', () => {
  it.each([
    ['has no picture', null],
    ['names a picture that does not exist', 'not-there.webp'],
  ])('MEN_ANY_PRD_BR_001: has a drawing when the product %s', async (_, picture) => {
    const { names, card } = await openMenu({ products: catalogue(sampleWith('Brownie', { picture })) })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    expect(card('Brownie').find('img').exists()).toBe(false)
    expect(card('Brownie').find('.text-primary [class*="lucide"], .text-primary svg').exists()).toBe(true)
    expect(card('Trà đào').find('img').exists()).toBe(true)
  })

  it('MEN_ANY_PRD_BR_001: has a drawing when the picture cannot be loaded', async () => {
    const { names, card } = await openMenu()
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await card('Brownie').get('img').trigger('error')
    expect(card('Brownie').find('img').exists()).toBe(false)
    expect(card('Brownie').find('.text-primary [class*="lucide"], .text-primary svg').exists()).toBe(true)
  })

  it.each([
    ['has no units left', { canBeOrdered: false }, 'Out of stock', 'No price yet'],
    ['has no price of today', { canBeOrdered: false, price: 0, currency: null }, 'No price yet', 'Out of stock'],
  ])('MEN_ANY_PRD_BR_002: says why a product that %s cannot be ordered', async (_, state, text, otherText) => {
    const { names, card, add, bag } = await openMenu({ products: catalogue(sampleWith('Brownie', state)) })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    expect(card('Brownie').text()).toContain(text)
    expect(card('Brownie').text()).not.toContain(otherText)
    expect(add('Brownie').attributes('disabled')).toBeDefined()
    await add('Brownie').trigger('click')
    expect(bag()).toBe('My bag')
    expect(add('Trà đào').attributes('disabled')).toBeUndefined()
  })

  it.each([
    ['an administrator', true, createToken({ name: 'Root' })],
    ['a customer', false, createToken({ name: 'Alice' })],
    ['a visitor', false, undefined],
  ])('MEN_ADM_PRD_PM_001: shows %s the SKU, the stock and the adjustment: %s', async (_, isAdmin, token) => {
    // The API gives the stock to an administrator only.
    const products = catalogue(sample.map((item) => ({ ...item, stockQuantity: isAdmin ? 50 : null })))
    const { names, card, fetch } = await openMenu({ token, products, api: { '/users/me': () => Response.json({ isAdmin }) } })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    await flushPromises()
    const text = () => card('Trà đào').text()
    if (isAdmin) await vi.waitFor(() => expect(text()).toContain('TE-PEACH'))
    expect(text().includes('TE-PEACH')).toBe(isAdmin)
    expect(/In stock: 50/.test(text())).toBe(isAdmin)
    expect(card('Trà đào').find('button[aria-label="Adjust the stock of Trà đào"]').exists()).toBe(isAdmin)
    // Nobody is asked about before they have signed in.
    expect(fetch.mock.calls.some(([request]) => request.includes('/users/me'))).toBe(token !== undefined)
  })

  it('MENU:BR12: no longer shows the stock after the sign-in of an administrator has expired on the page', async () => {
    let isRefused = false
    const { app, names, card } = await openMenu({
      token: createToken({ name: 'Root' }),
      products: () => catalogue(sample.map((item) => ({ ...item, stockQuantity: isRefused ? null : 50 })))('/products?page=1&limit=12'),
      api: {
        '/users/me': () => Response.json({ isAdmin: true }),
        '/stock-adjustments': () => {
          isRefused = true
          return new Response(null, { status: 401 })
        },
      },
    })
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    const adjust = () => card('Trà đào').find('button[aria-label="Adjust the stock of Trà đào"]')
    await vi.waitFor(() => expect(adjust().exists()).toBe(true))
    await adjust().trigger('click')
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"] input')).not.toBeNull())
    const field = document.querySelector<HTMLInputElement>('[role="dialog"] input')!
    field.value = '5'
    field.dispatchEvent(new Event('input'))
    document.querySelector<HTMLElement>('[role="dialog"] button[type="submit"]')!.click()

    await vi.waitFor(() => expect(menuOf(app).signIn()).toBeDefined())
    await vi.waitFor(() => expect(names()).toHaveLength(9))
    expect(app.get('main').text()).not.toMatch(/In stock|TE-PEACH/)
    expect(adjust().exists()).toBe(false)
  })
})

describe('more products than one page holds', () => {
  const thirteen = Array.from({ length: 13 }, (_, index) => ({ ...sample[6]!, productId: index + 1, name: `Drink ${index + 1}`, categoryId: index < 6 ? MATCHA! : TEA! }))
  const drinks = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, index) => `Drink ${first + index}`)

  it('MEN_ANY_PRD_BR_003: shows 12, then the last one from the top, and goes back', async () => {
    const { app, router, chosen, choose, expectNames } = await openMenu({ products: catalogue(thirteen) })
    await expectNames(...drinks(1, 12))
    expect(scrollIntoView).not.toHaveBeenCalled()
    const secondPage = () => app.get('main nav button[aria-label="Page 2"]')

    await secondPage().trigger('click')
    await expectNames('Drink 13')
    expect(scrollIntoView).toHaveBeenCalledOnce()

    router.back()
    await expectNames(...drinks(1, 12))

    await secondPage().trigger('click')
    await expectNames('Drink 13')
    await choose('Matcha')
    await expectNames(...drinks(1, 6))
    expect(chosen()).toEqual(['Matcha'])
    expect(router.currentRoute.value.query).toEqual({ categoryId: String(MATCHA) })
  })

  it('MENU:BR6: a search starts from the first page', async () => {
    const { search, expectNames } = await openMenu({ url: '/products?page=2', products: catalogue(thirteen) })
    await expectNames('Drink 13')
    await search('drink 1')
    await expectNames('Drink 1', 'Drink 10', 'Drink 11', 'Drink 12', 'Drink 13')
  })
})

describe('an address that makes no sense', () => {
  it.each([
    ['a category that does not exist', '/products?categoryId=999'],
    ['a search of 101 characters', `/products?search=${'a'.repeat(101)}`],
  ])('MEN_ANY_PRD_EC_005: with %s shows the whole menu', async (_, url) => {
    const { app, chosen, expectNames } = await openMenu({ url })
    await expectNames(...sample.map(({ name }) => name))
    expect(chosen()).toEqual(['All'])
    expect(app.get<HTMLInputElement>('input[aria-label="Search products"]').element.value).toBe('')
  })

  it('MENU:BR5: never says that nothing was found before it knows whether the category exists', async () => {
    let answer: (response: Response) => void = () => {}
    const { app } = await open('/products?categoryId=999', {
      api: { '/api/v1/categories': () => new Promise((resolve) => (answer = resolve)), '/products': catalogue() },
    })
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(app.get('main').text()).not.toContain('No products match your search.')
    answer(Response.json(categories))
    await vi.waitFor(() => expect(app.findAll('main article')).toHaveLength(9))
  })
})

it('MAINT:VR14: the search field takes no more than the API does', async () => {
  const { app } = await openMenu()
  expect(app.get('input[aria-label="Search products"]').attributes('maxlength')).toBe('100')
})

describe('MEN_ANY_PRD_EC_004', () => {
  it('shows placeholders while the products are loading', async () => {
    const { app, names } = await openMenu({ products: () => new Promise(() => {}) })
    expect(app.get('main ul').attributes('aria-busy')).toBe('true')
    expect(app.findAll('main ul [data-slot="base"], main ul .animate-pulse').length).toBeGreaterThan(0)
    expect(names()).toEqual([])
    expect(app.text()).not.toContain('No products match your search.')
  })

  it('says that nothing was found', async () => {
    const { app } = await openMenu({ url: '/products?search=pizza' })
    await vi.waitFor(() => expect(app.get('main').text()).toContain('No products match your search.'))
  })

  // The client asks three times before it gives up, which takes 3 seconds.
  it('says what went wrong and offers to try again', { timeout: 15_000 }, async () => {
    let isReachable = false
    const { app, expectNames } = await openMenu({
      products: (request) => (isReachable ? catalogue()(request) : Promise.reject(new TypeError('Failed to fetch'))),
    })
    const tryAgain = () => app.findAll('main [role="alert"] button').find((button) => button.text() === 'Try again')
    await vi.waitFor(() => expect(tryAgain()).toBeDefined(), { timeout: 10_000 })
    expect(app.get('main [role="alert"]').text()).toMatch(/connection|reach/i)
    isReachable = true
    await tryAgain()!.trigger('click')
    await expectNames(...sample.map(({ name }) => name))
  })
})
