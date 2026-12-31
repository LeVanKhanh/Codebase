<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/shared/language/language'
import { productPicture } from '@/shared/shop/productPictures'
import PictureOrDrawing from '@/shared/ui/PictureOrDrawing.vue'
import type { Product } from './api'

/** The size comes from where it is used. */
const props = defineProps<{ product: Product }>()

const isOutOfStock = computed(() => !props.product.canBeOrdered && props.product.currency !== null)
</script>

<template>
  <!-- Decoration: the name is below it. -->
  <PictureOrDrawing :url="productPicture(product.picture)" :pale="!product.canBeOrdered">
    <UBadge v-if="isOutOfStock" color="neutral" class="absolute top-2 left-2 rounded-full px-2.5">{{ t('products.outOfStock') }}</UBadge>
  </PictureOrDrawing>
</template>
