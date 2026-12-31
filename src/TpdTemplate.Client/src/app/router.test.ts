import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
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
})
