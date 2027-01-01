<script setup lang="ts">
import { defineAsyncComponent, onUnmounted, ref } from 'vue'
import { isNavigationFailure, NavigationFailureType, useRoute, useRouter, type RouteLocationNormalized } from 'vue-router'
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
  await goOn()
}

/** The page they wanted, once the settings are there. */
let nextPage: string | undefined
/** Any page that is loading. Whoever opens one while they wait stays there, if it does load. */
let loadingPage: RouteLocationNormalized | undefined

async function goOn(): Promise<void> {
  if (nextPage === undefined || loadingPage) return
  const page = nextPage
  nextPage = undefined
  try {
    // The API may have refused the sign-in in the meantime: then they can sign in again.
    if (session.token) await router.push(page)
  } finally {
    isCompleting.value = false
  }
}

const signInPath = route.path
onUnmounted(
  router.beforeEach((to) => {
    loadingPage = to
  }),
)
onUnmounted(
  router.onError((_error, to) => {
    if (to !== loadingPage) return
    loadingPage = undefined
    void goOn()
  }),
)
// Still, or again, on the sign-in page. Cancelled means that a newer navigation has taken over.
onUnmounted(
  router.afterEach((_to, _from, failure) => {
    if (router.currentRoute.value.path !== signInPath || isNavigationFailure(failure, NavigationFailureType.cancelled)) return
    loadingPage = undefined
    void goOn()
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

          <!-- Pale only when it takes a while. Undefined, because a browser that does not know it would keep inert="false", which looks the same. -->
          <div :inert="isCompleting || undefined" class="space-y-6 transition-opacity delay-200 inert:opacity-60">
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
