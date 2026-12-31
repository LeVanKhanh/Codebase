<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '@/shared/language/language'
import { productPicture } from '@/shared/shop/productPictures'
import type { Product } from './api'

/** The size comes from where it is used. */
const props = defineProps<{ product: Product }>()

const picture = computed(() => productPicture(props.product.picture))
const brokenPicture = ref<string>()
const isOutOfStock = computed(() => !props.product.canBeOrdered && props.product.currency !== null)
</script>

<template>
  <div class="relative bg-linear-to-br from-primary/15 to-secondary/25">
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
</template>
