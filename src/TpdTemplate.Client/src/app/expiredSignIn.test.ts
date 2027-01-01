import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, type RouteComponent } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import { handleExpiredSignIn } from './expiredSignIn'
import { createAppRouter } from './router'

// NAV:BR17 while pages come and go: the real router, with page files that load, wait or fail as a test wants. That main.ts uses it,
// and what the user sees, is in e2e/menu.spec.ts.

const loadError = () => Promise.reject(new Error('The file could not be loaded'))

beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('scrollTo', vi.fn())
})

/** Alice is signed in and on a page. `refuse` is the API answering 401. */
async function openAt(path: string) {
  setActivePinia(createPinia())
  const session = useSessionStore()
  session.signIn(createToken())
  const router = createAppRouter(createMemoryHistory())

  const file = (name: string) => {
    const load = vi.fn<() => Promise<RouteComponent>>(() => Promise.resolve({ render: () => null }))
    router.getRoutes().find((route) => route.name === name)!.components = { default: load }
    return load
  }
  const files = { home: file('home'), orders: file('orders'), products: file('products'), signIn: file('sign-in') }

  // A page that does not load ends in the console of the browser. Here it would end the test run.
  const push = router.push
  router.push = (to) => {
    const result = push(to)
    result.catch(() => {})
    return result
  }

  const refuse = handleExpiredSignIn(router)
  await router.push(path)
  expect(router.currentRoute.value.fullPath).toBe(path)
  return {
    files,
    /** Does not wait for the page: its file may still be loading. */
    choose: async (page: string) => {
      void router.push(page)
      await flushPromises()
    },
    refuse: async () => {
      refuse()
      await flushPromises()
    },
    expectSignIn: () => {
      expect(router.currentRoute.value).toMatchObject({ name: 'sign-in', query: { redirect: '/orders' } })
      expect(session.token).toBe('')
      expect(session.hasExpired).toBe(true)
    },
    expectVisitorOn: (page: string) => {
      expect(router.currentRoute.value.fullPath).toBe(page)
      expect(session.token).toBe('')
      expect(session.hasExpired).toBe(true)
    },
  }
}

/** Keeps a page loading until it is told to go on. */
function hold(file: ReturnType<typeof vi.fn<() => Promise<RouteComponent>>>) {
  let load = () => {}
  let fail = () => {}
  file.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        load = () => resolve({ render: () => null })
        fail = () => reject(new Error('The file could not be loaded'))
      }),
  )
  return {
    load: async () => {
      load()
      await flushPromises()
    },
    fail: async () => {
      fail()
      await flushPromises()
    },
  }
}

describe('NAV_ANY_MNU_PM_005: refused on her orders', () => {
  it('asks for a sign-in after Home did not load', async () => {
    const { files, choose, refuse, expectSignIn } = await openAt('/orders')
    files.home.mockImplementation(loadError)
    await choose('/')
    expect(files.home).toHaveBeenCalledOnce()
    await refuse()
    expectSignIn()
  })

  it('asks for a sign-in after she chose Home, and then her orders again', async () => {
    const { files, choose, refuse, expectSignIn } = await openAt('/orders')
    const home = hold(files.home)
    await choose('/')
    expect(files.home).toHaveBeenCalledOnce()
    await choose('/orders')
    await refuse()
    expectSignIn()
    await home.load()
    expectSignIn()
  })

  it('asks for a sign-in when Home, which was still loading, does not load', async () => {
    const { files, choose, refuse, expectSignIn, expectVisitorOn } = await openAt('/orders')
    const home = hold(files.home)
    await choose('/')
    await refuse()
    // Home may still come, and a visitor may see it.
    expectVisitorOn('/orders')
    await home.fail()
    expectSignIn()
  })

  it.each(['load', 'fail'] as const)('shows a visitor on Home, when a page she gave up for it does %s in the meantime', async (end) => {
    const { files, choose, refuse, expectVisitorOn } = await openAt('/orders')
    const products = hold(files.products)
    const home = hold(files.home)
    await choose('/products')
    await choose('/')
    await products[end]()
    await refuse()
    await home.load()
    expectVisitorOn('/')
  })

  it('does not ask again and again for a sign-in page that does not load', async () => {
    const { files, choose, refuse, expectSignIn, expectVisitorOn } = await openAt('/orders')
    // It stops failing after a few times: without an end the test would not come back either.
    files.signIn.mockImplementation(() => (files.signIn.mock.calls.length > 5 ? new Promise(() => {}) : loadError()))
    await refuse()
    expectVisitorOn('/orders')
    expect(files.signIn).toHaveBeenCalledOnce()

    // With the connection back, choosing the page asks for a sign-in after all.
    files.signIn.mockImplementation(() => Promise.resolve({ render: () => null }))
    await choose('/orders')
    expectSignIn()
  })
})

describe('NAV_ANY_MNU_PM_005: the time of the sign-in is over', () => {
  it.each([
    ['products', '/products'],
    ['orders', '/orders'],
  ] as const)('while the page %s is loading', async (name, path) => {
    const { files, choose, expectSignIn, expectVisitorOn } = await openAt('/')
    const page = hold(files[name])
    await choose(path)
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await page.load()
    if (name === 'orders') expectSignIn()
    else expectVisitorOn(path)
  })
})

describe('NAV_ANY_MNU_PM_005: refused on Home', () => {
  it('shows a visitor after her orders did not load', async () => {
    const { files, choose, refuse, expectVisitorOn } = await openAt('/')
    files.orders.mockImplementation(loadError)
    await choose('/orders')
    expect(files.orders).toHaveBeenCalledOnce()
    await refuse()
    expectVisitorOn('/')
  })

  it('shows a visitor after she chose her orders, and then Home again', async () => {
    const { files, choose, refuse, expectVisitorOn } = await openAt('/')
    const orders = hold(files.orders)
    await choose('/orders')
    expect(files.orders).toHaveBeenCalledOnce()
    await choose('/')
    await refuse()
    expectVisitorOn('/')
    await orders.load()
    expectVisitorOn('/')
  })
})
