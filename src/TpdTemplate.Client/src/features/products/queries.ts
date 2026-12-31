import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { Ref } from 'vue'
import { adjustStock, getCategories, getProductBySku, getProducts, type ProductFilters } from './api'

/** Every key starts with its feature: invalidating ['products'] refreshes all product data. */
export const productKeys = {
  all: ['products'] as const,
  // What the API tells about a product depends on who asks.
  list: (filters: Ref<ProductFilters>, isSignedIn: Ref<boolean>) => [...productKeys.all, 'list', filters, { isSignedIn }] as const,
  bySku: (sku: string | undefined, isSignedIn: Ref<boolean>) => [...productKeys.all, 'sku', sku, { isSignedIn }] as const,
}

export const useProducts = (filters: Ref<ProductFilters>, isSignedIn: Ref<boolean>) =>
  useQuery({
    queryKey: productKeys.list(filters, isSignedIn),
    queryFn: ({ signal }) => getProducts(filters.value, signal),
    // Keeps the page numbers on screen while the next page loads.
    placeholderData: keepPreviousData,
  })

/** Null when the catalogue has no product with this SKU. Without a SKU nothing is asked. */
export const useProductBySku = (sku: string | undefined, isSignedIn: Ref<boolean>) =>
  useQuery({
    queryKey: productKeys.bySku(sku, isSignedIn),
    queryFn: ({ signal }) => getProductBySku(sku!, signal),
    enabled: sku !== undefined,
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
