<script setup lang="ts">
import { toRef } from 'vue'
import { formatDateTime, formatMoney, formatNumber } from '@/shared/format'
import { t } from '@/shared/language/language'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import OrderStatusBadge from './OrderStatusBadge.vue'
import { useCancelOrder, useOrder } from './queries'

const props = defineProps<{ id: number }>()

const { data: order, error, refetch } = useOrder(toRef(() => props.id))
const { mutate: cancel, error: cancelError, isPending: isCancelling } = useCancelOrder()
</script>

<template>
  <section class="space-y-6">
    <UButton to="/orders" icon="i-lucide-arrow-left" color="secondary" variant="link" class="px-0">{{ t('page.orders') }}</UButton>

    <ErrorAlert v-if="error" :error="error" @retry="refetch()" />
    <USkeleton v-else-if="!order" class="h-40" />
    <template v-else>
      <header class="flex flex-wrap items-center gap-3">
        <h1 class="text-2xl font-semibold text-highlighted">{{ t('order.title', { number: order.number ?? `#${order.orderId}` }) }}</h1>
        <OrderStatusBadge :status="order.status" />
        <span class="text-sm text-muted">{{ formatDateTime(order.placedDate) }}</span>
      </header>

      <ErrorAlert v-if="cancelError" :error="cancelError" />

      <ul class="divide-y divide-default">
        <li v-for="line in order.lines" :key="line.productId" class="flex justify-between gap-4 py-3">
          <span>{{ formatNumber(line.quantity) }} × {{ line.productName }}</span>
          <span>{{ formatMoney(line.unitPrice * line.quantity, order.currency) }}</span>
        </li>
        <li class="flex justify-between gap-4 py-3 font-semibold text-highlighted">
          <span>{{ t('orders.total') }}</span>
          <span>{{ formatMoney(order.total, order.currency) }}</span>
        </li>
      </ul>

      <UButton
        v-if="order.status === 'Pending'"
        color="error"
        variant="soft"
        :loading="isCancelling"
        @click="cancel(order.orderId)"
      >
        {{ t('order.cancel') }}
      </UButton>
    </template>
  </section>
</template>
