<script setup lang="ts">
import { shopText, t } from '@/shared/language/language'
import type { Article } from '@/shared/shop/article'
import ArticleLink from './ArticleLink.vue'
import ArticlePicture from './ArticlePicture.vue'
import { topicName } from './articles'

defineProps<{
  article: Article
  /** The heading of the card is one level below that of the cards together. */
  heading: 'h2' | 'h3'
}>()
</script>

<template>
  <!-- The number is that of ART:BR5. -->
  <article class="grid overflow-hidden rounded-2xl border border-default bg-(--shop-card) shadow-sm min-[570px]:grid-cols-[34%_minmax(0,1fr)]">
    <ArticlePicture :article="article" class="min-h-47.5 min-[570px]:min-h-50" />
    <div class="flex min-w-0 flex-col items-start px-5 pt-4 pb-2 min-[570px]:px-6 min-[570px]:pt-5 min-[570px]:pb-3">
      <div class="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted">
        <p class="text-xs font-semibold tracking-widest wrap-anywhere text-secondary uppercase">{{ shopText(topicName(article.topic)) }}</p>
        <p>{{ t('articles.minutesToRead', { minutes: article.minutesToRead }) }}</p>
      </div>
      <component :is="heading" :lang="article.language" class="mt-2 max-w-full font-heading text-[1.3125rem]/snug font-semibold wrap-break-word text-highlighted">{{ article.title }}</component>
      <p :lang="article.language" class="mt-1.5 mb-1 max-w-full leading-relaxed wrap-break-word text-muted">{{ article.opening }}</p>
      <ArticleLink :to="{ name: 'article', params: { address: article.address } }" class="mt-auto">
        {{ t('articles.readOn') }}
        <span class="sr-only" :lang="article.language">{{ article.title }}</span>
      </ArticleLink>
    </div>
  </article>
</template>
