<script setup lang="ts">
import { useAppearance } from '@/shared/appearance'
import { uiLocale } from '@/shared/language/language'

// Not the button of Nuxt UI: that one cannot tell a default of the site from a choice.
const appearance = useAppearance()
</script>

<template>
  <UButton
    :icon="appearance === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
    color="neutral"
    variant="ghost"
    class="size-11 justify-center"
    :aria-label="appearance === 'dark' ? uiLocale.messages.colorMode.switchToLight : uiLocale.messages.colorMode.switchToDark"
    @click="appearance = appearance === 'dark' ? 'light' : 'dark'"
  />
</template>
