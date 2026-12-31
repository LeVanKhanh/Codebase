<script setup lang="ts">
import { t } from '@/shared/language/language'
import type { Product } from './api'
import ProductCard from './ProductCard.vue'

defineProps<{
  products: Product[]
  /** Shows placeholders in place of the cards. */
  loading?: boolean
  /** Offers the administrator's action on the stock. */
  canAdjust?: boolean
}>()
const emit = defineEmits<{ add: [product: Product]; adjust: [product: Product] }>()

const PLACEHOLDERS = 8
</script>

<template>
  <p v-if="!loading && products.length === 0" role="status" class="py-12 text-center text-muted">{{ t('products.none') }}</p>
  <!-- The numbers are those of MENU:BR4. -->
  <ul v-else :aria-busy="loading" class="grid grid-cols-2 gap-3 min-[800px]:grid-cols-3 min-[800px]:gap-5 min-[1650px]:grid-cols-4">
    <template v-if="loading">
      <li v-for="index in PLACEHOLDERS" :key="`placeholder-${index}`" aria-hidden="true">
        <USkeleton class="aspect-3/4 rounded-2xl sm:aspect-square" />
      </li>
    </template>
    <template v-else>
      <li v-for="product in products" :key="product.productId">
        <ProductCard :product="product" :can-adjust="canAdjust" @add="emit('add', product)" @adjust="emit('adjust', product)" />
      </li>
    </template>
  </ul>
</template>
