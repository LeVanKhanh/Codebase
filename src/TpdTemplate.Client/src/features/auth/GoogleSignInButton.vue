<script setup lang="ts">
import { useScriptTag } from '@vueuse/core'
import { ref, useTemplateRef } from 'vue'

/** The part of Google Identity Services used here: https://developers.google.com/identity/gsi/web/reference/js-reference */
interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void
  renderButton(parent: HTMLElement, options: { type: 'standard'; theme: 'outline'; size: 'large'; shape: 'pill'; width: number }): void
}

const { clientId } = defineProps<{ clientId: string }>()
/** Carries the ID token. The API validates it on every request. */
const emit = defineEmits<{ signedIn: [idToken: string] }>()

const container = useTemplateRef('container')
const isBlocked = ref(false)

const { load } = useScriptTag('https://accounts.google.com/gsi/client', renderButton, { immediate: false })
// An ad blocker or a company network may refuse the script.
load().catch(() => (isBlocked.value = true))

function renderButton(): void {
  const identity = (window as { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id
  if (!identity || !container.value) return
  identity.initialize({ client_id: clientId, callback: ({ credential }) => emit('signedIn', credential) })
  identity.renderButton(container.value, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', width: 320 })
}
</script>

<template>
  <p v-if="isBlocked" class="text-sm text-toned">Google sign-in could not be loaded. Check your connection or your ad blocker.</p>
  <div v-else ref="container" class="flex min-h-11 justify-center" />
</template>
