import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ProductTable from './ProductTable.vue'

const meta = { component: ProductTable } satisfies Meta<typeof ProductTable>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    products: [
      { productId: 1, sku: 'BOOK-DDD', name: 'Domain-Driven Design', stockQuantity: 25, price: 49.9, currency: 'EUR' },
      { productId: 2, sku: 'HW-KEYB', name: 'Mechanical keyboard', stockQuantity: 0, price: 120, currency: 'EUR' },
      { productId: 3, sku: 'HW-NEXT', name: 'Not on sale yet', stockQuantity: 5, price: 0, currency: null },
    ],
  },
}

export const Administrator: Story = { args: { ...Default.args, canAdjust: true } }
export const Loading: Story = { args: { products: [], loading: true } }
export const Empty: Story = { args: { products: [] } }
