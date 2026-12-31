import type { QueryClient } from '@tanstack/vue-query'
import { watch } from 'vue'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'

/** Nothing of one user may be shown to the next one. What a visitor put in the bag is still theirs after they sign in. */
export function forgetOnUserChange(queryClient: QueryClient): void {
  const session = useSessionStore()
  const cart = useCartStore()
  watch(
    () => session.token,
    (_, previousToken) => {
      queryClient.clear()
      if (previousToken) cart.clear()
    },
  )
}
