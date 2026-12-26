<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'
import { shop } from '@/shared/shop/shop'

const route = useRoute()
const session = useSessionStore()
const cart = useCartStore()

// Until the first page is known there is no frame either, or the header would flash before the sign-in page.
const hasFrame = computed(() => route.matched.length > 0 && !route.meta.fullPage)

const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Products', icon: 'i-lucide-package', to: '/products' },
  { label: 'My orders', icon: 'i-lucide-receipt-text', to: '/orders' },
  { label: 'Cart', icon: 'i-lucide-shopping-cart', to: '/cart', badge: cart.itemCount || undefined },
])
</script>

<template>
  <UApp>
    <RouterView v-if="!hasFrame" />
    <template v-else>
      <UHeader :title="shop.name" to="/" :toggle="Boolean(session.token)">
        <UNavigationMenu v-if="session.token" :items="items" color="secondary" />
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
          <UNavigationMenu :items="items" color="secondary" orientation="vertical" />
        </template>
      </UHeader>
      <UMain>
        <UContainer class="py-8">
          <RouterView />
        </UContainer>
      </UMain>
    </template>
  </UApp>
</template>
