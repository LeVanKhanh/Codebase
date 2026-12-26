import ui from '@nuxt/ui/vue-plugin'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'
import App from './App.vue'
import { createAppRouter } from './router'

const sampleShop = { ...shop }

enableAutoUnmount(afterEach)
beforeEach(() => sessionStorage.clear())
afterEach(() => {
  Object.assign(shop, sampleShop)
  vi.unstubAllEnvs()
  document.head.replaceChildren()
})

/** The whole client as in production, over an API without data and a stand-in for Google. */
async function open(url: string, { token }: { token?: string } = {}) {
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-1')
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  vi.stubGlobal('fetch', (request: string) => {
    if (request.includes('/categories')) return Promise.resolve(Response.json([]))
    if (request.includes('/users/me')) return Promise.resolve(Response.json({ isAdmin: false }))
    return Promise.resolve(Response.json({ currentPage: 1, totalItems: 0, totalPages: 0, items: [] }))
  })
  const google = { initialize: vi.fn(), renderButton: vi.fn() }
  vi.stubGlobal('google', { accounts: { id: google } })

  const pinia = createPinia()
  setActivePinia(pinia)
  if (token) useSessionStore().signIn(token)
  // As in a browser: the address is there first, and the router starts from it.
  const history = createMemoryHistory()
  history.replace(url)
  const router = createAppRouter(history)
  const app = mount(App, { attachTo: document.body, global: { plugins: [pinia, VueQueryPlugin, router, ui] } })
  const title = () => app.find('h1').text()
  await vi.waitFor(() => expect(app.find('h1').exists()).toBe(true), { timeout: 5000 })

  /** The visitor uses the button that Google draws, and Google answers with a token. */
  async function signInWithGoogle() {
    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await vi.waitFor(() => expect(google.renderButton).toHaveBeenCalled())
    google.initialize.mock.lastCall![0].callback({ credential: createToken({ name: 'Alice' }) })
    await vi.waitFor(() => expect(title()).not.toBe('Sign in'), { timeout: 5000 })
  }
  return { app, router, title, signInWithGoogle }
}

describe('signing in', () => {
  it('SIN_ANY_USR_HP_001: leads back to the page the visitor wanted', async () => {
    const { title, signInWithGoogle } = await open('/orders')
    expect(title()).toBe('Sign in')
    await signInWithGoogle()
    expect(title()).toBe('My orders')
  })

  it('SIN_ANY_USR_HP_002: leads to the products when no page was wanted', async () => {
    const { title, signInWithGoogle } = await open('/sign-in')
    await signInWithGoogle()
    expect(title()).toBe('Products')
  })

  it('SIN_ANY_USR_BR_001: never leads to another site', async () => {
    const { router, title, signInWithGoogle } = await open('/sign-in?redirect=https://example.org')
    await signInWithGoogle()
    expect(title()).toBe('Products')
    expect(router.currentRoute.value.fullPath).toBe('/products')
  })

  it('SIN_ANY_USR_BR_002: is asked for again when the token has expired', async () => {
    const { title } = await open('/orders', { token: createToken({ expiresInSeconds: -1 }) })
    expect(title()).toBe('Sign in')
  })

  it('SIN_ANY_USR_BR_003: is not asked of somebody who is signed in', async () => {
    const { title } = await open('/sign-in', { token: createToken() })
    expect(title()).toBe('Products')
  })

  it('SIN_ANY_USR_BR_004: takes somebody who is signed in to the page they wanted', async () => {
    const { title } = await open('/sign-in?redirect=/orders', { token: createToken() })
    expect(title()).toBe('My orders')
  })

  // The places of the two halves are in e2e/sign-in.spec.ts: jsdom has no layout.
  it('SIN_ANY_USR_HP_003: has no app menu, but can switch between light and dark', async () => {
    const { app, signInWithGoogle } = await open('/orders')
    expect(app.text()).toContain('Coffee Shop')
    expect(app.text()).toContain('Sign in to see the menu and place your order.')
    expect(app.find('nav').exists()).toBe(false)
    expect(app.find('header').exists()).toBe(false)
    expect(app.findAll('button').map((button) => button.attributes('aria-label'))).toContainEqual(
      expect.stringMatching(/^Switch to (light|dark) mode$/),
    )

    await signInWithGoogle()
    expect(app.get('header').find('nav').text()).toContain('My orders')
  })
})

describe('the identity of the shop', () => {
  it('SHP_ANY_SIT_HP_001: shows its name everywhere', async () => {
    shop.name = 'Garden Coffee'
    const { app, signInWithGoogle } = await open('/orders')
    expect(app.text()).toContain('Garden Coffee')
    expect(document.title).toContain('Garden Coffee')
    expect(app.text() + document.title).not.toContain('Coffee Shop')

    await signInWithGoogle()
    expect(app.get('header').text()).toContain('Garden Coffee')
    expect(document.title).toContain('Garden Coffee')
    expect(app.text() + document.title).not.toContain('Coffee Shop')
  })

  it('SHP_ANY_SIT_HP_002: shows its own welcome text and picture', async () => {
    Object.assign(shop, { welcomeText: 'Good to see you.', picture: '/garden.jpg' })
    const { app } = await open('/sign-in')
    expect(app.text()).toContain('Good to see you.')
    expect(app.text()).not.toContain('Sign in to see the menu')
    expect(app.findAll('img').map((image) => image.attributes('src'))).toEqual(['/garden.jpg'])
  })
})
