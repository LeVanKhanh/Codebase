<script setup lang="ts">
import type { Form, FormSubmitEvent } from '@nuxt/ui'
import { reactive, useTemplateRef } from 'vue'
import { t } from '@/shared/language/language'
import { useFormLanguage } from '@/shared/language/useFormLanguage'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { registerCustomerSchema, type RegisterCustomer } from './api'
import { useRegisterCustomer } from './queries'

const state = reactive({ fullName: '' })
useFormLanguage(useTemplateRef<Form<typeof registerCustomerSchema>>('form'))
const { mutate, error, isPending } = useRegisterCustomer()

// event.data is the parsed value (trimmed), not the raw state.
const onSubmit = (event: FormSubmitEvent<RegisterCustomer>) => mutate(event.data)
</script>

<template>
  <UForm ref="form" :schema="registerCustomerSchema" :state="state" class="max-w-sm space-y-3" @submit="onSubmit">
    <p class="text-muted">{{ t('register.intro') }}</p>
    <ErrorAlert v-if="error" :error="error" />
    <UFormField :label="t('register.fullName')" name="fullName" required>
      <UInput v-model="state.fullName" autocomplete="name" class="w-full" />
    </UFormField>
    <UButton type="submit" :loading="isPending">{{ t('register.send') }}</UButton>
  </UForm>
</template>
