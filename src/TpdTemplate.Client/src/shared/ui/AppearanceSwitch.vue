<script setup lang="ts">
import { useAppearance, type Brightness } from '@/shared/appearance'
import { uiLocale } from '@/shared/language/language'

// Not the button of Nuxt UI: that one cannot tell a default of the site from a choice.
const appearance = useAppearance()
/** Somebody chose. It is on the screen already, and this browser remembers it. */
const emit = defineEmits<{ choose: [value: Brightness] }>()

function change(): void {
  const value = appearance.value === 'dark' ? 'light' : 'dark'
  appearance.value = value
  emit('choose', value)
}
</script>

<template>
  <UButton
    :icon="appearance === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
    color="neutral"
    variant="ghost"
    class="size-11 justify-center"
    :aria-label="appearance === 'dark' ? uiLocale.messages.colorMode.switchToLight : uiLocale.messages.colorMode.switchToDark"
    @click="change"
  />
</template>
