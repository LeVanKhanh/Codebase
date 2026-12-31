import { onlineManager, QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ProductsPage from './ProductsPage.vue'

type Answer = () => Response | Promise<Response>

const refusal = (body: object) => () => Response.json({ title: 'Validation Failure', ...body }, { status: 422 })
const never: Answer = () => new Promise(() => {})
const connectionLost = () => Promise.reject(new TypeError('Failed to fetch'))

enableAutoUnmount(afterEach)
beforeEach(() => sessionStorage.setItem('tpdtemplate.token', 'of somebody who is signed in'))
afterEach(() => {
  onlineManager.setOnline(true)
  sessionStorage.clear()
})

/** The page over a fake API that holds one product, with 10 in stock. */
async function openProducts({ me = () => Response.json({ isAdmin: true }), adjust = never }: { me?: Answer; adjust?: Answer } = {}) {
  const api = { stock: 10, adjustments: [] as unknown[] }
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      api.adjustments.push([url, JSON.parse(String(init.body))])
      return Promise.resolve().then(adjust)
    }
    if (url.includes('/users/me')) return Promise.resolve().then(me)
    if (url.includes('/categories')) return Promise.resolve(Response.json([]))
    const product = {
      productId: 7,
      sku: 'LAMP',
      name: 'Lamp',
      description: null,
      picture: null,
      canBeOrdered: true,
      stockQuantity: api.stock,
      price: 10,
      currency: 'EUR',
    }
    return Promise.resolve(Response.json({ currentPage: 1, totalItems: 1, totalPages: 1, items: [product] }))
  })
  // Mutations are repeated by default here, so that a test sees it when the adjustment does not forbid it.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: 2, retryDelay: 0 } } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: ProductsPage }] })
  await router.push('/')
  const page = mount(ProductsPage, {
    attachTo: document.body,
    global: { plugins: [router, createPinia(), [VueQueryPlugin, { queryClient }]] },
  })
  await vi.waitFor(() => expect(page.text()).toContain('Lamp'))
  await flushPromises()
  return { page, api }
}

/** What the card says about the stock. */
const stockIn = (page: Awaited<ReturnType<typeof openProducts>>['page']) => page.get('article').text().match(/In stock: (\d+)/)?.[1]

const adjustAction = '[aria-label="Adjust the stock of Lamp"]'
// The dialog is rendered in the body, outside the page.
const dialog = () => new DOMWrapper(document.body).find('[role="dialog"]')
const submitButton = () => dialog().get<HTMLButtonElement>('button[type="submit"]')

/** Opens the dialog and types a quantity. */
async function enterQuantity(page: Awaited<ReturnType<typeof openProducts>>['page'], quantity: number) {
  await page.get(adjustAction).trigger('click')
  await vi.waitFor(() => expect(dialog().exists()).toBe(true))
  await dialog().get('input').setValue(String(quantity))
}

describe('the action on the stock', () => {
  it('is there for an administrator', async () => {
    const { page } = await openProducts()
    expect(page.find(adjustAction).exists()).toBe(true)
  })

  it.each<[string, Answer]>([
    ['for anyone else', () => Response.json({ isAdmin: false })],
    ['while the answer is not known', never],
    ['when asking fails', () => new Response(null, { status: 500 })],
  ])('is absent %s', async (_, me) => {
    const { page } = await openProducts({ me })
    expect(page.find(adjustAction).exists()).toBe(false)
    expect(page.find('[aria-label="Add Lamp"]').exists()).toBe(true)
  })
})

describe('adjusting the stock', () => {
  it('sends one request for two quick clicks, and is locked until the answer arrives', async () => {
    let answer!: (response: Response) => void
    const { page, api } = await openProducts({ adjust: () => new Promise((resolve) => (answer = resolve)) })
    await enterQuantity(page, 5)

    submitButton().element.click()
    submitButton().element.click()
    await vi.waitFor(() => expect(submitButton().element.disabled).toBe(true))
    await dialog().trigger('keydown', { key: 'Escape' })
    await flushPromises()

    expect(api.adjustments).toEqual([['/api/v1/products/7/stock-adjustments', { quantity: 5 }]])
    expect(dialog().exists()).toBe(true)

    answer(Response.json({ stockQuantity: 15 }))
    await vi.waitFor(() => expect(dialog().exists()).toBe(false))
    expect(api.adjustments).toHaveLength(1)
  })

  it('shows the new stock', async () => {
    const { page, api } = await openProducts({
      adjust: () => {
        api.stock = 15
        return Response.json({ stockQuantity: 15 })
      },
    })
    expect(stockIn(page)).toBe('10')
    await enterQuantity(page, 5)
    await submitButton().trigger('click')

    await vi.waitFor(() => expect(dialog().exists()).toBe(false))
    expect(stockIn(page)).toBe('15')
  })

  it('shows a refused quantity on its field', async () => {
    const message = 'Quantity must be between -10000 and 10000, and not 0.'
    const { page } = await openProducts({ adjust: refusal({ detail: message, errors: { Quantity: [message] } }) })
    await enterQuantity(page, 5)
    await submitButton().trigger('click')

    await vi.waitFor(() => expect(dialog().text()).toContain(message))
    expect(dialog().get('input').attributes('aria-invalid')).toBe('true')
    expect(dialog().find('[role="alert"]').exists()).toBe(false)
  })

  it('shows that there are too few units, and keeps the stock and what was typed', async () => {
    const message = 'Only 10 unit(s) of LAMP are in stock.'
    const errorCode = 'PRODUCT_ADJUSTMENT_EXCEEDS_STOCK'
    const { page } = await openProducts({ adjust: refusal({ detail: message, errorCode, errors: { [errorCode]: [message] } }) })
    await enterQuantity(page, -11)
    await submitButton().trigger('click')

    await vi.waitFor(() => expect(dialog().get('[role="alert"]').text()).toContain(message))
    await vi.waitFor(() => expect(dialog().text()).toContain('In stock: 10'))
    expect(dialog().get('input').element.value).toBe('-11')
    expect(stockIn(page)).toBe('10')
  })

  it('is not sent again when the answer is lost: it says so and shows the current stock', async () => {
    const { page, api } = await openProducts({
      adjust: () => {
        api.stock = 15
        return connectionLost()
      },
    })
    await enterQuantity(page, 5)
    await submitButton().trigger('click')

    await vi.waitFor(() => expect(dialog().get('[role="alert"]').text()).toContain('may have been saved'))
    await vi.waitFor(() => expect(dialog().text()).toContain('In stock: 15'))
    expect(api.adjustments).toHaveLength(1)
  })

  it('does not wait for a connection to be sent later', async () => {
    const { page, api } = await openProducts({ adjust: connectionLost })
    await enterQuantity(page, 5)
    onlineManager.setOnline(false)
    await submitButton().trigger('click')

    // The stock cannot be read, so nothing may be sent on top of an adjustment that may have been saved.
    await vi.waitFor(() => expect(dialog().get('[role="alert"]').text()).toContain('may have been saved'))
    await vi.waitFor(() => expect(submitButton().element.disabled).toBe(true))
    expect(dialog().text()).not.toContain('In stock')

    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(dialog().text()).toContain('In stock: 10'))
    expect(submitButton().element.disabled).toBe(false)
    expect(api.adjustments).toHaveLength(1)
  })
})
