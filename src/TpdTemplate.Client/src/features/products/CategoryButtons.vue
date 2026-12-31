<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { t } from '@/shared/language/language'
import type { Category } from './api'

const props = defineProps<{ categories: Category[] }>()
/** The chosen category; undefined for all of them. */
const chosen = defineModel<number>()

const row = useTemplateRef('row')
const items = computed(() => [
  { id: undefined, name: t('products.allCategories') },
  ...props.categories.map((category) => ({ id: category.categoryId, name: category.name })),
])

// The row can be wider than the screen. Only the row moves: scrollIntoView could move the page too.
async function showChosen(): Promise<void> {
  await nextTick()
  const button = row.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (row.value && button) row.value.scrollLeft = button.offsetLeft - (row.value.clientWidth - button.offsetWidth) / 2
}
watch([items, chosen], showChosen, { immediate: true })
</script>

<template>
  <!-- The padding leaves room for the outline of the button that has the focus. -->
  <div
    ref="row"
    role="group"
    :aria-label="t('products.category')"
    class="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-1 sm:px-1"
  >
    <UButton
      v-for="item in items"
      :key="item.id ?? 'all'"
      :variant="item.id === chosen ? 'solid' : 'outline'"
      :color="item.id === chosen ? 'primary' : 'neutral'"
      :icon="item.id === chosen ? 'i-lucide-check' : undefined"
      class="h-11 min-w-11 shrink-0 justify-center rounded-full px-5"
      :class="{ 'bg-(--shop-card)': item.id !== chosen }"
      :aria-pressed="item.id === chosen"
      @click="chosen = item.id"
    >
      {{ item.name }}
    </UButton>
  </div>
</template>
