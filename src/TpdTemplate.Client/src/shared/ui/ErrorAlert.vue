<script setup lang="ts">
import { computed } from 'vue'
import { ApiError } from '@/shared/api/apiError'

const props = defineProps<{
  error: Error
  /** Pass `@retry` to offer a retry button. */
  onRetry?: () => void
}>()

const content = computed(() =>
  props.error instanceof ApiError
    ? { title: props.error.title, description: props.error.message }
    : // Anything else is a bug: its message is for the console, not for the user.
      { title: 'Something went wrong', description: 'An unexpected error occurred. Please try again.' },
)
const actions = computed(() =>
  props.onRetry ? [{ label: 'Try again', color: 'error' as const, variant: 'outline' as const, onClick: props.onRetry }] : [],
)
</script>

<template>
  <UAlert
    role="alert"
    color="error"
    variant="subtle"
    icon="i-lucide-circle-alert"
    :title="content.title"
    :description="content.description"
    :actions="actions"
  />
</template>
