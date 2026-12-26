import type { Meta, StoryObj } from '@storybook/vue3-vite'
import OrderStatusBadge from './OrderStatusBadge.vue'

const meta = { component: OrderStatusBadge } satisfies Meta<typeof OrderStatusBadge>
export default meta
type Story = StoryObj<typeof meta>

export const Pending: Story = { args: { status: 'Pending' } }
export const Confirmed: Story = { args: { status: 'Confirmed' } }
export const Cancelled: Story = { args: { status: 'Cancelled' } }
