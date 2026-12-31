<script setup lang="ts">
import { useDevicePixelRatio, useDocumentVisibility, useElementVisibility, useMediaQuery, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, useId, useTemplateRef, watch, watchEffect } from 'vue'
import { t } from '@/shared/language/language'
import { createPond, type Pond } from './pond'

defineProps<{
  /** The fish swim in front of it. */
  picture: string
}>()

const id = useId()
const canvas = useTemplateRef('canvas')
let pond: Pond | undefined

const isInView = useElementVisibility(canvas)
const visibility = useDocumentVisibility()
const prefersLessMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

onMounted(() => {
  const context = canvas.value!.getContext('2d')
  // Without it there is still the picture.
  if (!context) return
  pond = createPond(canvas.value!, context)
  watchEffect(() => pond!.setCalm(prefersLessMotion.value))
  watchEffect(() => pond!.setSeen(isInView.value && visibility.value === 'visible'))
  pond.resize()
})
useResizeObserver(canvas, () => pond?.resize())
// The window has moved to a sharper screen, or the page is zoomed.
const { pixelRatio } = useDevicePixelRatio()
watch(pixelRatio, () => pond?.resize())
onBeforeUnmount(() => pond?.stop())

/** The place counts from the top left corner of the pond. A click by assistive technology, with a `detail` of 0, has no place. */
const feedAt = (event: MouseEvent) => (event.detail === 0 ? pond?.feed() : pond?.feed(event.offsetX, event.offsetY))
/** A key that is held down feeds once. */
const feedInTheMiddle = (event: KeyboardEvent) => {
  if (!event.repeat) pond?.feed()
}
</script>

<template>
  <div>
    <!-- In dark mode the water is darker too. -->
    <div
      class="h-[clamp(310px,46svh,390px)] overflow-hidden rounded-2xl bg-[#075954] bg-cover bg-[position:43%_center] min-[540px]:h-[clamp(335px,32vw,465px)] min-[540px]:rounded-3xl dark:bg-[#afbccc] dark:bg-blend-multiply"
      :style="{ backgroundImage: `url('${picture}')` }"
    >
      <!-- `touch-manipulation` lets a finger that starts here scroll the page. -->
      <canvas
        ref="canvas"
        role="button"
        tabindex="0"
        :aria-label="t('firstVisit.feed')"
        :aria-describedby="id"
        class="block size-full cursor-crosshair touch-manipulation rounded-[inherit] -outline-offset-6 outline-white focus-visible:outline-3"
        @click="feedAt"
        @keydown.enter.prevent="feedInTheMiddle"
        @keydown.space.prevent="feedInTheMiddle"
      />
    </div>
    <p :id="id" class="mt-3 flex items-center justify-center gap-2 text-sm text-secondary">
      <UIcon name="i-lucide-circle-dot" class="size-4.5 shrink-0" />
      {{ t('firstVisit.feedHint') }}
      <span class="sr-only">{{ t('firstVisit.feedWithKeys') }}</span>
    </p>
  </div>
</template>
