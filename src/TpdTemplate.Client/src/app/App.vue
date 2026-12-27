<script setup lang="ts">
import { useLocalStorage, useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { shop } from '@/shared/shop/shop'
import AppMenu from './AppMenu.vue'

const route = useRoute()

// Until the first page is known there is no frame either, or the menu would flash before the sign-in page.
const hasFrame = computed(() => route.matched.length > 0 && !route.meta.fullPage)

// Of the browser, not of the user: it says nothing about them, and signing out keeps it.
const isNarrow = useLocalStorage('tpdtemplate.sidebar-narrow', false)

// The menu of a screen that is too narrow for the sidebar. The width is the `lg` of the classes below.
const isMenuOpen = ref(false)
const isWide = useMediaQuery('(min-width: 1024px)')
watch([isWide, hasFrame], () => (isMenuOpen.value = false))
const prefersLessMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
</script>

<template>
  <UApp :tooltip="{ delayDuration: 100 }">
    <RouterView v-if="!hasFrame" />
    <div v-else class="flex min-h-dvh">
      <aside
        class="sticky top-0 hidden h-dvh shrink-0 border-r border-default transition-[width] duration-200 motion-reduce:transition-none lg:block"
        :class="isNarrow ? 'w-18' : 'w-62'"
      >
        <AppMenu :narrow="isNarrow">
          <template #toggle>
            <UTooltip text="Show names" :disabled="!isNarrow" :content="{ side: 'right' }">
              <UButton
                icon="i-lucide-panel-left"
                color="neutral"
                variant="ghost"
                size="lg"
                class="size-12 shrink-0 justify-center"
                aria-label="Show names in the sidebar"
                :aria-expanded="!isNarrow"
                @click="isNarrow = !isNarrow"
              />
            </UTooltip>
          </template>
        </AppMenu>
      </aside>

      <div class="min-w-0 flex-1">
        <header class="sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-default bg-default px-4 sm:px-6">
          <USlideover
            v-model:open="isMenuOpen"
            side="left"
            title="Navigation"
            :transition="!prefersLessMotion"
            :ui="{ content: 'w-68 max-w-[87%]' }"
          >
            <UButton
              icon="i-lucide-menu"
              color="neutral"
              variant="ghost"
              size="lg"
              class="size-12 justify-center lg:hidden"
              aria-label="Open navigation"
            />
            <template #content>
              <AppMenu @choose="isMenuOpen = false">
                <template #toggle>
                  <UButton
                    icon="i-lucide-x"
                    color="neutral"
                    variant="ghost"
                    size="lg"
                    class="size-12 shrink-0 justify-center"
                    aria-label="Close navigation"
                    @click="isMenuOpen = false"
                  />
                </template>
              </AppMenu>
            </template>
          </USlideover>
          <RouterLink to="/" class="min-w-0 truncate font-serif text-xl font-bold text-primary">{{ shop.name }}</RouterLink>
          <UColorModeButton class="ml-auto" />
        </header>
        <UMain>
          <UContainer class="py-8">
            <RouterView />
          </UContainer>
        </UMain>
      </div>
    </div>
  </UApp>
</template>
