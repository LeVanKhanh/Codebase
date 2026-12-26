<script setup lang="ts">
// Imported by hand: only this form uses it, so a build would take it out of components.d.ts and the dev server put it back.
import UCheckbox from '@nuxt/ui/components/Checkbox.vue'
import type { FormSubmitEvent } from '@nuxt/ui'
import { useMutation } from '@tanstack/vue-query'
import { reactive } from 'vue'
import { z } from 'zod'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { issueDevelopmentToken } from './api'

/** Signs in anybody without proof. SignInPage loads this file in development only, so it is not in a production build. */
const emit = defineEmits<{ signedIn: [token: string] }>()

const schema = z.object({
  email: z.email('Enter a valid e-mail address.'),
  name: z.string().trim().min(1, 'Enter a name.'),
  isAdmin: z.boolean(),
})

const state = reactive({ email: 'user@example.com', name: 'Test User', isAdmin: false })
const { mutate, error, isPending } = useMutation({
  mutationFn: issueDevelopmentToken,
  onSuccess: ({ accessToken }) => emit('signedIn', accessToken),
})

const onSubmit = (event: FormSubmitEvent<z.output<typeof schema>>) => mutate(event.data)
</script>

<template>
  <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
    <p class="text-sm text-toned">Development only: the API signs a token for any identity you enter.</p>
    <ErrorAlert v-if="error" :error="error" />
    <UFormField label="E-mail" name="email" required>
      <UInput v-model="state.email" type="email" size="lg" class="w-full" :ui="{ base: 'rounded-full px-4' }" />
    </UFormField>
    <UFormField label="Name" name="name" required>
      <UInput v-model="state.name" size="lg" class="w-full" :ui="{ base: 'rounded-full px-4' }" />
    </UFormField>
    <UCheckbox v-model="state.isAdmin" label="Administrator" />
    <UButton type="submit" size="lg" block class="rounded-full" :loading="isPending">Sign in</UButton>
  </UForm>
</template>
