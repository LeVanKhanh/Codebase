<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { t } from '@/shared/language/language'
import ArticleCard from './ArticleCard.vue'
import { articlesOf, hasArticles, parseTopic } from './articles'
import TopicButtons from './TopicButtons.vue'

const route = useRoute()
const router = useRouter()

// The URL owns the topic, so the articles of one topic can be shared, reloaded and reached with the Back button.
const topic = computed({
  get: () => parseTopic(route.query.topic),
  set: (id) => void router.push({ query: { topic: id } }),
})
</script>

<template>
  <section class="mx-auto max-w-290 space-y-5">
    <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">{{ t('page.articles') }}</h1>
    <template v-if="hasArticles()">
      <TopicButtons v-model="topic" />
      <ArticleCard v-for="article in articlesOf(topic)" :key="article.address" :article="article" heading="h2" />
    </template>
    <p v-else class="py-12 text-center text-muted">{{ t('articles.none') }}</p>
  </section>
</template>
