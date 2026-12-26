<script setup lang="ts">
import type { OrderStatus } from './api'

defineProps<{ status: OrderStatus }>()

const COLORS = { Pending: 'warning', Confirmed: 'success', Cancelled: 'neutral' } as const
</script>

<template>
  <UBadge :color="COLORS[status]" variant="subtle">{{ status }}</UBadge>
</template>
