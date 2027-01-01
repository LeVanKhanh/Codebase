<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/shared/language/language'
import type { TimeZoneEntry } from '@/shared/timeZone'

const props = defineProps<{
  entries: TimeZoneEntry[]
  /** What it is for, such as "Time zone". */
  name: string
  disabled?: boolean
}>()
/** The `value` of an entry. */
const chosen = defineModel<string>({ required: true })

// By itself the button would have the name of the setting only, so a screen reader would not say what is chosen.
const label = computed(() => `${props.name}: ${props.entries.find(({ value }) => value === chosen.value)?.label}`)
const search = computed(() => {
  const name = t('settings.searchTimeZone')
  return { placeholder: name, 'aria-label': name, ui: { base: 'h-11' } }
})
</script>

<template>
  <USelectMenu
    v-model="chosen"
    :items="entries"
    value-key="value"
    :filter-fields="['label', 'formerly']"
    :aria-label="label"
    :search-input="search"
    :disabled="disabled"
    class="min-h-12 w-full max-w-md bg-(--shop-card) outline-offset-2 outline-primary focus-visible:outline-2"
    :ui="{ item: 'min-h-11 items-center', value: 'whitespace-normal text-left' }"
  />
</template>
