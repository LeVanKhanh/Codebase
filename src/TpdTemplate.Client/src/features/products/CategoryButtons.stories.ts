import type { Meta, StoryObj } from '@storybook/vue3-vite'
import CategoryButtons from './CategoryButtons.vue'

const meta = { component: CategoryButtons } satisfies Meta<typeof CategoryButtons>
export default meta
type Story = StoryObj<typeof meta>

const categories = ['Bánh ngọt', 'Cà phê', 'Matcha', 'Trà trái cây'].map((name, index) => ({ categoryId: index + 1, name, description: null }))

export const All: Story = { args: { categories } }
export const OneChosen: Story = { args: { categories, modelValue: 2 } }

/** Wider than the screen: the row moves sideways, and the chosen category is in view. */
export const ManyCategories: Story = {
  args: {
    categories: Array.from({ length: 20 }, (_, index) => ({ categoryId: index + 1, name: `Category ${index + 1}`, description: null })),
    modelValue: 15,
  },
}
