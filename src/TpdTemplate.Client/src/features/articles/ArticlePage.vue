<script setup lang="ts">
import { computed } from 'vue'
import { formatDate } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { articleTexts } from '@/shared/shop/articleTexts'
import ArticleLink from './ArticleLink.vue'
import ArticlePicture from './ArticlePicture.vue'
import { findArticle, topicName } from './articles'
import ArticleText from './ArticleText'

const props = defineProps<{ address: string }>()

const article = computed(() => findArticle(props.address))
</script>

<template>
  <!-- The router knows only the addresses of articles: any other is "Page not found". -->
  <article v-if="article" class="mx-auto max-w-180">
    <ArticleLink :to="{ name: 'articles' }" back>{{ t('articles.all') }}</ArticleLink>
    <p class="mt-4 text-xs font-semibold tracking-widest wrap-break-word text-secondary uppercase">{{ shopText(topicName(article.topic)) }}</p>
    <h1 :lang="article.language" class="mt-2 text-[clamp(1.75rem,4vw,2.5rem)]/tight font-medium text-balance wrap-break-word text-highlighted">{{ article.title }}</h1>
    <p class="mt-3 text-sm text-muted">
      <time :datetime="article.date">{{ formatDate(article.date) }}</time> · {{ t('articles.minutesToRead', { minutes: article.minutesToRead }) }}
    </p>
    <ArticlePicture :key="article.address" :article="article" large class="my-6 aspect-2/1 rounded-2xl" />
    <p :lang="article.language" class="mb-5 font-heading text-[1.3125rem]/relaxed font-medium wrap-break-word text-highlighted">{{ article.opening }}</p>
    <ArticleText :lang="article.language" :text="articleTexts[article.address] ?? []" />
  </article>
</template>
