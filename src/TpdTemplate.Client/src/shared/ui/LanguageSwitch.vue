<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { computed } from 'vue'
import { chooseLanguage, language, languageName, offeredLanguages, t } from '@/shared/language/language'

/** Somebody chose a language. It is on the screen already, and this browser remembers it. */
const emit = defineEmits<{ choose: [code: string] }>()

/** Nothing at all when the shop offers one language. */
const offered = offeredLanguages()
const items = computed<DropdownMenuItem[]>(() =>
  offered.map((code) => ({
    type: 'checkbox',
    label: languageName(code),
    checked: code === language.value,
    onSelect: () => {
      chooseLanguage(code)
      emit('choose', code)
    },
  })),
)
</script>

<template>
  <UDropdownMenu v-if="offered.length > 1" :items="items" :content="{ align: 'end' }">
    <UButton icon="i-lucide-languages" color="neutral" variant="ghost" class="size-11 justify-center" :aria-label="t('language.change')" />
  </UDropdownMenu>
</template>
