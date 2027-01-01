<script setup lang="ts">
import { useNow } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'
import { useShopTimeZone } from '@/features/settings/queries'
import { formatTime } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import { describeTimeZone } from '@/shared/timeZone'
import FishPond from './FishPond.vue'
import { isOpen } from './openingHours'

// Often enough to notice the minute in which the shop opens or closes.
const now = useNow({ interval: 10_000 })
const opens = computed(() => formatTime(shop.openingHours.opens))
const { data: shopTimeZone, isPending } = useShopTimeZone()
/** Undefined until it is there, when it cannot be loaded, and when this browser does not know it: then the page has the opening hours only. */
const timeZone = computed(() => (shopTimeZone.value === undefined ? undefined : describeTimeZone(shopTimeZone.value, now.value)))
const openingState = computed(
  () => timeZone.value && (isOpen(shop.openingHours, timeZone.value.value, now.value) ? t('firstVisit.open') : t('firstVisit.closed', { opens: opens.value })),
)
const callLink = computed(() => `tel:${shop.phone.replace(/[^\d+]/g, '')}`)

const brokenPictures = ref<string[]>([])
const hasPicture = (picture: string) => !brokenPictures.value.includes(picture)

const cornersTitle = useTemplateRef('cornersTitle')
const visitTitle = useTemplateRef('visitTitle')
/** The keyboard goes on from there too. */
function goTo(title: HTMLElement | null): void {
  title?.focus({ preventScroll: true })
  title?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <!-- The numbers 540 and 980 are those of VISIT:BR2. -->
  <div class="mx-auto max-w-290 space-y-10 sm:space-y-13">
    <section aria-labelledby="first-visit-pond">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div class="min-w-0">
          <p class="mb-1.5 text-xs font-semibold tracking-widest text-secondary uppercase">{{ t('firstVisit.intro') }}</p>
          <h1 id="first-visit-pond" class="text-[clamp(2.1rem,4vw,3.25rem)]/tight font-medium tracking-tight text-highlighted">{{ t('firstVisit.pond') }}</h1>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            :label="t('firstVisit.toCorners')"
            trailing-icon="i-lucide-arrow-down"
            color="neutral"
            variant="outline"
            class="min-h-11 rounded-full bg-(--shop-card) px-4 font-semibold"
            @click="goTo(cornersTitle)"
          />
          <UButton
            :label="t('firstVisit.visitUs')"
            trailing-icon="i-lucide-arrow-down"
            color="secondary"
            class="min-h-11 rounded-full px-4 font-semibold hover:bg-secondary/90 active:bg-secondary/90"
            @click="goTo(visitTitle)"
          />
        </div>
      </div>
      <FishPond :picture="shop.pondPicture" />
    </section>

    <section aria-labelledby="first-visit-corners">
      <h2 id="first-visit-corners" ref="cornersTitle" tabindex="-1" class="scroll-mt-20 font-heading text-[clamp(1.7rem,2.7vw,2.1rem)]/tight font-medium text-balance text-highlighted">
        {{ t('firstVisit.corners') }}
      </h2>
      <!-- Safari takes a list without bullets for no list, unless it has the role. -->
      <ul role="list" class="mt-4.5 grid gap-4.5 min-[980px]:grid-cols-3">
        <li
          v-for="corner in shop.corners"
          :key="corner.picture"
          class="overflow-hidden rounded-2xl border border-default bg-(--shop-card)"
          :class="{ 'min-[540px]:grid min-[540px]:grid-cols-[36%_minmax(0,1fr)] min-[540px]:items-center min-[980px]:block': hasPicture(corner.picture) }"
        >
          <img
            v-if="hasPicture(corner.picture)"
            :src="corner.picture"
            :alt="shopText(corner.pictureText)"
            loading="lazy"
            class="aspect-3/2 w-full object-cover min-[540px]:h-full min-[980px]:h-auto"
            @error="brokenPictures.push(corner.picture)"
          />
          <div class="p-4.5">
            <h3 class="font-heading text-[clamp(1.2rem,1.65vw,1.45rem)]/snug font-semibold wrap-break-word text-highlighted">{{ shopText(corner.name) }}</h3>
            <p class="mt-1.5 leading-relaxed wrap-break-word text-muted">{{ shopText(corner.text) }}</p>
          </div>
        </li>
      </ul>
    </section>

    <div class="grid items-start gap-x-16 gap-y-10 border-t border-default pt-8 min-[980px]:grid-cols-2">
      <section aria-labelledby="first-visit-steps">
        <h2 id="first-visit-steps" class="font-heading text-[clamp(1.7rem,2.7vw,2.1rem)]/tight font-medium text-balance text-highlighted">{{ t('firstVisit.steps') }}</h2>
        <ol role="list" class="mt-5.5 space-y-5.5">
          <li v-for="(step, index) in shop.steps" :key="index" class="flex gap-3">
            <span class="grid size-8.5 shrink-0 place-items-center rounded-full bg-secondary/15 font-heading text-xl font-semibold text-highlighted">{{ index + 1 }}</span>
            <div class="min-w-0">
              <h3 class="text-[1.0625rem]/snug font-semibold wrap-break-word text-highlighted">{{ shopText(step.title) }}</h3>
              <p class="mt-0.5 leading-relaxed wrap-break-word text-muted">{{ shopText(step.text) }}</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- Dark green in both modes, so its content has the colours of dark mode. -->
      <section aria-labelledby="first-visit-address" class="rounded-3xl bg-shop-secondary-700 dark:bg-shop-secondary-800">
        <div class="dark p-6 text-highlighted sm:p-9">
          <h2 id="first-visit-address" ref="visitTitle" tabindex="-1" class="scroll-mt-26 font-heading text-[clamp(1.7rem,2.7vw,2.1rem)]/tight font-medium">{{ t('firstVisit.visitUs') }}</h2>
          <dl class="mt-5 mb-6 space-y-4 text-[1.0625rem] *:border-b *:border-white/20 *:pb-3">
            <div>
              <dt class="text-sm text-shop-secondary-200">{{ t('firstVisit.address') }}</dt>
              <dd class="wrap-break-word">{{ shopText(shop.address) }}</dd>
            </div>
            <div>
              <dt class="text-sm text-shop-secondary-200">{{ t('firstVisit.hours') }}</dt>
              <!-- Room for the two lines on their way: the page must be as high as it was when somebody goes back to a place in it (NAV:BR11). -->
              <dd :class="{ 'mb-[calc(1.5rem+1lh)]': isPending }">{{ t('firstVisit.everyDay', { opens, closes: formatTime(shop.openingHours.closes) }) }}</dd>
              <template v-if="timeZone">
                <dd class="text-sm text-shop-secondary-200">{{ timeZone.label }}</dd>
                <dd class="mt-1 font-semibold">{{ openingState }}</dd>
              </template>
            </div>
            <div>
              <dt class="text-sm text-shop-secondary-200">{{ t('firstVisit.phone') }}</dt>
              <dd>
                <a :href="callLink" class="inline-flex min-h-11 min-w-11 items-center rounded-sm underline decoration-white/40 underline-offset-4 outline-offset-2 outline-white hover:decoration-white focus-visible:outline-2">{{ shop.phone }}</a>
              </dd>
            </div>
          </dl>
          <UButton :to="shop.map" target="_blank" :label="t('firstVisit.map')" icon="i-lucide-map-pin" color="neutral" class="min-h-11 rounded-full px-5 font-semibold" />
        </div>
      </section>
    </div>
  </div>
</template>
