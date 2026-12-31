<script setup lang="ts">
defineProps<{
  title: string
  author: string
  large?: boolean
}>()
</script>

<template>
  <!-- A drawing of a book, always green like the address on First visit. A long title makes it higher, so that nothing is cut off. -->
  <div
    class="flex flex-col items-center justify-center gap-2 border-l-5 border-double border-shop-primary-400 bg-shop-secondary-700 p-2.5 text-center font-heading leading-tight text-shop-primary-100 shadow-[5px_7px_9px_rgb(0_0_0/0.28)] outline -outline-offset-6 outline-shop-primary-400/70"
    :class="large ? 'min-h-52 w-37.5 text-[1.375rem]' : 'min-h-36 w-26 text-base'"
  >
    <UIcon name="i-lucide-sprout" class="size-5 shrink-0" />
    <span class="max-w-full wrap-break-word">{{ title }}</span>
    <span class="max-w-full wrap-break-word italic" :class="large ? 'text-sm' : 'text-[0.6875rem]'">{{ author }}</span>
  </div>
</template>
