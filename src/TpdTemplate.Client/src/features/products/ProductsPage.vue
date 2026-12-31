<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import { watchDebounced } from '@vueuse/core'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { useCartStore } from '@/features/cart/cart'
import { useCurrentUser } from '@/features/users/queries'
import { formatNumber } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import AdjustStockModal from './AdjustStockModal.vue'
import CategoryButtons from './CategoryButtons.vue'
import { PRODUCTS_PER_PAGE, SEARCH_MAX_LENGTH, type Product, type ProductFilters } from './api'
import { parseFilters } from './filters'
import ProductList from './ProductList.vue'
import { useCategories, useProducts } from './queries'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const cart = useCartStore()
const session = useSessionStore()

const { data: categories, isPending: areCategoriesPending } = useCategories()
// The URL owns the filters, so a filtered list can be shared, reloaded and reached with the Back button.
const filters = computed(() => {
  const asked = parseFilters(route.query)
  const isUnknown = categories.value?.every(({ categoryId }) => categoryId !== asked.categoryId)
  return isUnknown ? { ...asked, categoryId: undefined } : asked
})
const isSignedIn = computed(() => session.token !== '')
const { data, error, isPending, isPlaceholderData, fetchStatus, refetch } = useProducts(filters, isSignedIn)
// Nothing in a category that may not exist does not mean that nothing was found.
const isUnsure = computed(() => areCategoriesPending.value && filters.value.categoryId !== undefined && data.value?.items.length === 0)
const { data: currentUser } = useCurrentUser(isSignedIn)
// Once the sign-in has ended, the last answer about the user may still be there.
const isAdmin = computed(() => isSignedIn.value && currentUser.value?.isAdmin === true)

function applyFilters(change: Partial<ProductFilters>): void {
  // Any other change starts again from the first page.
  const { page, ...rest } = { ...filters.value, page: 1, ...change }
  const query = { ...rest, search: rest.search || undefined, page: page > 1 ? page : undefined }
  // The Back button undoes a choice, not each pause while typing.
  void router.push({ query, replace: 'search' in change })
}

const category = computed({
  get: () => filters.value.categoryId,
  set: (categoryId) => applyFilters({ categoryId }),
})

const search = ref(filters.value.search ?? '')
watchDebounced(
  search,
  (value) => {
    if (value !== (filters.value.search ?? '')) applyFilters({ search: value })
  },
  { debounce: 300 },
)
watch(() => filters.value.search, (value) => (search.value = value ?? ''))

// The page numbers are below the list: without this, the next page would be seen from its end.
const list = useTemplateRef('list')
watch(
  () => filters.value.page,
  () => list.value?.scrollIntoView({ block: 'start' }),
  { flush: 'post' },
)

function addToCart(product: Product): void {
  cart.add(product)
  toast.add({ title: t('products.added', { name: product.name }), color: 'success', icon: 'i-lucide-check' })
}

const adjusting = ref<Product>()
// Paused, without a connection, is not idle either: the stock on screen may be old.
const isStockLoading = computed(() => fetchStatus.value !== 'idle')
const currentStock = computed(() =>
  isStockLoading.value || error.value
    ? undefined
    : (data.value?.items.find((product) => product.productId === adjusting.value?.productId)?.stockQuantity ?? undefined),
)

function onAdjusted(product: Product, stockQuantity: number): void {
  adjusting.value = undefined
  toast.add({ title: t('stock.adjusted', { name: product.name, stock: formatNumber(stockQuantity) }), color: 'success', icon: 'i-lucide-check' })
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">{{ shopText(shop.productsName) }}</h1>
      <UInput
        v-model="search"
        type="search"
        :maxlength="SEARCH_MAX_LENGTH"
        icon="i-lucide-search"
        class="w-full sm:w-80"
        :ui="{ base: 'h-11 rounded-full bg-(--shop-card)' }"
        :placeholder="t('products.searchHint')"
        :aria-label="t('products.search')"
      />
    </div>
    <CategoryButtons v-model="category" :categories="categories ?? []" />

    <!-- Moved into view, it stays clear of the header, which covers the top of the page. -->
    <div ref="list" class="scroll-mt-20 space-y-8">
      <ErrorAlert v-if="error" :error="error" @retry="refetch()" />
      <template v-else>
        <ProductList
          :products="data?.items ?? []"
          :loading="isPending || isPlaceholderData || isUnsure"
          :can-adjust="isAdmin"
          @add="addToCart"
          @adjust="adjusting = $event"
        />
        <UPagination
          v-if="data && data.totalPages > 1"
          :page="filters.page"
          :total="data.totalItems"
          :items-per-page="PRODUCTS_PER_PAGE"
          :sibling-count="1"
          :ui="{ list: 'justify-center', first: 'hidden', last: 'hidden', prev: 'size-11 justify-center', next: 'size-11 justify-center', item: 'size-11 justify-center' }"
          @update:page="applyFilters({ page: $event })"
        />
      </template>
    </div>

    <!-- Outside the list, so that it stays open when reading the stock again fails. -->
    <AdjustStockModal
      v-if="adjusting && isAdmin"
      :product="adjusting"
      :stock="currentStock"
      :loading-stock="isStockLoading"
      @close="adjusting = undefined"
      @adjusted="onAdjusted(adjusting, $event)"
      @reload-stock="refetch()"
    />
  </section>
</template>
