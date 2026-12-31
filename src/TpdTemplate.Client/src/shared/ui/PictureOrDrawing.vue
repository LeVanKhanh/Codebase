<script setup lang="ts">
import { ref } from 'vue'

/** The size comes from where it is used. */
defineProps<{
  /** Without one, or when it cannot be loaded, a drawing in the colours of the shop has its place. */
  url?: string
  /** What is on the picture. Without it the picture is decoration. */
  text?: string
  /** The language of `text`, when it is not that of the site. */
  textLanguage?: string
  /** For something that cannot be had now. */
  pale?: boolean
}>()

const brokenUrl = ref<string>()
</script>

<template>
  <div class="relative bg-linear-to-br from-primary/15 to-secondary/25">
    <img
      v-if="url && url !== brokenUrl"
      :src="url"
      :alt="text ?? ''"
      :lang="textLanguage"
      loading="lazy"
      class="absolute inset-0 size-full object-cover"
      :class="{ 'opacity-60': pale }"
      @error="brokenUrl = url"
    />
    <span
      v-else
      class="absolute inset-0 grid place-items-center text-primary"
      :role="text ? 'img' : undefined"
      :aria-label="text"
      :lang="textLanguage"
    >
      <UIcon name="i-lucide-coffee" class="size-2/5 max-h-20 max-w-20" />
    </span>
    <slot />
  </div>
</template>
