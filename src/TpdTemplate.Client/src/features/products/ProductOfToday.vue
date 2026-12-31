<script setup lang="ts">
import { useId } from 'vue'
import { formatMoney } from '@/shared/format'
import { t } from '@/shared/language/language'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import type { Product } from './api'
import ProductPicture from './ProductPicture.vue'

defineProps<{
  title: string
  /** What the button that leads to the list of products says. */
  linkLabel: string
  /** Not there while it is loading, or when that failed. */
  product?: Product
  error?: Error | null
}>()
const emit = defineEmits<{ retry: [] }>()

const id = useId()
</script>

<template>
  <section :aria-labelledby="id" :aria-busy="!product && !error" class="flex flex-col rounded-2xl border border-default bg-(--shop-card) p-5 shadow-sm">
    <h2 :id="id" class="text-xs font-semibold tracking-widest text-secondary uppercase">{{ title }}</h2>
    <ErrorAlert v-if="error" :error="error" class="mt-4" @retry="emit('retry')" />
    <template v-else-if="product">
      <ProductPicture :product="product" class="mt-3.5 aspect-2/1 overflow-hidden rounded-xl" />
      <h3 class="mt-3 font-heading text-xl/snug font-semibold wrap-break-word text-highlighted">{{ product.name }}</h3>
      <p v-if="product.description" class="mt-1 text-sm wrap-break-word text-muted">{{ product.description }}</p>
      <div class="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-3">
        <p v-if="product.currency" class="text-lg font-semibold text-secondary">{{ formatMoney(product.price, product.currency) }}</p>
        <p v-else class="text-sm text-muted">{{ t('products.noPrice') }}</p>
        <UButton to="/products" :label="linkLabel" class="min-h-11 rounded-full px-4 font-semibold" />
      </div>
    </template>
    <USkeleton v-else aria-hidden="true" class="mt-3.5 min-h-64 flex-1 rounded-xl" />
  </section>
</template>
