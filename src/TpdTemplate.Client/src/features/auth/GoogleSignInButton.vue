<script setup lang="ts">
import { useScriptTag } from '@vueuse/core'
import { ref, useTemplateRef, watch } from 'vue'
import { language, t } from '@/shared/language/language'

/** The part of Google Identity Services used here: https://developers.google.com/identity/gsi/web/reference/js-reference */
interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void
  renderButton(parent: HTMLElement, options: { type: 'standard'; theme: 'outline'; size: 'large'; shape: 'pill'; width: number; locale: string }): void
}

const { clientId } = defineProps<{ clientId: string }>()
/** Carries the ID token. The API validates it on every request. */
const emit = defineEmits<{ signedIn: [idToken: string] }>()

const container = useTemplateRef('container')
const isBlocked = ref(false)

const { load } = useScriptTag('https://accounts.google.com/gsi/client', startGoogle, { immediate: false })
// An ad blocker or a company network may refuse the script.
load().catch(() => (isBlocked.value = true))

const google = () => (window as { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id

function startGoogle(): void {
  google()?.initialize({ client_id: clientId, callback: ({ credential }) => emit('signedIn', credential) })
  renderButton()
}

// Google draws the button and has the last word on its language.
function renderButton(): void {
  container.value?.replaceChildren()
  if (container.value)
    google()?.renderButton(container.value, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      width: 320,
      locale: language.value,
    })
}
watch(language, renderButton)
</script>

<template>
  <p v-if="isBlocked" class="text-sm text-toned">{{ t('signIn.googleBlocked') }}</p>
  <div v-else ref="container" class="flex min-h-11 justify-center" />
</template>
