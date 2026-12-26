import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ApiError } from '@/shared/api/apiError'
import ErrorAlert from './ErrorAlert.vue'

const meta = { component: ErrorAlert } satisfies Meta<typeof ErrorAlert>
export default meta
type Story = StoryObj<typeof meta>

export const Refusal: Story = {
  args: { error: new ApiError(422, 'Validation Failure', 'Not enough stock for: HW-KEYB.', 'ORDER_STOCK_INSUFFICIENT') },
}

export const NoConnectionWithRetry: Story = {
  args: { error: ApiError.network(), onRetry: () => {} },
}

export const UnexpectedError: Story = {
  args: { error: new TypeError('x is undefined') },
}
