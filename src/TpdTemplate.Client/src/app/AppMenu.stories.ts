import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useQueryClient } from '@tanstack/vue-query'
import { createMemoryHistory, useRouter } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import { useCartStore } from '@/features/cart/cart'
import AppMenu from './AppMenu.vue'
import { createAppRouter } from './router'

/** What the menu reads from the stores and the API, set before it is drawn. */
interface State {
  name?: string
  isAdmin?: boolean
  units?: number
}

const withState = ({ name, isAdmin = false, units = 0 }: State): Story => ({
  decorators: [
    (_, { args }) => ({
      setup() {
        const router = useRouter()
        createAppRouter(createMemoryHistory()).getRoutes().forEach((route) => router.addRoute(route))
        void router.replace('/')

        const queryClient = useQueryClient()
        queryClient.setQueryDefaults(['users', 'me'], { staleTime: Infinity })
        queryClient.setQueryData(['users', 'me'], { isAdmin })

        const session = useSessionStore()
        if (name) session.signIn(createToken({ name, email: 'alice@example.com', expiresInSeconds: 3600 }))
        else session.signOut()

        const cart = useCartStore()
        cart.clear()
        const product = {
          productId: 1,
          sku: 'CF-SALT',
          name: 'Cà phê muối',
          description: null,
          picture: null,
          canBeOrdered: true,
          stockQuantity: null,
          price: 35_000,
          currency: 'VND',
        }
        for (let unit = 0; unit < units; unit++) cart.add(product)
        return { width: args.narrow ? 'w-18' : 'w-62' }
      },
      template: '<div class="h-120" :class="width"><story /></div>',
    }),
  ],
})

const meta = {
  component: AppMenu,
  // The session belongs to the browser tab, so two stories on one page would show the same person.
  tags: ['!autodocs'],
} satisfies Meta<typeof AppMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Visitor: Story = withState({})
export const VisitorNarrow: Story = { ...Visitor, args: { narrow: true } }
export const Customer: Story = withState({ name: 'Alice Martin', units: 3 })
export const CustomerNarrow: Story = { ...Customer, args: { narrow: true } }
export const Administrator: Story = withState({ name: 'Alice Martin', isAdmin: true })
export const LongName: Story = withState({ name: 'Maximiliane Alexandra von Hohenstein-Wittelsbach' })
