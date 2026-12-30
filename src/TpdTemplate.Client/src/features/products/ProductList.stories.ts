import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ProductList from './ProductList.vue'

const meta = { component: ProductList } satisfies Meta<typeof ProductList>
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

export const Default: Story = {
  args: {
    products: [
      coffee,
      { ...coffee, productId: 2, name: 'Trà đào', description: null, picture: 'tra-dao.webp', price: 40_000 },
      { ...coffee, productId: 3, name: 'Brownie', description: 'Sô cô la đen, bơ', picture: 'brownie.webp', canBeOrdered: false },
      { ...coffee, productId: 4, name: 'Not on sale yet', description: 'Without a picture', picture: null, canBeOrdered: false, price: 0, currency: null },
    ],
  },
}

export const Administrator: Story = {
  args: { products: Default.args!.products!.map((product) => ({ ...product, stockQuantity: product.canBeOrdered ? 1200 : 0 })), canAdjust: true },
}
export const Loading: Story = { args: { products: [], loading: true } }
export const Empty: Story = { args: { products: [] } }
