<script setup lang="ts">
import { useSessionStore } from '@/features/auth/session'
import { useSaveSwitch } from '@/features/settings/switches'
import type { Brightness } from '@/shared/appearance'
import AppearanceSwitch from '@/shared/ui/AppearanceSwitch.vue'
import LanguageSwitch from '@/shared/ui/LanguageSwitch.vue'

// The switches change this browser by themselves. The account of a signed-in user gets the choice too.
// Not in App.vue: outside UApp its messages would still have the limit of five.
const session = useSessionStore()
const saveSwitch = useSaveSwitch()
function saveLanguage(language: string): void {
  if (session.token) void saveSwitch({ language })
}
function saveAppearance(value: Brightness): void {
  if (session.token) void saveSwitch({ appearance: value === 'dark' ? 'Dark' : 'Light' })
}
</script>

<template>
  <LanguageSwitch @choose="saveLanguage" />
  <AppearanceSwitch @choose="saveAppearance" />
</template>
