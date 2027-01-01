import type { QueryClient } from '@tanstack/vue-query'
import { watch } from 'vue'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'
import { forgetUser } from '@/features/settings/mySettings'

/** Nothing of one user may be shown to the next one. What a visitor put in the bag is still theirs after they sign in. */
export function forgetOnUserChange(queryClient: QueryClient): void {
  const session = useSessionStore()
  const cart = useCartStore()
  watch(
    () => session.token,
    (token, previousToken) => {
      queryClient.clear()
      if (previousToken) cart.clear()
      forgetUser(session.hasExpired)
    },
    // At once: the settings of the next user are asked for right after they signed in.
    { flush: 'sync' },
  )
}
