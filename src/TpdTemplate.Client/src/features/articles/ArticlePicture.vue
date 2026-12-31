<script setup lang="ts">
import type { Article } from '@/shared/shop/article'
import PictureOrDrawing from '@/shared/ui/PictureOrDrawing.vue'
import BookCover from './BookCover.vue'

/** The size comes from where it is used. */
defineProps<{
  article: Article
  /** On the page of the article: the cover is larger, and somebody who cannot see the picture hears what is on it. */
  large?: boolean
}>()
</script>

<template>
  <PictureOrDrawing
    v-if="'url' in article.image"
    :url="article.image.url"
    :text="large ? article.image.text : undefined"
    :text-language="large ? article.language : undefined"
    class="overflow-hidden"
  />
  <!-- Nothing hidden here: on a phone, or with a long title, the cover needs more height than a picture. -->
  <div v-else class="grid place-items-center bg-linear-to-br from-primary/15 to-secondary/25 p-5">
    <BookCover :title="article.image.bookTitle" :author="article.image.bookAuthor" :large="large" class="-rotate-7" />
  </div>
</template>
