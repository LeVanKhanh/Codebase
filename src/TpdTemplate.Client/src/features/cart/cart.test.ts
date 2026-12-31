import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import type { Product } from '@/features/products/api'
import { useCartStore } from './cart'

const product: Product = {
  productId: 1,
  sku: 'A',
  name: 'Lamp',
  description: null,
  picture: null,
  canBeOrdered: true,
  stockQuantity: null,
  price: 10,
  currency: 'EUR',
}

beforeEach(() => setActivePinia(createPinia()))

it('merges the same product into one line', () => {
  const cart = useCartStore()
  cart.add(product)
  cart.add({ ...product })
  expect(cart.lines).toHaveLength(1)
  expect(cart.itemCount).toBe(2)
})

it('removes a line', () => {
  const cart = useCartStore()
  cart.add(product)
  cart.remove(product.productId)
  expect(cart.itemCount).toBe(0)
})
