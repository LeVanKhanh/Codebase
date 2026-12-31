<script setup lang="ts">
import { computed } from 'vue'
import { shopText, t } from '@/shared/language/language'
import ChoiceButtons from '@/shared/ui/ChoiceButtons.vue'
import { usedTopics } from './articles'

/** The `id` of the chosen topic; undefined for all of them. */
const chosen = defineModel<string>()

const choices = computed(() => usedTopics().map(({ id, name }) => ({ id, name: shopText(name) })))
</script>

<template>
  <ChoiceButtons v-model="chosen" :label="t('articles.topic')" :all-label="t('articles.allTopics')" :choices="choices" wrap />
</template>
