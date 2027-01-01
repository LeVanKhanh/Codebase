import { VueQueryPlugin } from '@tanstack/vue-query'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useSessionStore } from './session'
import SignInPage from './SignInPage.vue'
import { createToken } from './testing'

enableAutoUnmount(afterEach)
beforeEach(() => sessionStorage.clear())
afterEach(() => {
  vi.unstubAllEnvs()
  document.head.replaceChildren()
})

async function openSignIn({ production = false, googleClientId = '' } = {}) {
  vi.stubEnv('DEV', !production)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', googleClientId)
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json({ accessToken: createToken({ name: 'Test User' }) })),
  )
  vi.stubGlobal('fetch', fetch)
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: { render: () => null } }] })
  await router.push('/sign-in')
  const page = mount(SignInPage, { attachTo: document.body, global: { plugins: [router, pinia, VueQueryPlugin] } })
  // The development form is a file of its own, loaded when the page opens.
  if (!production) await vi.waitFor(() => expect(page.find('form').exists()).toBe(true), { timeout: 5000 })
  await flushPromises()
  return { page, fetch, session: useSessionStore() }
}

describe('the development form', () => {
  it('SIN_ANY_USR_PM_001: is not there in production', async () => {
    // Loaded beforehand, so that a page that does ask for the form shows it at once.
    await import('./DevelopmentSignInForm.vue')
    const { page } = await openSignIn({ production: true, googleClientId: 'client-1' })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(page.find('form').exists()).toBe(false)
    expect(page.find('input').exists()).toBe(false)
  })

  it('SIN_ANY_USR_PM_002: signs a developer in as anybody', async () => {
    const { page, fetch, session } = await openSignIn()
    await page.get('input[type="email"]').setValue('user@example.com')
    await page.get('input[name="name"]').setValue('Test User')
    await page.get('form').trigger('submit')

    await vi.waitFor(() => expect(session.displayName).toBe('Test User'))
    // The first one: signing in asks for the settings of the user after it.
    const [url, init] = fetch.mock.calls[0]!
    expect(url).toBe('/dev/token')
    expect(JSON.parse(String(init.body))).toEqual({ email: 'user@example.com', name: 'Test User', isAdmin: false })
  })

  it.each([
    ['email', 'a user', 'Enter a valid e-mail address.'],
    ['name', '', 'Enter a name.'],
  ])('SIN_ANY_USR_FV_001: refuses %s "%s" on its field', async (field, value, message) => {
    const { page, fetch, session } = await openSignIn()
    const input = page.get(`input[name="${field}"]`)
    await input.setValue(value)
    await page.get('form').trigger('submit')

    await vi.waitFor(() => expect(input.attributes('aria-invalid')).toBe('true'))
    expect(document.getElementById(input.attributes('aria-describedby')!.split(' ')[0]!)?.textContent).toBe(message)
    expect(fetch).not.toHaveBeenCalled()
    expect(session.getAccessToken()).toBeUndefined()
  })
})

describe('signing in with Google', () => {
  it('SIN_ANY_USR_IN_001: says so when the button cannot be loaded', async () => {
    const { page } = await openSignIn({ production: true, googleClientId: 'client-1' })
    document.head.querySelector('script')!.dispatchEvent(new Event('error'))
    await vi.waitFor(() =>
      expect(page.text()).toContain('Google sign-in could not be loaded. Check your connection or your ad blocker.'),
    )
  })

  it('SIN_ANY_USR_IN_002: says so when the site is not connected to Google', async () => {
    const { page } = await openSignIn({ production: true })
    expect(page.text()).toContain('No sign-in provider is configured yet.')
    expect(document.head.querySelector('script')).toBeNull()
  })

  it('SIN_ANY_USR_IN_002: does not say so when it is connected', async () => {
    const { page } = await openSignIn({ production: true, googleClientId: 'client-1' })
    expect(page.text()).not.toContain('No sign-in provider')
  })
})
