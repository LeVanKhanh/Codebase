import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { Ref } from 'vue'
import { adjustStock, getCategories, getProducts, type ProductFilters } from './api'

/** Every key starts with its feature: invalidating ['products'] refreshes all product data. */
export const productKeys = {
  all: ['products'] as const,
  // What the API tells about a product depends on who asks.
  list: (filters: Ref<ProductFilters>, isSignedIn: Ref<boolean>) => [...productKeys.all, 'list', filters, { isSignedIn }] as const,
}

export const useProducts = (filters: Ref<ProductFilters>, isSignedIn: Ref<boolean>) =>
  useQuery({
    queryKey: productKeys.list(filters, isSignedIn),
    queryFn: ({ signal }) => getProducts(filters.value, signal),
    // Keeps the page numbers on screen while the next page loads.
    placeholderData: keepPreviousData,
  })

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: ({ signal }) => getCategories(signal), staleTime: 5 * 60_000 })

export function useAdjustStock() {
  const queryClient = useQueryClient()
  const refreshProducts = () => queryClient.invalidateQueries({ queryKey: productKeys.all })
  return useMutation({
    mutationFn: adjustStock,
    // Sent once: the API does not recognise a repeated adjustment, and would count it twice.
    retry: false,
    // Fails at once without a connection, instead of waiting and sending when nobody expects it any more.
    networkMode: 'always',
    onSuccess: refreshProducts,
    // Not awaited: the reason is shown at once. The stock is read again, because the adjustment may have been saved.
    onError: () => void refreshProducts(),
  })
}
