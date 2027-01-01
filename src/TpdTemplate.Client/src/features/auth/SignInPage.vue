<script setup lang="ts">
import { defineAsyncComponent, onUnmounted, ref } from 'vue'
import { useRoute, useRouter, type RouteLocationNormalized } from 'vue-router'
import { followAccount } from '@/features/settings/mySettings'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import AppearanceSwitch from '@/shared/ui/AppearanceSwitch.vue'
import LanguageSwitch from '@/shared/ui/LanguageSwitch.vue'
import GoogleSignInButton from './GoogleSignInButton.vue'
import { useSessionStore } from './session'
import { wantedPage } from './wantedPage'

// Imported on this condition, so that a production build does not contain the form at all.
const DevelopmentSignInForm = import.meta.env.DEV
  ? defineAsyncComponent(() => import('./DevelopmentSignInForm.vue'))
  : undefined
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

// Set before the first await, so that a second answer finds it.
const isCompleting = ref(false)

async function completeSignIn(token: string): Promise<void> {
  if (isCompleting.value) return
  isCompleting.value = true
  const page = wantedPage(route)
  session.signIn(token)
  // So that the page they wanted appears in their language and brightness. It takes 1 second at most.
  await followAccount()
  nextPage = page
  if (!otherPage) await openNextPage()
}

/** The page they wanted, once nothing has to be awaited any more. */
let nextPage: string | undefined

async function openNextPage(): Promise<void> {
  const page = nextPage!
  nextPage = undefined
  try {
    await router.push(page)
  } finally {
    isCompleting.value = false
  }
}

// Whoever opens another page while they wait stays there. Only when it does not load do they get the one they wanted.
let otherPage: RouteLocationNormalized | undefined
onUnmounted(
  router.beforeEach((to) => {
    otherPage = to.path === route.path ? undefined : to
  }),
)
onUnmounted(
  router.onError((_error, to) => {
    if (to !== otherPage) return
    otherPage = undefined
    if (nextPage) void openNextPage()
  }),
)
</script>

<template>
  <main class="grid min-h-dvh place-items-center bg-[color-mix(in_oklab,var(--shop-background)_85%,var(--ui-primary))] p-2 sm:p-6">
    <div
      class="relative grid w-full max-w-6xl gap-2 rounded-3xl bg-linear-to-br from-(--shop-background) to-(--shop-background-end) p-2 shadow-xl sm:p-3 lg:min-h-[min(40rem,100dvh-3rem)] lg:grid-cols-2"
    >
      <!-- Decoration: it says nothing that the text does not say. -->
      <div class="relative h-40 overflow-hidden rounded-2xl bg-primary/20 sm:h-56 lg:order-last lg:h-auto">
        <img :src="shop.picture" alt="" class="absolute inset-0 size-full object-cover" />
      </div>
      <div class="absolute top-4 right-4 z-10 flex rounded-full bg-default sm:top-6 sm:right-6">
        <LanguageSwitch />
        <AppearanceSwitch class="rounded-full" />
      </div>

      <div class="flex flex-col gap-4 px-2 py-3 sm:gap-6 sm:px-6 sm:py-4">
        <p class="max-w-full self-start rounded-full border border-accented px-4 py-1.5 wrap-anywhere text-highlighted">{{ shop.name }}</p>

        <div class="m-auto w-full max-w-xs space-y-6 pb-4 lg:pb-14">
          <div class="space-y-2 text-center">
            <h1 class="text-3xl font-semibold text-highlighted">{{ t('page.signIn') }}</h1>
            <p class="text-balance text-toned">{{ shopText(shop.welcomeText) }}</p>
          </div>

          <!-- Pale only when it takes a while. -->
          <div :inert="isCompleting" class="space-y-6 transition-opacity delay-200 inert:opacity-60">
            <GoogleSignInButton v-if="googleClientId" :client-id="googleClientId" @signed-in="completeSignIn" />
            <USeparator v-if="googleClientId && DevelopmentSignInForm" label="or" />
            <DevelopmentSignInForm v-if="DevelopmentSignInForm" @signed-in="completeSignIn" />
            <p v-else-if="!googleClientId" class="text-center text-toned">{{ t('signIn.noProvider') }}</p>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>
