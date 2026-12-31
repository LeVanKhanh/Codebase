<script setup lang="ts" generic="Id extends string | number">
import { computed, nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  /** What there is to choose, for a screen reader. */
  label: string
  /** What the first button says, which chooses all of them. */
  allLabel: string
  choices: { id: Id; name: string }[]
  /** Few enough to be seen all at once: what has no place in the row goes below it. Otherwise the row moves sideways. */
  wrap?: boolean
}>()
/** The chosen one; undefined for all of them. */
const chosen = defineModel<Id>()

const row = useTemplateRef('row')
const items = computed(() => [{ id: undefined, name: props.allLabel }, ...props.choices])

// The row can be wider than the screen. Only the row moves: scrollIntoView could move the page too.
async function showChosen(): Promise<void> {
  await nextTick()
  const button = row.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (row.value && button) row.value.scrollLeft = button.offsetLeft - (row.value.clientWidth - button.offsetWidth) / 2
}
watch([items, chosen], showChosen, { immediate: true })

// With fewer things to show the page can get so short that the browser has to move it. So it stays as long as the screen needs.
let page: HTMLElement | null = null
function choose(id: Id | undefined): void {
  page = row.value!.closest('main')
  if (page) page.style.minHeight = `${Math.ceil(window.innerHeight - page.getBoundingClientRect().top)}px`
  chosen.value = id
}
onBeforeUnmount(() => page?.style.removeProperty('min-height'))
</script>

<template>
  <!-- The padding leaves room for the outline of the button that has the focus. -->
  <div
    ref="row"
    role="group"
    :aria-label="label"
    class="relative flex gap-2 py-1"
    :class="wrap ? 'flex-wrap' : '-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-1 sm:px-1'"
  >
    <UButton
      v-for="item in items"
      :key="item.id ?? 'all'"
      :variant="item.id === chosen ? 'solid' : 'outline'"
      :color="item.id === chosen ? 'primary' : 'neutral'"
      :icon="item.id === chosen ? 'i-lucide-check' : undefined"
      class="min-h-11 min-w-11 justify-center rounded-full px-5"
      :class="[wrap ? 'max-w-full' : 'shrink-0', { 'bg-(--shop-card)': item.id !== chosen }]"
      :aria-pressed="item.id === chosen"
      @click="choose(item.id)"
    >
      {{ item.name }}
    </UButton>
  </div>
</template>
