<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

/** A link that leads on to something to read, or back. */
defineProps<{ to: RouteLocationRaw; back?: boolean }>()
</script>

<template>
  <RouterLink
    :to="to"
    class="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-sm font-semibold text-secondary outline-offset-2 outline-secondary hover:underline hover:underline-offset-4 focus-visible:outline-2"
  >
    <UIcon v-if="back" name="i-lucide-arrow-left" class="size-4.5 shrink-0" />
    <span><slot /></span>
    <UIcon v-if="!back" name="i-lucide-arrow-right" class="size-4.5 shrink-0" />
  </RouterLink>
</template>
