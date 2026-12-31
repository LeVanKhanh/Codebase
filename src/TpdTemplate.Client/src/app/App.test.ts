import { describe, expect, it, vi } from 'vitest'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'
import { homeTitle, languageSwitches, menuOf, open } from './testing'

describe('signing in', () => {
  it('SIN_ANY_USR_HP_001: leads back to the page the visitor wanted', async () => {
    const { title, signInWithGoogle } = await open('/orders')
    expect(title()).toBe('Sign in')
    await signInWithGoogle()
    expect(title()).toBe('My orders')
  })

  it('SIN_ANY_USR_HP_002: leads to Home when no page was wanted', async () => {
    const { title, signInWithGoogle } = await open('/sign-in')
    await signInWithGoogle()
    expect(title()).toBe(homeTitle)
  })

  it('SIN_ANY_USR_BR_001: never leads to another site', async () => {
    const { router, title, signInWithGoogle } = await open('/sign-in?redirect=https://example.org')
    await signInWithGoogle()
    expect(title()).toBe(homeTitle)
    expect(router.currentRoute.value.fullPath).toBe('/')
  })

  it('SIN_ANY_USR_BR_002: is asked for again when the token has expired', async () => {
    const { title } = await open('/orders', { token: createToken({ expiresInSeconds: -1 }) })
    expect(title()).toBe('Sign in')
  })

  it('SIN_ANY_USR_BR_003: is not asked of somebody who is signed in', async () => {
    const { title } = await open('/sign-in', { token: createToken() })
    expect(title()).toBe(homeTitle)
  })

  it('SIN_ANY_USR_BR_004: takes somebody who is signed in to the page they wanted', async () => {
    const { title } = await open('/sign-in?redirect=/orders', { token: createToken() })
    expect(title()).toBe('My orders')
  })

  // The places of the two halves are in e2e/sign-in.spec.ts: jsdom has no layout.
  it('SIN_ANY_USR_HP_003: has no app menu, but can change the language, and switch between light and dark', async () => {
    const { app, signInWithGoogle } = await open('/orders')
    expect(app.text()).toContain('Coffee Shop')
    expect(app.text()).toContain('Sign in to place your order and follow it.')
    expect(app.find('nav').exists()).toBe(false)
    expect(app.find('aside').exists()).toBe(false)
    expect(app.find('header').exists()).toBe(false)
    expect(app.findAll('button').map((button) => button.attributes('aria-label'))).toContainEqual(
      expect.stringMatching(/^Switch to (light|dark) mode$/),
    )
    expect(languageSwitches()).toHaveLength(1)

    await signInWithGoogle()
    expect(menuOf(app).item('My orders').exists()).toBe(true)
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
    expect(app.text()).not.toContain('Sign in to place your order')
    expect(app.findAll('img').map((image) => image.attributes('src'))).toEqual(['/garden.jpg'])
  })

  it('SHP_ANY_SIT_HP_004: uses its own words for the list of products and the bag', async () => {
    Object.assign(shop, { productsName: 'Our books', bagName: 'My basket' })
    const novel = { productId: 1, sku: 'N', name: 'Novel', description: null, picture: null, canBeOrdered: true, stockQuantity: null, price: 10, currency: 'EUR' }
    const { app, title } = await open('/products', {
      token: createToken(),
      api: {
        '/products': () => Response.json({ currentPage: 1, totalItems: 1, totalPages: 1, items: [novel] }),
        '/customers/me': () => Response.json({ customerId: 1, email: 'zoe@example.com', fullName: 'Zoë' }),
      },
    })
    /** Everything a person can see, or hear from a screen reader. */
    const allTexts = () =>
      [document.body, ...document.body.querySelectorAll('[aria-label], [placeholder], [title]')]
        .flatMap((element) => [
          element === document.body ? element.textContent : '',
          ...['aria-label', 'placeholder', 'title'].map((name) => element.getAttribute(name)),
        ])
        .concat(document.title)
        .join(' | ')
    const oldWords = /menu|\bbags?\b|\bcarts?\b/i
    const names = () => menuOf(app).items().map((item) => item.text())

    expect(title()).toBe('Our books')
    expect(document.title).toContain('Our books')
    expect(names()).toEqual(['Home', 'Our books', 'My basket', 'Articles', 'My orders'])
    await vi.waitFor(() => expect(app.find('button[aria-label="Add Novel"]').exists()).toBe(true))
    await app.get('button[aria-label="Add Novel"]').trigger('click')
    await vi.waitFor(() => expect(document.body.textContent).toContain('Novel added'))
    expect(allTexts()).not.toMatch(oldWords)

    await menuOf(app).item('My basket').trigger('click')
    await vi.waitFor(() => expect(title()).toBe('My basket'), { timeout: 5000 })
    expect(document.title).toContain('My basket')
    await vi.waitFor(() => expect(app.text()).toContain('Place order'))
    expect(allTexts()).not.toMatch(oldWords)

    await app.get('button[aria-label="Remove Novel"]').trigger('click')
    expect(app.text()).toContain('Nothing here yet.')
    expect(allTexts()).not.toMatch(oldWords)
  })
})
