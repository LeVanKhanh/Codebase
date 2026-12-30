<script setup lang="ts">
import type { Form, FormSubmitEvent } from '@nuxt/ui'
import { reactive, ref, shallowRef, useTemplateRef } from 'vue'
import { ApiError } from '@/shared/api/apiError'
import { formatNumber } from '@/shared/format'
import { t } from '@/shared/language/language'
import { useFormLanguage } from '@/shared/language/useFormLanguage'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { adjustStockSchema, type AdjustStock, type Product } from './api'
import { useAdjustStock } from './queries'

const props = defineProps<{
  product: Product
  /** The stock as last read; undefined while it is read again, or when that failed. */
  stock?: number
  loadingStock?: boolean
}>()
const emit = defineEmits<{ close: []; adjusted: [stockQuantity: number]; reloadStock: [] }>()

const form = useTemplateRef<Form<typeof adjustStockSchema>>('form')
useFormLanguage(form)
const quantityInput = useTemplateRef('quantityInput')
const state = reactive<Partial<AdjustStock>>({})
const { mutateAsync } = useAdjustStock()

// Set before the first await, so that a second click finds it: isPending of the mutation follows a moment later.
const isSending = ref(false)
const refusal = shallowRef<Error>()
const isUnconfirmed = ref(false)

async function onSubmit(event: FormSubmitEvent<AdjustStock>): Promise<void> {
  if (isSending.value) return
  isSending.value = true
  refusal.value = undefined
  isUnconfirmed.value = false
  try {
    const { stockQuantity } = await mutateAsync({ productId: props.product.productId, ...event.data })
    emit('adjusted', stockQuantity)
  } catch (error) {
    showFailure(error as Error)
  } finally {
    isSending.value = false
  }
}

function showFailure(error: Error): void {
  // The button that had the focus was disabled meanwhile, which would leave the keyboard outside the dialog.
  quantityInput.value?.inputRef?.focus()
  // Only an answer 4xx is a sure "no". After anything else the adjustment may have been saved.
  if (!(error instanceof ApiError) || error.status < 400 || error.status >= 500) {
    isUnconfirmed.value = true
    return
  }
  const messages = error.fieldErrors.Quantity
  if (messages) form.value?.setErrors(messages.map((message) => ({ name: 'quantity', message })))
  else refusal.value = error
}

function close(): void {
  if (!isSending.value) emit('close')
}
</script>

<template>
  <UModal
    open
    :title="t('stock.title')"
    :description="`${product.name} (${product.sku})`"
    :close="{ disabled: isSending }"
    @update:open="close"
  >
    <template #body>
      <UForm ref="form" :schema="adjustStockSchema" :state="state" :loading-auto="false" class="space-y-4" @submit="onSubmit">
        <ErrorAlert v-if="refusal" :error="refusal" />
        <UAlert
          v-if="isUnconfirmed"
          role="alert"
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :title="t('stock.unconfirmed')"
          :description="t('stock.unconfirmedHelp')"
        />

        <p aria-live="polite">
          <template v-if="stock !== undefined">
            {{ t('stock.current') }} <span class="font-medium text-highlighted">{{ formatNumber(stock) }}</span>
          </template>
          <template v-else-if="loadingStock">{{ t('stock.loading') }}</template>
          <template v-else>
            {{ t('stock.notLoaded') }}
            <UButton color="secondary" variant="link" class="p-0" @click="emit('reloadStock')">{{ t('stock.loadAgain') }}</UButton>
          </template>
        </p>

        <UFormField :label="t('stock.units')" name="quantity" :help="t('stock.unitsHelp')" required>
          <UInput ref="quantityInput" v-model="state.quantity" type="number" autofocus class="w-full" />
        </UFormField>

        <div class="flex justify-end">
          <!-- After an unconfirmed adjustment, nothing is sent before the stock is known again. -->
          <UButton type="submit" :loading="isSending" :disabled="isUnconfirmed && stock === undefined">{{ t('stock.title') }}</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
