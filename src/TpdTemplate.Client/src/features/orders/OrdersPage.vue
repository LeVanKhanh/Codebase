<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { ref } from 'vue'
import { formatDateTime, formatMoney } from '@/shared/format'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { ORDERS_PER_PAGE, type OrderSummary } from './api'
import OrderStatusBadge from './OrderStatusBadge.vue'
import { useMyOrders } from './queries'

const page = ref(1)
const { data, error, isFetching, refetch } = useMyOrders(page)

const columns: TableColumn<OrderSummary>[] = [
  { accessorKey: 'number', header: 'Order' },
  { accessorKey: 'placedDate', header: 'Placed' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'total', header: 'Total' },
]
</script>

<template>
  <section class="space-y-4">
    <h1 class="text-2xl font-semibold text-highlighted">My orders</h1>

    <ErrorAlert v-if="error" :error="error" @retry="refetch()" />
    <template v-else>
      <UTable :data="data?.items ?? []" :columns="columns" :loading="isFetching" empty="You have no orders yet.">
        <template #number-cell="{ row }">
          <ULink :to="{ name: 'order', params: { id: row.original.orderId } }" class="font-medium text-primary">
            {{ row.original.number ?? `#${row.original.orderId}` }}
          </ULink>
        </template>
        <template #placedDate-cell="{ row }">{{ formatDateTime(row.original.placedDate) }}</template>
        <template #status-cell="{ row }"><OrderStatusBadge :status="row.original.status" /></template>
        <template #total-cell="{ row }">{{ formatMoney(row.original.total, row.original.currency) }}</template>
      </UTable>
      <UPagination
        v-if="data && data.totalPages > 1"
        v-model:page="page"
        :total="data.totalItems"
        :items-per-page="ORDERS_PER_PAGE"
      />
    </template>
  </section>
</template>
