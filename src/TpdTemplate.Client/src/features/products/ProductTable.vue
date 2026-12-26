<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { formatMoney } from '@/shared/format'
import type { Product } from './api'

defineProps<{
  products: Product[]
  loading?: boolean
  /** Offers the administrator's action on the stock. */
  canAdjust?: boolean
}>()
const emit = defineEmits<{ add: [product: Product]; adjust: [product: Product] }>()

const columns: TableColumn<Product>[] = [
  { accessorKey: 'name', header: 'Product' },
  { accessorKey: 'price', header: 'Price' },
  { accessorKey: 'stockQuantity', header: 'Stock' },
  { id: 'actions', header: '' },
]

const canOrder = (product: Product) => product.stockQuantity > 0 && product.currency !== null
</script>

<template>
  <UTable
    :data="products"
    :columns="columns"
    :loading="loading"
    empty="No products match your search."
    :ui="{ th: 'px-2 sm:px-4', td: 'px-2 sm:px-4' }"
  >
    <template #name-cell="{ row }">
      <p class="font-medium text-highlighted">{{ row.original.name }}</p>
      <p class="text-xs text-muted">{{ row.original.sku }}</p>
    </template>
    <template #price-cell="{ row }">
      {{ row.original.currency ? formatMoney(row.original.price, row.original.currency) : 'No price yet' }}
    </template>
    <template #stockQuantity-cell="{ row }">
      <UBadge v-if="row.original.stockQuantity === 0" color="error" variant="subtle">Out of stock</UBadge>
      <template v-else>{{ row.original.stockQuantity }}</template>
    </template>
    <template #actions-cell="{ row }">
      <div class="flex flex-col items-end gap-2 sm:flex-row sm:justify-end">
        <UButton
          v-if="canAdjust"
          icon="i-lucide-package-plus"
          size="sm"
          color="neutral"
          variant="soft"
          :aria-label="`Adjust the stock of ${row.original.name}`"
          @click="emit('adjust', row.original)"
        >
          <span class="hidden sm:inline">Adjust</span>
        </UButton>
        <UButton
          icon="i-lucide-plus"
          size="sm"
          variant="soft"
          :disabled="!canOrder(row.original)"
          :aria-label="`Add ${row.original.name} to cart`"
          @click="emit('add', row.original)"
        >
          <span class="hidden sm:inline">Add</span>
        </UButton>
      </div>
    </template>
  </UTable>
</template>
