<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import RegisterCustomerForm from '@/features/customers/RegisterCustomerForm.vue'
import { useMyCustomer } from '@/features/customers/queries'
import { usePlaceOrder } from '@/features/orders/queries'
import { formatMoney } from '@/shared/format'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { useCartStore } from './cart'

// Same limits as OrderPlace.Validator. The API stays the judge: these only save a round trip.
const MAX_QUANTITY = 10_000

const router = useRouter()
const cart = useCartStore()
const currency = ref(shop.currencies[0])

const { data: customer, error: customerError, isPending, refetch } = useMyCustomer()
const { mutate, error: orderError, isPending: isPlacing } = usePlaceOrder()

const canPlace = computed(() => cart.lines.every((line) => line.quantity >= 1))

function placeOrder(): void {
  const lines = cart.lines.map((line) => ({ productId: line.product.productId, quantity: line.quantity }))
  mutate(
    { currency: currency.value, lines },
    {
      onSuccess: ({ orderId }) => {
        cart.clear()
        void router.push({ name: 'order', params: { id: orderId } })
      },
    },
  )
}
</script>

<template>
  <section class="space-y-6">
    <h1 class="text-2xl font-semibold text-highlighted">{{ shopText(shop.bagName) }}</h1>

    <div v-if="cart.lines.length === 0" class="space-y-3 text-muted">
      <p>{{ t('bag.empty') }}</p>
      <UButton to="/products" variant="soft">{{ t('bag.browse') }}</UButton>
    </div>

    <template v-else>
      <ul class="divide-y divide-default">
        <li v-for="line in cart.lines" :key="line.product.productId" class="flex flex-wrap items-center gap-4 py-3">
          <div class="min-w-40 flex-1">
            <p class="font-medium text-highlighted">{{ line.product.name }}</p>
            <p v-if="line.product.currency" class="text-sm text-muted">
              {{ t('bag.each', { price: formatMoney(line.product.price, line.product.currency) }) }}
            </p>
          </div>
          <UInputNumber
            v-model="line.quantity"
            :min="1"
            :max="MAX_QUANTITY"
            class="w-32"
            :aria-label="t('bag.quantityNamed', { name: line.product.name })"
          />
          <UButton
            icon="i-lucide-trash-2"
            color="neutral"
            variant="ghost"
            :aria-label="t('bag.removeNamed', { name: line.product.name })"
            @click="cart.remove(line.product.productId)"
          />
        </li>
      </ul>

      <ErrorAlert v-if="customerError" :error="customerError" @retry="refetch()" />
      <USkeleton v-else-if="isPending" class="h-20" />
      <RegisterCustomerForm v-else-if="customer === null" />
      <div v-else class="space-y-3">
        <ErrorAlert v-if="orderError" :error="orderError" />
        <div class="flex flex-wrap items-end gap-3">
          <UFormField v-if="shop.currencies.length > 1" :label="t('bag.currency')">
            <USelect v-model="currency" :items="shop.currencies" class="w-28" />
          </UFormField>
          <UButton :loading="isPlacing" :disabled="!canPlace" @click="placeOrder">{{ t('bag.placeOrder') }}</UButton>
        </div>
        <p class="text-sm text-muted">
          <template v-if="shop.currencies.length === 1">{{ t('bag.onlyCurrency', { currency }) }}</template>
          {{ t('bag.totalHint') }}
        </p>
      </div>
    </template>
  </section>
</template>
