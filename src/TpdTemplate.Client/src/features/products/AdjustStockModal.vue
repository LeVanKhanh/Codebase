<script setup lang="ts">
import type { Form, FormSubmitEvent } from '@nuxt/ui'
import { reactive, ref, shallowRef, useTemplateRef } from 'vue'
import { ApiError } from '@/shared/api/apiError'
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
    title="Adjust stock"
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
          title="The adjustment may have been saved"
          description="The server did not confirm it. Check the stock below before you send it again."
        />

        <p aria-live="polite">
          <template v-if="stock !== undefined">
            In stock: <span class="font-medium text-highlighted">{{ stock }}</span>
          </template>
          <template v-else-if="loadingStock">Loading the stock…</template>
          <template v-else>
            The stock could not be loaded.
            <UButton color="secondary" variant="link" class="p-0" @click="emit('reloadStock')">Load it again</UButton>
          </template>
        </p>

        <UFormField label="Units to add" name="quantity" help="Use a minus sign to take units away, for example -3." required>
          <UInput ref="quantityInput" v-model="state.quantity" type="number" autofocus class="w-full" />
        </UFormField>

        <div class="flex justify-end">
          <!-- After an unconfirmed adjustment, nothing is sent before the stock is known again. -->
          <UButton type="submit" :loading="isSending" :disabled="isUnconfirmed && stock === undefined">Adjust stock</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
