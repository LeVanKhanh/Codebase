<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import { watchDebounced } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '@/features/cart/cart'
import { useCurrentUser } from '@/features/users/queries'
import { formatNumber } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import AdjustStockModal from './AdjustStockModal.vue'
import { PRODUCTS_PER_PAGE, type Product, type ProductFilters } from './api'
import { parseFilters } from './filters'
import ProductTable from './ProductTable.vue'
import { useCategories, useProducts } from './queries'

const ALL_CATEGORIES = 0

const route = useRoute()
const router = useRouter()
const toast = useToast()
const cart = useCartStore()

// The URL owns the filters, so a filtered list can be shared, reloaded and reached with the Back button.
const filters = computed(() => parseFilters(route.query))
const { data, error, isFetching, fetchStatus, refetch } = useProducts(filters)
const { data: categories } = useCategories()
const { data: currentUser } = useCurrentUser()

function applyFilters(change: Partial<ProductFilters>): void {
  // Any other change starts again from the first page.
  const { page, ...rest } = { ...filters.value, page: 1, ...change }
  void router.replace({ query: { ...rest, search: rest.search || undefined, page: page > 1 ? page : undefined } })
}

const search = ref(filters.value.search ?? '')
watchDebounced(
  search,
  (value) => {
    if (value !== (filters.value.search ?? '')) applyFilters({ search: value })
  },
  { debounce: 300 },
)
watch(() => filters.value.search, (value) => (search.value = value ?? ''))

const categoryItems = computed(() => [
  { label: t('products.allCategories'), value: ALL_CATEGORIES },
  ...(categories.value ?? []).map((category) => ({ label: category.name, value: category.categoryId })),
])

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
    : data.value?.items.find((product) => product.productId === adjusting.value?.productId)?.stockQuantity,
)

function onAdjusted(product: Product, stockQuantity: number): void {
  adjusting.value = undefined
  toast.add({ title: t('stock.adjusted', { name: product.name, stock: formatNumber(stockQuantity) }), color: 'success', icon: 'i-lucide-check' })
}
</script>

<template>
  <section class="space-y-4">
    <h1 class="text-2xl font-semibold text-highlighted">{{ shopText(shop.productsName) }}</h1>

    <div class="flex flex-wrap gap-2">
      <UInput v-model="search" icon="i-lucide-search" :placeholder="t('products.searchHint')" :aria-label="t('products.search')" />
      <USelect
        :model-value="filters.categoryId ?? ALL_CATEGORIES"
        :items="categoryItems"
        class="w-48"
        :aria-label="t('products.category')"
        @update:model-value="applyFilters({ categoryId: $event || undefined })"
      />
    </div>

    <ErrorAlert v-if="error" :error="error" @retry="refetch()" />
    <template v-else>
      <ProductTable :products="data?.items ?? []" :loading="isFetching" :can-adjust="currentUser?.isAdmin" @add="addToCart" @adjust="adjusting = $event" />
      <UPagination
        v-if="data && data.totalPages > 1"
        :page="filters.page"
        :total="data.totalItems"
        :items-per-page="PRODUCTS_PER_PAGE"
        active-color="secondary"
        @update:page="applyFilters({ page: $event })"
      />
    </template>

    <!-- Outside the list, so that it stays open when reading the stock again fails. -->
    <AdjustStockModal
      v-if="adjusting"
      :product="adjusting"
      :stock="currentStock"
      :loading-stock="isStockLoading"
      @close="adjusting = undefined"
      @adjusted="onAdjusted(adjusting, $event)"
      @reload-stock="refetch()"
    />
  </section>
</template>
