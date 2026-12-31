import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ApiError } from '@/shared/api/apiError'
import ProductOfToday from './ProductOfToday.vue'

const meta = { component: ProductOfToday, args: { title: 'Coffee of today', linkLabel: 'View menu' } } satisfies Meta<typeof ProductOfToday>
export default meta
type Story = StoryObj<typeof meta>

const coffee = {
  productId: 1,
  sku: 'CF-SALT',
  name: 'Cà phê muối',
  description: 'Cà phê phin, kem muối',
  picture: 'ca-phe-muoi.webp',
  canBeOrdered: true,
  stockQuantity: null,
  price: 35_000,
  currency: 'VND',
}

export const Default: Story = { args: { product: coffee } }
export const OutOfStock: Story = { args: { product: { ...coffee, canBeOrdered: false } } }
export const WithoutPriceAndPicture: Story = {
  args: { product: { ...coffee, description: null, picture: null, canBeOrdered: false, price: 0, currency: null } },
}
export const Loading: Story = {}
export const Failed: Story = { args: { error: ApiError.network() } }
