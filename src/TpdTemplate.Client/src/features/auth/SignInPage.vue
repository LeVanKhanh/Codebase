<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { useMutation } from '@tanstack/vue-query'
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { z } from 'zod'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { issueDevelopmentToken } from './api'
import GoogleSignInButton from './GoogleSignInButton.vue'
import { useSessionStore } from './session'

const schema = z.object({
  email: z.email('Enter a valid e-mail address.'),
  name: z.string().trim().min(1, 'Enter a name.'),
  isAdmin: z.boolean(),
})

// The development form is removed from a production build.
const isDevelopment = import.meta.env.DEV
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const state = reactive({ email: 'user@example.com', name: 'Test User', isAdmin: false })
const { mutate, error, isPending } = useMutation({
  mutationFn: issueDevelopmentToken,
  onSuccess: ({ accessToken }) => completeSignIn(accessToken),
})

function completeSignIn(token: string) {
  session.signIn(token)
  // router.push only navigates inside the app, so a crafted ?redirect= cannot lead to another site.
  return router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/')
}

const onSubmit = (event: FormSubmitEvent<z.output<typeof schema>>) => mutate(event.data)
</script>

<template>
  <UCard class="mx-auto mt-12 max-w-sm">
    <template #header>
      <h1 class="text-lg font-semibold text-highlighted">Sign in</h1>
    </template>

    <GoogleSignInButton v-if="googleClientId" :client-id="googleClientId" @signed-in="completeSignIn" />
    <USeparator v-if="googleClientId && isDevelopment" label="or" class="my-4" />
    <UForm v-if="isDevelopment" :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
      <p class="text-sm text-muted">Development only: the API signs a token for any identity you enter.</p>
      <ErrorAlert v-if="error" :error="error" />
      <UFormField label="E-mail" name="email" required>
        <UInput v-model="state.email" type="email" class="w-full" />
      </UFormField>
      <UFormField label="Name" name="name" required>
        <UInput v-model="state.name" class="w-full" />
      </UFormField>
      <UCheckbox v-model="state.isAdmin" label="Administrator" />
      <UButton type="submit" block :loading="isPending">Sign in</UButton>
    </UForm>
    <p v-else-if="!googleClientId" class="text-muted">No sign-in provider is configured yet.</p>
  </UCard>
</template>
