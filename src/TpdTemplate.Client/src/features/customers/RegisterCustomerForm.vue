<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { reactive } from 'vue'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { registerCustomerSchema, type RegisterCustomer } from './api'
import { useRegisterCustomer } from './queries'

const state = reactive({ fullName: '' })
const { mutate, error, isPending } = useRegisterCustomer()

// event.data is the parsed value (trimmed), not the raw state.
const onSubmit = (event: FormSubmitEvent<RegisterCustomer>) => mutate(event.data)
</script>

<template>
  <UForm :schema="registerCustomerSchema" :state="state" class="max-w-sm space-y-3" @submit="onSubmit">
    <p class="text-muted">Tell us your name to place your first order.</p>
    <ErrorAlert v-if="error" :error="error" />
    <UFormField label="Full name" name="fullName" required>
      <UInput v-model="state.fullName" autocomplete="name" class="w-full" />
    </UFormField>
    <UButton type="submit" :loading="isPending">Register</UButton>
  </UForm>
</template>
