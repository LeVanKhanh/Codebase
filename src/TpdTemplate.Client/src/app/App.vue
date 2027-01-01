<script setup lang="ts">
import { useLocalStorage, useMediaQuery } from '@vueuse/core'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { useLastingMessages } from '@/features/settings/lastingMessages'
import { useSaveSwitch } from '@/features/settings/switches'
import type { Brightness } from '@/shared/appearance'
import { language, t, uiLocale } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import AppearanceSwitch from '@/shared/ui/AppearanceSwitch.vue'
import LanguageSwitch from '@/shared/ui/LanguageSwitch.vue'
import AppMenu from './AppMenu.vue'

const route = useRoute()

// For the browser and for screen readers. The title of the tab follows the page and the language.
watchEffect(() => (document.documentElement.lang = language.value))
watchEffect(() => {
  if (route.meta.title) document.title = `${route.meta.title(route)} · ${shop.name}`
})

// Until the first page is known there is no frame either, or the menu would flash before the sign-in page.
const hasFrame = computed(() => route.matched.length > 0 && !route.meta.fullPage)

// Of the browser, not of the user: it says nothing about them, and signing out keeps it.
const isNarrow = useLocalStorage('tpdtemplate.sidebar-narrow', false)

// The menu of a screen that is too narrow for the sidebar. The width is the `lg` of the classes below.
const isMenuOpen = ref(false)
const isWide = useMediaQuery('(min-width: 1024px)')
watch([isWide, hasFrame], () => (isMenuOpen.value = false))

// The switches change this browser by themselves. The account of a signed-in user gets the choice too.
const session = useSessionStore()
const saveSwitch = useSaveSwitch()
function saveLanguage(language: string): void {
  if (session.token) void saveSwitch({ language })
}
function saveAppearance(value: Brightness): void {
  if (session.token) void saveSwitch({ appearance: value === 'dark' ? 'Dark' : 'Light' })
}
// At once, so that a message about the sign-in that has just expired comes after this.
const messages = useLastingMessages()
watch(() => session.token, messages.withdrawAll, { flush: 'sync' })

const prefersLessMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
</script>

<template>
  <UApp :locale="uiLocale" :tooltip="{ delayDuration: 100 }">
    <RouterView v-if="!hasFrame" />
    <div v-else class="flex min-h-dvh">
      <aside
        class="sticky top-0 hidden h-dvh shrink-0 border-r border-default transition-[width] duration-200 motion-reduce:transition-none lg:block"
        :class="isNarrow ? 'w-18' : 'w-62'"
      >
        <AppMenu :narrow="isNarrow" />
      </aside>

      <div class="min-w-0 flex-1">
        <header class="sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-default bg-default px-4 sm:px-6">
          <!-- The menu has one button, always in this place: it changes the width of the sidebar, or opens the menu of a small screen. -->
          <UTooltip :text="t('menu.showNames')" :disabled="!isNarrow">
            <UButton
              icon="i-lucide-menu"
              color="neutral"
              variant="ghost"
              class="-ml-2.5 hidden size-11 justify-center lg:inline-flex"
              :aria-label="t('menu.showNamesInSidebar')"
              :aria-expanded="!isNarrow"
              @click="isNarrow = !isNarrow"
            />
          </UTooltip>
          <USlideover
            v-model:open="isMenuOpen"
            side="left"
            :title="t('menu.title')"
            :transition="!prefersLessMotion"
            :ui="{ overlay: 'bg-(--shop-menu-background)/70', content: 'w-68 max-w-[calc(100%-3.5rem)] divide-y-0' }"
          >
            <UButton
              icon="i-lucide-menu"
              color="neutral"
              variant="ghost"
              class="-ml-2.5 size-11 justify-center lg:hidden"
              :aria-label="t('menu.open')"
            />
            <template #content>
              <AppMenu @choose="isMenuOpen = false" />
              <!-- Beside the menu, so that the name of the user has the whole line. -->
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                class="dark absolute top-2.5 left-full ml-1.5 size-11 justify-center rounded-full text-white hover:bg-white/15"
                :aria-label="t('menu.close')"
                @click="isMenuOpen = false"
              />
            </template>
          </USlideover>
          <RouterLink to="/" class="min-w-0 truncate font-heading text-xl font-bold text-primary">{{ shop.name }}</RouterLink>
          <div class="ml-auto flex shrink-0">
            <LanguageSwitch @choose="saveLanguage" />
            <AppearanceSwitch @choose="saveAppearance" />
          </div>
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
