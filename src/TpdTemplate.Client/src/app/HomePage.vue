<script setup lang="ts">
import { computed } from 'vue'
import { useSessionStore } from '@/features/auth/session'
import ProductOfToday from '@/features/products/ProductOfToday.vue'
import { useProductBySku } from '@/features/products/queries'
import { language, shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'

const session = useSessionStore()
const isSignedIn = computed(() => session.token !== '')
const { data: product, error, refetch } = useProductBySku(shop.productOfToday?.sku, isSignedIn)

/** "View menu": within a sentence the word of the shop starts with a small letter. */
const viewProducts = computed(() => {
  const products = shopText(shop.productsName)
  return t('home.viewProducts', { products: products.charAt(0).toLocaleLowerCase(language.value) + products.slice(1) })
})
</script>

<template>
  <div class="mx-auto max-w-290 space-y-5">
    <!-- Dark in both modes, like the menu: light text on the picture, and on the background while there is no picture. -->
    <section class="dark relative flex min-h-70 overflow-hidden rounded-2xl bg-(--shop-menu-background) sm:min-h-84">
      <!-- Decoration: it says nothing that the text does not say. -->
      <img :src="shop.picture" alt="" class="absolute inset-0 size-full object-cover object-[center_69%]" />
      <div class="relative isolate flex min-w-0 flex-col items-start justify-center px-5 py-8 sm:px-9">
        <!-- Dark enough behind the whole text to read it on any picture. Beside it the picture comes out. One layer, so that no seam shows. -->
        <div
          class="absolute inset-y-0 -right-[100vw] left-0 -z-10 bg-linear-to-r from-(--shop-menu-background)/82 from-[length:calc(100%-100vw)] to-(--shop-menu-background)/10 to-[length:calc(100%-100vw+18rem)]"
        />
        <p class="flex items-center gap-2 text-xs font-semibold tracking-widest wrap-anywhere text-shop-primary-200 uppercase">
          <UIcon name="i-lucide-sprout" class="size-5 shrink-0" />
          {{ shopText(shop.sloganIntro) }}
        </p>
        <h1 class="mt-5 mb-6 text-[clamp(1.4rem,3.1vw,2.6rem)]/tight font-medium tracking-tight wrap-break-word sm:tracking-normal text-highlighted">
          <span class="block text-balance">{{ shopText(shop.slogan[0]) }}</span>
          {{ ' ' }}
          <span class="block text-balance text-shop-primary-200">{{ shopText(shop.slogan[1]) }}</span>
        </h1>
        <UButton to="/products" :label="shopText(shop.productsName)" trailing-icon="i-lucide-arrow-up-right" class="min-h-11 rounded-full px-4 font-semibold" />
      </div>
    </section>

    <!-- The number is that of HOME:BR2. Null: the catalogue has no such product. -->
    <div class="grid gap-5" :class="{ 'min-[680px]:grid-cols-[42%_minmax(0,1fr)]': shop.productOfToday && product !== null }">
      <ProductOfToday
        v-if="shop.productOfToday && product !== null"
        :title="shopText(shop.productOfToday.title)"
        :link-label="viewProducts"
        :product="product"
        :error="error"
        @retry="refetch()"
      />
      <section aria-labelledby="home-message" class="flex flex-col justify-center rounded-2xl border border-default bg-(--shop-card) p-5 shadow-sm sm:p-6 xl:p-8">
        <h2 id="home-message" class="flex items-center gap-2 text-xs font-semibold tracking-widest text-secondary uppercase">
          <UIcon name="i-lucide-quote" class="size-5 shrink-0 text-primary" />
          {{ t('home.message') }}
        </h2>
        <figure class="mt-4 space-y-4">
          <blockquote class="font-heading text-[1.0625rem]/relaxed text-balance wrap-break-word whitespace-pre-line text-highlighted italic md:text-xl/relaxed xl:text-2xl/relaxed">{{ shopText(shop.message.text) }}</blockquote>
          <figcaption class="text-right font-semibold wrap-break-word text-primary">
            <span>{{ shopText(shop.message.author) }}</span>, <cite>{{ shopText(shop.message.work) }}</cite>
          </figcaption>
        </figure>
      </section>
    </div>
  </div>
</template>
