<script setup lang="ts">
import { computed, useId } from 'vue'
import { useRoute } from 'vue-router'
import { hasArticles } from '@/features/articles/articles'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'
import { useCurrentUser } from '@/features/users/queries'
import { formatNumber } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import AppMenuUser from './AppMenuUser.vue'

interface MenuItem {
  label: string
  icon: string
  /** A variable of shared/shop/colors.css. */
  color: string
  /** The routes on which the item stands out. The first one is where it leads. */
  routes: [string, ...string[]]
  count?: number
}

defineProps<{
  /** Icons only. */
  narrow?: boolean
}>()
/** An item was chosen, also when it leads to the current page. */
const emit = defineEmits<{ choose: [] }>()

// The menu can be on the page twice: as the sidebar, which a small screen hides, and in front of it.
const id = useId()
const route = useRoute()
const session = useSessionStore()
const cart = useCartStore()
const { data: currentUser } = useCurrentUser(() => session.token !== '')

const groups = computed<{ label: string; items: MenuItem[] }[]>(() => [
  {
    label: t('menu.shop'),
    items: [
      { label: t('page.home'), icon: 'i-lucide-house', color: 'var(--shop-icon-home)', routes: ['home'] },
      { label: shopText(shop.productsName), icon: 'i-lucide-coffee', color: 'var(--shop-icon-products)', routes: ['products'] },
      { label: shopText(shop.bagName), icon: 'i-lucide-shopping-bag', color: 'var(--shop-icon-bag)', routes: ['cart'], count: cart.itemCount },
      ...(hasArticles()
        ? [{ label: t('page.articles'), icon: 'i-lucide-book-open', color: 'var(--shop-icon-articles)', routes: ['articles', 'article'] } satisfies MenuItem]
        : []),
    ],
  },
  ...(session.token
    ? [
        {
          label: t('menu.account'),
          items: [
            { label: t('page.orders'), icon: 'i-lucide-receipt-text', color: 'var(--shop-icon-orders)', routes: ['orders', 'order'] },
          ] satisfies MenuItem[],
        },
      ]
    : []),
  // Not before the API said so: somebody else would see it come and go.
  ...(session.token && currentUser.value?.isAdmin
    ? [
        {
          label: t('menu.admin'),
          items: [
            { label: t('page.siteSettings'), icon: 'i-lucide-settings', color: 'var(--shop-icon-settings)', routes: ['site-settings'] },
          ] satisfies MenuItem[],
        },
      ]
    : []),
])

const isCurrent = (item: MenuItem) => item.routes.includes(String(route.name))
</script>

<template>
  <!-- Dark in both modes: everything inside uses the values of dark mode. -->
  <div class="dark flex h-full flex-col overflow-hidden bg-(--shop-menu-background) text-default">
    <!-- As high as the top of the page, so that one line runs through both. -->
    <div class="flex h-16 shrink-0 items-center border-b border-white/10 px-3">
      <AppMenuUser v-if="session.token" :narrow="narrow" @choose="emit('choose')" />
      <template v-else>
        <p v-if="!narrow" class="flex-1 pl-3 font-heading text-xl font-bold text-primary">{{ t('menu.welcome') }}</p>
        <UTooltip :text="t('menu.signIn')" :disabled="!narrow" :content="{ side: 'right' }">
          <!-- It can be touched a little beside what is drawn. -->
          <UButton
            :to="{ name: 'sign-in' }"
            :icon="narrow ? 'i-lucide-log-in' : undefined"
            variant="outline"
            class="relative justify-center rounded-full before:absolute before:-inset-1 hover:bg-primary hover:text-inverted"
            :class="narrow ? 'mx-auto size-10' : 'h-9 px-4 font-semibold'"
            @click="emit('choose')"
          >
            <span :class="{ 'sr-only': narrow }">{{ t('menu.signIn') }}</span>
          </UButton>
        </UTooltip>
      </template>
    </div>

    <nav :aria-label="t('menu.main')" class="flex flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto px-3 py-4">
      <div v-for="(group, index) in groups" :key="index" :class="{ 'border-t border-accented pt-4': narrow && index > 0 }">
        <p :id="`${id}-${index}`" :class="narrow ? 'sr-only' : 'px-3 pb-2 text-xs tracking-widest text-toned uppercase'">
          {{ group.label }}
        </p>
        <ul :aria-labelledby="`${id}-${index}`" class="space-y-1">
          <li v-for="item in group.items" :key="item.routes[0]">
            <UTooltip :text="item.label" :disabled="!narrow" :content="{ side: 'right' }">
              <RouterLink
                :to="{ name: item.routes[0] }"
                :aria-current="isCurrent(item) ? 'page' : undefined"
                class="relative flex h-12 items-center gap-3.5 rounded-xl px-3 outline-primary focus-visible:outline-2"
                :class="
                  isCurrent(item)
                    ? 'bg-primary/15 font-semibold text-primary shadow-[inset_3px_0_var(--ui-primary)]'
                    : 'text-highlighted hover:bg-primary/10'
                "
                @click="emit('choose')"
              >
                <UIcon :name="item.icon" class="size-5.5 shrink-0" :style="{ color: item.color }" />
                <span :class="narrow ? 'sr-only' : 'truncate'">{{ item.label }}</span>
                <template v-if="item.count">
                  <span v-if="narrow" class="absolute top-2 right-2 size-2.5 rounded-full bg-primary">
                    <span class="sr-only">{{ t('menu.notEmpty') }}</span>
                  </span>
                  <span v-else class="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-inverted">
                    {{ formatNumber(item.count) }}
                  </span>
                </template>
              </RouterLink>
            </UTooltip>
          </li>
        </ul>
      </div>
    </nav>
  </div>
</template>
