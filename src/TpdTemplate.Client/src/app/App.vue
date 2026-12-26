<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { computed } from 'vue'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'

const session = useSessionStore()
const cart = useCartStore()

const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Products', icon: 'i-lucide-package', to: '/products' },
  { label: 'My orders', icon: 'i-lucide-receipt-text', to: '/orders' },
  { label: 'Cart', icon: 'i-lucide-shopping-cart', to: '/cart', badge: cart.itemCount || undefined },
])
</script>

<template>
  <UApp>
    <UHeader title="TpdTemplate" to="/" :toggle="Boolean(session.token)">
      <UNavigationMenu v-if="session.token" :items="items" />
      <template #right>
        <UColorModeButton />
        <template v-if="session.token">
          <span class="hidden text-sm text-muted sm:inline">{{ session.displayName }}</span>
          <UButton
            icon="i-lucide-log-out"
            color="neutral"
            variant="ghost"
            aria-label="Sign out"
            @click="session.signOut()"
          />
        </template>
      </template>
      <template #body>
        <UNavigationMenu :items="items" orientation="vertical" />
      </template>
    </UHeader>
    <UMain>
      <UContainer class="py-8">
        <RouterView />
      </UContainer>
    </UMain>
  </UApp>
</template>
