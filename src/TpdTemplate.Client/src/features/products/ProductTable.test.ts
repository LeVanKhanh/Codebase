import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import type { Product } from './api'
import ProductTable from './ProductTable.vue'

const product: Product = { productId: 1, sku: 'A', name: 'Lamp', stockQuantity: 3, price: 10, currency: 'EUR' }
const addButton = (props: Partial<Product>) => {
  const wrapper = mount(ProductTable, { props: { products: [{ ...product, ...props }] } })
  return { wrapper, button: wrapper.get('button[aria-label="Add Lamp to cart"]') }
}

it('emits the product to add', async () => {
  const { wrapper, button } = addButton({})
  await button.trigger('click')
  expect(wrapper.emitted('add')).toEqual([[product]])
})

it.each([
  ['out of stock', { stockQuantity: 0 }],
  ['without a price', { currency: null }],
])('does not sell a product %s', (_, props) => {
  expect(addButton(props).button.attributes('disabled')).toBeDefined()
})
