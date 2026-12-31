<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/shared/language/language'
import ChoiceButtons from '@/shared/ui/ChoiceButtons.vue'
import type { Category } from './api'

const props = defineProps<{ categories: Category[] }>()
/** The chosen category; undefined for all of them. */
const chosen = defineModel<number>()

const choices = computed(() => props.categories.map(({ categoryId, name }) => ({ id: categoryId, name })))
</script>

<template>
  <ChoiceButtons v-model="chosen" :label="t('products.category')" :all-label="t('products.allCategories')" :choices="choices" />
</template>
