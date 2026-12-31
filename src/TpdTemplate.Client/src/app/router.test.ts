import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, type RouteLocationNormalizedLoaded } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import { createAppRouter } from './router'

// The guard is under test, not the pages: loading them would make these tests slow.
vi.mock('@/features/auth/SignInPage.vue', () => ({ default: {} }))
vi.mock('@/features/orders/OrderPage.vue', () => ({ default: {} }))

describe('router', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('scrollTo', vi.fn())
    setActivePinia(createPinia())
  })

  it('sends an anonymous visitor to sign-in and remembers the page', async () => {
    const router = createAppRouter(createMemoryHistory())
    await router.push('/orders/7')
    expect(router.currentRoute.value).toMatchObject({ name: 'sign-in', query: { redirect: '/orders/7' } })
  })

  it('lets a signed-in user through', async () => {
    useSessionStore().signIn(createToken())
    const router = createAppRouter(createMemoryHistory())
    await router.push('/orders/7')
    expect(router.currentRoute.value.name).toBe('order')
  })

  it.each([
    ['another page, from its top', '/products', '/first-visit', null, { top: 0 }],
    ['a page to go back to, at the place where it was left', '/first-visit', '/products', { left: 0, top: 500 }, { left: 0, top: 500 }],
    ['another filter, without moving', '/products?categoryId=1', '/products', null, false],
    ['the filter to go back to, at the place where it was left', '/products', '/products?categoryId=1', { left: 0, top: 60 }, { left: 0, top: 60 }],
  ])('NAV:BR18: shows %s', (_, to, from, saved, expected) => {
    const router = createAppRouter(createMemoryHistory())
    const route = (path: string) => router.resolve(path) as RouteLocationNormalizedLoaded
    expect(router.options.scrollBehavior!(route(to), route(from), saved)).toEqual(expected)
  })
})
