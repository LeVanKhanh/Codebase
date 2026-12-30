<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { computed } from 'vue'
import { formatMoney, formatNumber } from '@/shared/format'
import { t } from '@/shared/language/language'
import type { Product } from './api'

defineProps<{
  products: Product[]
  loading?: boolean
  /** Offers the administrator's action on the stock. */
  canAdjust?: boolean
}>()
const emit = defineEmits<{ add: [product: Product]; adjust: [product: Product] }>()

const columns = computed<TableColumn<Product>[]>(() => [
  { accessorKey: 'name', header: t('products.product') },
  { accessorKey: 'price', header: t('products.price') },
  { accessorKey: 'stockQuantity', header: t('products.stock') },
  { id: 'actions', header: '' },
])

const canOrder = (product: Product) => product.stockQuantity > 0 && product.currency !== null
</script>

<template>
  <UTable
    :data="products"
    :columns="columns"
    :loading="loading"
    :empty="t('products.none')"
    :ui="{ th: 'px-2 sm:px-4', td: 'px-2 sm:px-4' }"
  >
    <template #name-cell="{ row }">
      <p class="font-medium whitespace-normal text-highlighted">{{ row.original.name }}</p>
      <p class="text-xs text-muted">{{ row.original.sku }}</p>
    </template>
    <template #price-cell="{ row }">
      {{ row.original.currency ? formatMoney(row.original.price, row.original.currency) : t('products.noPrice') }}
    </template>
    <template #stockQuantity-cell="{ row }">
      <UBadge v-if="row.original.stockQuantity === 0" color="error" variant="subtle">{{ t('products.outOfStock') }}</UBadge>
      <template v-else>{{ formatNumber(row.original.stockQuantity) }}</template>
    </template>
    <template #actions-cell="{ row }">
      <div class="flex flex-col items-end gap-2 sm:flex-row sm:justify-end">
        <UButton
          v-if="canAdjust"
          icon="i-lucide-package-plus"
          size="sm"
          color="neutral"
          variant="soft"
          :aria-label="t('stock.adjustNamed', { name: row.original.name })"
          @click="emit('adjust', row.original)"
        >
          <span class="hidden sm:inline">{{ t('stock.adjust') }}</span>
        </UButton>
        <UButton
          icon="i-lucide-plus"
          size="sm"
          variant="soft"
          :disabled="!canOrder(row.original)"
          :aria-label="t('products.addNamed', { name: row.original.name })"
          @click="emit('add', row.original)"
        >
          <span class="hidden sm:inline">{{ t('products.add') }}</span>
        </UButton>
      </div>
    </template>
  </UTable>
</template>
