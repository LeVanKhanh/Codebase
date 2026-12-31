<script setup lang="ts">
import { computed } from 'vue'
import { shopText, t } from '@/shared/language/language'
import type { SuggestedBook } from '@/shared/shop/shop'
import ArticleLink from './ArticleLink.vue'
import { findArticle } from './articles'
import BookCover from './BookCover.vue'

const props = defineProps<{ book: SuggestedBook }>()

// The link is a path, as the dev server only warns when the article does not exist. The build stops.
// The cover is that of the article. An article with a picture has none, so the shop's words for the book are on it.
const cover = computed(() => {
  const image = findArticle(props.book.article)?.image
  return image && 'bookTitle' in image
    ? { title: image.bookTitle, author: image.bookAuthor }
    : { title: shopText(props.book.title), author: shopText(props.book.author) }
})
</script>

<template>
  <section aria-labelledby="suggested-book" class="grid gap-4 rounded-2xl border border-default bg-(--shop-card) p-5 shadow-sm min-[570px]:grid-cols-[32%_minmax(0,1fr)] min-[570px]:items-center min-[570px]:gap-x-6">
    <h2 id="suggested-book" class="text-xs font-semibold tracking-widest text-secondary uppercase min-[570px]:col-span-2">{{ t('home.suggestedBook') }}</h2>
    <!-- A drawing of what the text beside it says. -->
    <div aria-hidden="true" class="grid min-h-50 place-items-center rounded-xl bg-linear-to-br from-primary/15 to-secondary/25 p-5">
      <BookCover :title="cover.title" :author="cover.author" />
    </div>
    <div class="min-w-0">
      <h3 class="font-heading text-[1.625rem]/snug font-semibold wrap-break-word text-highlighted">{{ shopText(book.title) }}</h3>
      <p class="mt-1 mb-1.5 wrap-break-word text-muted">{{ shopText(book.author) }}</p>
      <ArticleLink :to="`/articles/${book.article}`">{{ t('home.aboutBook') }}</ArticleLink>
    </div>
  </section>
</template>
