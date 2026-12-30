<script setup lang="ts">
import { t } from '@/shared/language/language'
import type { OrderStatus } from './api'

defineProps<{ status: OrderStatus }>()

const COLORS = { Pending: 'warning', Confirmed: 'success', Cancelled: 'neutral' } as const
</script>

<template>
  <UBadge :color="COLORS[status]" variant="subtle">{{ t(`order.status.${status}`) }}</UBadge>
</template>
