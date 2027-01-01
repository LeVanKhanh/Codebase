import { DOMWrapper, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createToken } from '@/features/auth/testing'
import { homeTitle, languageSwitches, menuOf, open, signOut, type Answer } from './testing'

// The menu in the whole client. Sizes, places, colours, motion and the menu of a small screen are in e2e/menu.spec.ts: jsdom has no layout.

const admin: Answer = () => Response.json({ isAdmin: true })
const SIDEBAR_KEY = 'tpdtemplate.sidebar-narrow'

const drinks = [
  { productId: 1, sku: 'CAP', name: 'Cappuccino', description: null, picture: null, canBeOrdered: true, stockQuantity: null, price: 4, currency: 'EUR' },
  { productId: 2, sku: 'MOC', name: 'Mocha', description: null, picture: null, canBeOrdered: true, stockQuantity: null, price: 5, currency: 'EUR' },
]
const order = {
  orderId: 7,
  number: 'ORD-2026-000007',
  status: 'Pending',
  placedDate: '2026-12-26T08:00:00Z',
  total: 4,
  currency: 'EUR',
  lines: [{ productId: 1, productName: 'Cappuccino', quantity: 1, unitPrice: 4 }],
}

describe('Home', () => {
  it('NAV_ANY_MNU_HP_001: is where the site starts', async () => {
    const { app, title } = await open('/')
    expect(title()).toBe(homeTitle)
    expect(menuOf(app).current()).toEqual(['Home'])
  })
})

describe('the items', () => {
  it('NAV_ANY_MNU_HP_002: a visitor has the group of the shop, and a way to sign in', async () => {
    const { app, title } = await open('/')
    const { sidebar, items, signIn } = menuOf(app)
    expect(sidebar().text()).toContain('Welcome!')
    expect(items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles'])
    expect(sidebar().get('nav').text()).toContain('Shop')
    expect(sidebar().text()).not.toContain('My account')

    await signIn()!.trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Sign in'), { timeout: 5000 })
  })

  it('NAV_ANY_MNU_HP_003: a signed-in user also has their name and their orders', async () => {
    const { app, fetch } = await open('/', { token: createToken({ name: 'Alice Martin' }) })
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me'), expect.anything()))
    await flushPromises()
    const { sidebar, items, signIn, user } = menuOf(app)
    expect(user('Alice Martin')!.text()).toMatch(/^AM\s*Alice Martin$/)
    expect(sidebar().text()).not.toMatch(/Welcome!|Sign in|Administrator/)
    expect(signIn()).toBeUndefined()
    expect(items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles', 'My orders'])
    expect(sidebar().get('nav').text()).toMatch(/Shop.*My account/s)
  })

  it.each([
    ['her address', { name: 'Alice Martin', email: 'alice@example.com' }, false, /^alice@example\.com\s*My settings\s*Sign out$/],
    ['also her name when the sidebar is narrow', { name: 'Alice Martin', email: 'alice@example.com' }, true, /^Alice Martin\s*alice@example\.com\s*My settings\s*Sign out$/],
    ['no address when the sign-in has none', { name: 'Alice Martin' }, false, /^My settings\s*Sign out$/],
    ['no second address when it is there as the name', { name: null, email: 'alice@example.com' }, false, /^My settings\s*Sign out$/],
  ])('NAV_ANY_MNU_HP_003: the menu on her name has %s', async (_, claims, isNarrow, content) => {
    localStorage.setItem(SIDEBAR_KEY, String(isNarrow))
    const { app } = await open('/', { token: createToken(claims) })
    await menuOf(app).user(claims.name ?? claims.email!)!.trigger('click')
    const accountMenu = () => new DOMWrapper(document.body).find('[role="menu"]')
    await vi.waitFor(() => expect(accountMenu().exists()).toBe(true))
    expect(accountMenu().text()).toMatch(content)
  })

  it('NAV_ANY_MNU_HP_003: "My settings" in the menu on her name opens them, and no item stands out', async () => {
    const { app, title } = await open('/', { token: createToken({ name: 'Alice Martin' }) })
    await menuOf(app).user('Alice Martin')!.trigger('click')
    const mySettings = () => new DOMWrapper(document.body).findAll('[role="menuitem"]').find((entry) => entry.text() === 'My settings')
    await vi.waitFor(() => expect(mySettings()).toBeDefined())
    await mySettings()!.trigger('click')
    await vi.waitFor(() => expect(title()).toBe('My settings'), { timeout: 5000 })
    expect(menuOf(app).current()).toEqual([])
  })

  it.each([
    ['the first and the last word of a name', { name: 'Lê Văn Khánh' }, 'LK', 'Lê Văn Khánh'],
    ['one word', { name: 'Zoë' }, 'Z', 'Zoë'],
    ['the e-mail address, without a name', { name: null, email: 'bob@example.com' }, 'B', 'bob@example.com'],
    ['"Account", without both', { name: null }, 'A', 'Account'],
  ])('NAV:BR5: the initials are those of %s', async (_, claims, initials, name) => {
    const { app } = await open('/', { token: createToken(claims) })
    const text = menuOf(app).user(name)!.text()
    expect(text.slice(0, -name.length).trim()).toBe(initials)
    expect(text.endsWith(name)).toBe(true)
  })

  it.each([
    ['/products', 'Menu', 'Menu'],
    ['/cart', 'My bag', 'My bag'],
    ['/articles', 'Articles', 'Articles'],
    ['/articles/ban-nho-ben-cua-so', 'Articles', 'Bàn nhỏ bên cửa sổ'],
    ['/orders', 'My orders', 'My orders'],
    ['/orders/7', 'My orders', 'Order ORD-2026-000007'],
  ])('NAV_ANY_MNU_HP_004: on %s only "%s" stands out', async (url, item, pageTitle) => {
    const { app, title } = await open(url, { token: createToken(), api: { '/orders/7': () => Response.json(order) } })
    expect(title()).toBe(pageTitle)
    expect(menuOf(app).current()).toEqual([item])
  })

  it.each([
    ['Home', '/', true],
    ['an address that is unknown', '/tea/ceremony', true],
    ['the sign-in page', '/sign-in', false],
  ])('NAV_ANY_MNU_BR_001: on %s the menu is there: %s, %s', async (_, url, isThere) => {
    const { app } = await open(url)
    expect(app.find('nav[aria-label="Main"]').exists()).toBe(isThere)
    expect(app.find('button[aria-label="Open navigation"]').exists()).toBe(isThere)
  })

  it('NAV_ANY_MNU_PM_003: a visitor who chooses their bag signs in first', async () => {
    const { app, title, signInWithGoogle } = await open('/')
    await menuOf(app).item('My bag').trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Sign in'), { timeout: 5000 })
    await signInWithGoogle()
    expect(title()).toBe('My bag')
  })
})

describe('the top of the page', () => {
  it.each([
    ['signed in', createToken()],
    ['not signed in', undefined],
  ])('NAV_ANY_MNU_BR_002: has the name of the shop, the language and the colour mode for somebody who is %s', async (_, token) => {
    const { app } = await open('/', { token })
    expect(app.get('header').text()).toContain('Coffee Shop')
    const switches = (part: string) => app.get(part).findAll('button').filter((button) => /^Switch to (light|dark) mode$/.test(button.attributes('aria-label') ?? ''))
    expect(switches('header')).toHaveLength(1)
    expect(switches('aside')).toHaveLength(0)
    expect(languageSwitches(app.get('header'))).toHaveLength(1)
    expect(languageSwitches(app.get('aside'))).toHaveLength(0)
    expect(menuOf(app).sidebar().text()).not.toContain('Coffee Shop')
  })
})

describe('an administrator', () => {
  const token = () => createToken({ name: 'Test User' })

  it('NAV_ANY_MNU_PM_001: is shown as one', async () => {
    const { app } = await open('/', { token: token(), api: { '/users/me': admin } })
    await vi.waitFor(() => expect(menuOf(app).user('Test User')!.text()).toMatch(/^TU\s*Test User\s*Administrator$/))
  })

  it.each<[string, Answer]>([
    ['is refused', () => new Response(null, { status: 403 })],
    ['fails', () => new Response(null, { status: 500 })],
    ['is never answered', () => new Promise(() => {})],
  ])('NAV_ANY_MNU_PM_002: is not shown as one when the question %s', async (_, me) => {
    const { app, fetch } = await open('/', { token: token(), api: { '/users/me': me } })
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me'), expect.anything()))
    await flushPromises()
    expect(menuOf(app).user('Test User')!.text()).toMatch(/^TU\s*Test User$/)
    expect(app.text()).not.toContain('Administrator')
  })

  const groups = (app: Parameters<typeof menuOf>[0]) =>
    menuOf(app).sidebar().findAll('nav ul').map((list) => ({
      name: document.getElementById(list.attributes('aria-labelledby')!)!.textContent!.trim(),
      items: list.findAll('a').map((link) => link.text()),
    }))

  it('NAV_ANY_MNU_PM_006: has a group of their own, with the site settings', async () => {
    const api = { '/users/me': admin, '/site-settings': () => Response.json({ language: 'device', appearance: 'ByDevice', timeZone: 'Asia/Ho_Chi_Minh' }) }
    const { app, title } = await open('/', { token: token(), api })
    await vi.waitFor(() => expect(groups(app)).toHaveLength(3))
    expect(groups(app).map(({ name }) => name)).toEqual(['Shop', 'My account', 'Admin'])
    expect(groups(app)[2]!.items).toEqual(['Site settings'])

    await menuOf(app).item('Site settings').trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Site settings'), { timeout: 5000 })
    expect(menuOf(app).current()).toEqual(['Site settings'])
  })

  it('NAV_ANY_MNU_PM_007: has no such group when the site cannot find out', async () => {
    const { app, fetch } = await open('/', { token: token(), api: { '/users/me': () => new Response(null, { status: 403 }) } })
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me'), expect.anything()))
    await flushPromises()
    expect(groups(app).map(({ name }) => name)).toEqual(['Shop', 'My account'])
  })
})

describe('the sidebar', () => {
  const isFull = (app: Parameters<typeof menuOf>[0]) => menuOf(app).toggle().attributes('aria-expanded') === 'true'

  it('NAV_ANY_MNU_HP_005: is full the first time, and stays narrow when the page is loaded again', async () => {
    const first = await open('/')
    expect(isFull(first.app)).toBe(true)
    await menuOf(first.app).toggle().trigger('click')
    expect(isFull(first.app)).toBe(false)
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('true')

    const second = await open('/')
    expect(isFull(second.app)).toBe(false)
    await menuOf(second.app).toggle().trigger('click')
    expect(isFull(second.app)).toBe(true)
    expect(isFull((await open('/')).app)).toBe(true)
  })

  it('NAV_ANY_MNU_BR_006: stays narrow for whoever signs in next', async () => {
    const { app, title, signInWithGoogle } = await open('/', { token: createToken({ name: 'Alice' }) })
    await menuOf(app).toggle().trigger('click')
    await signOut(app, 'Alice')
    await vi.waitFor(() => expect(menuOf(app).signIn()).toBeDefined())
    expect(isFull(app)).toBe(false)

    await menuOf(app).signIn()!.trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Sign in'), { timeout: 5000 })
    await signInWithGoogle('Bob')
    expect(menuOf(app).user('Bob')).toBeDefined()
    expect(isFull(app)).toBe(false)
  })

  it('NAV_ANY_MNU_BR_007: keeps the names for a screen reader when it is narrow', async () => {
    localStorage.setItem(SIDEBAR_KEY, 'true')
    const signedIn = await open('/', { token: createToken({ name: 'Alice' }) })
    expect(menuOf(signedIn.app).items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles', 'My orders'])
    expect(menuOf(signedIn.app).user('Alice')).toBeDefined()

    sessionStorage.clear()
    const visitor = await open('/')
    expect(menuOf(visitor.app).items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles'])
    expect(menuOf(visitor.app).signIn()).toBeDefined()
  })
})

describe('the bag', () => {
  it('NAV_ANY_MNU_HP_007: shows its units, a dot when narrow, and neither when it is empty', async () => {
    const { app, title } = await open('/products', {
      token: createToken(),
      api: {
        '/products': () => Response.json({ currentPage: 1, totalItems: 2, totalPages: 1, items: drinks }),
        '/customers/me': () => Response.json({ customerId: 1, email: 'zoe@example.com', fullName: 'Zoë' }),
      },
    })
    const { item, toggle } = menuOf(app)
    const bag = () => item('My bag').text()
    await vi.waitFor(() => expect(app.find('button[aria-label="Add Mocha"]').exists()).toBe(true))
    expect(bag()).toBe('My bag')

    await app.get('button[aria-label="Add Cappuccino"]').trigger('click')
    await app.get('button[aria-label="Add Cappuccino"]').trigger('click')
    await app.get('button[aria-label="Add Mocha"]').trigger('click')
    expect(bag()).toMatch(/^My bag\s*3$/)

    await toggle().trigger('click')
    expect(bag()).toMatch(/^My bag\s*not empty$/)

    await item('My bag').trigger('click')
    await vi.waitFor(() => expect(title()).toBe('My bag'), { timeout: 5000 })
    await app.get('button[aria-label="Remove Cappuccino"]').trigger('click')
    expect(bag()).toMatch(/^My bag\s*not empty$/)
    await app.get('button[aria-label="Remove Mocha"]').trigger('click')
    expect(bag()).toBe('My bag')
    await toggle().trigger('click')
    expect(bag()).toBe('My bag')
  })
})

describe('signing out', () => {
  it('NAV_ANY_MNU_PM_004: leads to Home, as a visitor', async () => {
    const { app, title, router } = await open('/orders', { token: createToken({ name: 'Alice' }) })
    expect(title()).toBe('My orders')
    await signOut(app, 'Alice')
    await vi.waitFor(() => expect(title()).toBe(homeTitle), { timeout: 5000 })
    expect(router.currentRoute.value.fullPath).toBe('/')
    const { sidebar, items, signIn } = menuOf(app)
    expect(sidebar().text()).toContain('Welcome!')
    expect(signIn()).toBeDefined()
    expect(sidebar().text()).not.toContain('Alice')
    expect(items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles'])
  })
})

// Here the token itself says that it is out of date. The API refusing one that looks valid is in e2e/menu.spec.ts.
describe('a sign-in that has expired', () => {
  const expectVisitor = (app: Parameters<typeof menuOf>[0]) => {
    const { sidebar, items, signIn } = menuOf(app)
    expect(sidebar().text()).toContain('Welcome!')
    expect(signIn()).toBeDefined()
    expect(document.body.textContent).not.toContain('Alice')
    expect(items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag', 'Articles'])
  }

  it.each([
    ['/', homeTitle],
    ['/tea/ceremony', 'Page not found'],
  ])('NAV_ANY_MNU_PM_005: %s shows a visitor', async (url, pageTitle) => {
    const { app, title } = await open(url, { token: createToken({ name: 'Alice', expiresInSeconds: -1 }) })
    expect(title()).toBe(pageTitle)
    expectVisitor(app)
  })

  it('NAV_ANY_MNU_PM_005: her orders ask for a sign-in', async () => {
    const { app, router, title } = await open('/orders', { token: createToken({ name: 'Alice', expiresInSeconds: -1 }) })
    expect(title()).toBe('Sign in')
    expect(router.currentRoute.value.query).toEqual({ redirect: '/orders' })
    expect(app.text()).not.toContain('Alice')
  })

  it.each([
    ['Home', homeTitle],
    ['My bag', 'Sign in'],
  ])('NAV_ANY_MNU_PM_005: choosing %s after it expired on an open page shows %s', async (item, pageTitle) => {
    const { app, title } = await open('/orders', { token: createToken({ name: 'Alice', expiresInSeconds: 60 }) })
    expect(title()).toBe('My orders')
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await menuOf(app).item(item).trigger('click')
    await vi.waitFor(() => expect(title()).toBe(pageTitle), { timeout: 5000 })
    if (pageTitle === homeTitle) expectVisitor(app)
  })

  it.each([
    ['Home', '/', 'Home', homeTitle, homeTitle],
    ['her orders', '/orders', 'My orders', 'My orders', 'Sign in'],
  ])('NAV_ANY_MNU_PM_005: choosing %s again after it expired there', async (_, url, item, titleBefore, pageTitle) => {
    const { app, router, title } = await open(url, { token: createToken({ name: 'Alice', expiresInSeconds: 60 }) })
    expect(title()).toBe(titleBefore)
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await menuOf(app).item(item).trigger('click')
    await vi.waitFor(() => expect(document.body.textContent).not.toContain('Alice'), { timeout: 5000 })
    await vi.waitFor(() => expect(title()).toBe(pageTitle), { timeout: 5000 })
    if (pageTitle === homeTitle) expectVisitor(app)
    else expect(router.currentRoute.value.query).toEqual({ redirect: url })
  })
})
