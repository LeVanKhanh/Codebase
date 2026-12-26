import { VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import OrdersPage from './OrdersPage.vue'

async function openOrders(url: string) {
  const fetch = vi.fn<(url: string) => Promise<Response>>(() => Promise.resolve(Response.json({ currentPage: 1, totalItems: 25, totalPages: 3, items: [] })))
  vi.stubGlobal('fetch', fetch)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/orders', component: OrdersPage }],
  })
  await router.push(url)
  const wrapper = mount(OrdersPage, { global: { plugins: [router, VueQueryPlugin] } })
  await flushPromises()
  return { wrapper, router, lastRequest: () => String(fetch.mock.lastCall?.[0]) }
}

it('opens the page that the URL names', async () => {
  const { lastRequest } = await openOrders('/orders?page=2')
  expect(lastRequest()).toContain('page=2')
})

it('writes the chosen page to the URL', async () => {
  const { wrapper, router, lastRequest } = await openOrders('/orders')
  await wrapper.get('button[aria-label="Page 3"]').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.query).toEqual({ page: '3' })
  expect(lastRequest()).toContain('page=3')
})
