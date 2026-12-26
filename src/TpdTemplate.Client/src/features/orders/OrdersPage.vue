<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pageParam } from '@/shared/api/paging'
import { formatDateTime, formatMoney } from '@/shared/format'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { ORDERS_PER_PAGE, type OrderSummary } from './api'
import OrderStatusBadge from './OrderStatusBadge.vue'
import { useMyOrders } from './queries'

const route = useRoute()
const router = useRouter()

// The URL owns the page, so reloading the list or coming back from an order keeps it.
const page = computed({
  get: () => pageParam.parse(route.query.page),
  set: (value) => void router.replace({ query: { page: value > 1 ? value : undefined } }),
})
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
          <ULink :to="{ name: 'order', params: { id: row.original.orderId } }" class="font-medium text-secondary">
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
        active-color="secondary"
      />
    </template>
  </section>
</template>
