<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '@/shared/language/language'
import ArticleCard from './ArticleCard.vue'
import ArticleLink from './ArticleLink.vue'
import { articlesOf } from './articles'
import TopicButtons from './TopicButtons.vue'

/** The number is that of HOME:BR12. */
const MOST = 4

// Not in the address: whoever comes back to the page finds all of them.
const topic = ref<string>()
const newest = computed(() => articlesOf(topic.value).slice(0, MOST))
</script>

<template>
  <section aria-labelledby="new-articles" class="space-y-4 pt-3">
    <h2 id="new-articles" class="font-heading text-[1.75rem]/tight font-medium text-highlighted">{{ t('home.newArticles') }}</h2>
    <TopicButtons v-model="topic" />
    <ArticleCard v-for="article in newest" :key="article.address" :article="article" heading="h3" />
    <ArticleLink :to="{ name: 'articles', query: { topic } }">{{ t('home.seeAllArticles') }}</ArticleLink>
  </section>
</template>
