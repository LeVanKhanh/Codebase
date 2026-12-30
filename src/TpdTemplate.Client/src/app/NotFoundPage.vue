<script setup lang="ts">
import { t } from '@/shared/language/language'
</script>

<template>
  <section class="space-y-3">
    <h1 class="text-2xl font-semibold text-highlighted">{{ t('page.notFound') }}</h1>
    <UButton to="/" variant="soft">{{ t('notFound.goHome') }}</UButton>
  </section>
</template>
