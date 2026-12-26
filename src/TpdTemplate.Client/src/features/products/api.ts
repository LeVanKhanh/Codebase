import { z } from 'zod'
import { request } from '@/shared/api/http'
import { pagedSchema } from '@/shared/api/paging'

const productSchema = z.object({
  productId: z.number(),
  sku: z.string(),
  name: z.string(),
  stockQuantity: z.number(),
  price: z.number(),
  /** Null when no price is in force today: the product cannot be sold yet. */
  currency: z.string().nullable(),
})
export type Product = z.output<typeof productSchema>

const categorySchema = z.object({ categoryId: z.number(), name: z.string(), description: z.string().nullable() })
export type Category = z.output<typeof categorySchema>

export interface ProductFilters {
  search?: string
  categoryId?: number
  page: number
}

export const PRODUCTS_PER_PAGE = 10

export const getProducts = (filters: ProductFilters, signal?: AbortSignal) =>
  request(pagedSchema(productSchema), '/api/v1/products', {
    query: { ...filters, limit: PRODUCTS_PER_PAGE },
    signal,
  })

export const getCategories = (signal?: AbortSignal) =>
  request(z.array(categorySchema), '/api/v1/categories', { signal })
