<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatMoney, formatNumber } from '@/shared/format'
import { t } from '@/shared/language/language'
import { productPicture } from '@/shared/shop/productPictures'
import type { Product } from './api'

const props = defineProps<{
  product: Product
  /** An administrator: shows the SKU and the stock, and offers to adjust it. */
  canAdjust?: boolean
}>()
const emit = defineEmits<{ add: []; adjust: [] }>()

const picture = computed(() => productPicture(props.product.picture))
const brokenPicture = ref<string>()
const isOutOfStock = computed(() => !props.product.canBeOrdered && props.product.currency !== null)
</script>

<template>
  <article class="flex h-full flex-col overflow-hidden rounded-2xl border border-default bg-(--shop-card) shadow-sm">
    <div class="relative aspect-3/2 bg-linear-to-br from-primary/15 to-secondary/25">
      <!-- Decoration: the name is below it. -->
      <img
        v-if="picture && picture !== brokenPicture"
        :src="picture"
        alt=""
        loading="lazy"
        class="absolute inset-0 size-full object-cover"
        :class="{ 'opacity-60': !product.canBeOrdered }"
        @error="brokenPicture = picture"
      />
      <span v-else class="absolute inset-0 grid place-items-center text-primary">
        <UIcon name="i-lucide-coffee" class="size-2/5 max-h-20 max-w-20" />
      </span>
      <UBadge v-if="isOutOfStock" color="neutral" class="absolute top-2 left-2 rounded-full px-2.5">{{ t('products.outOfStock') }}</UBadge>
    </div>

    <div class="flex flex-1 flex-col p-3 sm:p-4">
      <h2 class="font-heading text-base/snug font-semibold wrap-break-word text-highlighted sm:text-xl/snug">{{ product.name }}</h2>
      <p v-if="product.description" class="mt-1 text-sm wrap-break-word text-muted">{{ product.description }}</p>

      <div class="mt-auto flex items-center justify-between gap-1 pt-3">
        <p v-if="product.currency" class="font-semibold text-secondary sm:text-lg">{{ formatMoney(product.price, product.currency) }}</p>
        <p v-else class="text-sm text-muted">{{ t('products.noPrice') }}</p>
        <UButton
          icon="i-lucide-plus"
          class="size-11 shrink-0 justify-center rounded-full"
          :disabled="!product.canBeOrdered"
          :aria-label="t('products.addNamed', { name: product.name })"
          @click="emit('add')"
        />
      </div>

      <div v-if="canAdjust" class="mt-3 flex items-center justify-between gap-1 border-t border-default pt-2 text-xs text-muted">
        <div class="min-w-0">
          <p class="wrap-anywhere">{{ product.sku }}</p>
          <p v-if="product.stockQuantity !== null">{{ t('stock.current') }} {{ formatNumber(product.stockQuantity) }}</p>
        </div>
        <UButton
          icon="i-lucide-package-plus"
          color="neutral"
          variant="ghost"
          class="-mr-1.5 size-11 shrink-0 justify-center rounded-full"
          :aria-label="t('stock.adjustNamed', { name: product.name })"
          @click="emit('adjust')"
        />
      </div>
    </div>
  </article>
</template>
