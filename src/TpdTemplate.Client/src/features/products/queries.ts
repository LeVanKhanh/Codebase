import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { Ref } from 'vue'
import { getCategories, getProducts, type ProductFilters } from './api'

/** Every key starts with its feature: invalidating ['products'] refreshes all product data. */
export const productKeys = {
  all: ['products'] as const,
  list: (filters: Ref<ProductFilters>) => [...productKeys.all, 'list', filters] as const,
}

export const useProducts = (filters: Ref<ProductFilters>) =>
  useQuery({
    queryKey: productKeys.list(filters),
    queryFn: ({ signal }) => getProducts(filters.value, signal),
    // Keeps the table on screen while the next page loads.
    placeholderData: keepPreviousData,
  })

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: ({ signal }) => getCategories(signal), staleTime: 5 * 60_000 })
