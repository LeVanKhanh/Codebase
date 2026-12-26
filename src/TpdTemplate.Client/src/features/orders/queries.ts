import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { Ref } from 'vue'
import { productKeys } from '@/features/products/queries'
import { cancelOrder, getMyOrders, getOrder, placeOrder } from './api'

const orderKeys = {
  all: ['orders'] as const,
  list: (page: Ref<number>) => [...orderKeys.all, 'list', page] as const,
  detail: (orderId: Ref<number>) => [...orderKeys.all, 'detail', orderId] as const,
}

export const useMyOrders = (page: Ref<number>) =>
  useQuery({
    queryKey: orderKeys.list(page),
    queryFn: ({ signal }) => getMyOrders(page.value, signal),
    placeholderData: keepPreviousData,
  })

export const useOrder = (orderId: Ref<number>) =>
  useQuery({ queryKey: orderKeys.detail(orderId), queryFn: ({ signal }) => getOrder(orderId.value, signal) })

export const usePlaceOrder = () => useOrderMutation(placeOrder)
export const useCancelOrder = () => useOrderMutation(cancelOrder)

/** Placing takes stock and cancelling gives it back, so both refresh the orders and the products. */
function useOrderMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]),
  })
}
