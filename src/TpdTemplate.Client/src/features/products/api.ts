import { z } from 'zod'
import { request } from '@/shared/api/http'
import { pagedSchema } from '@/shared/api/paging'
import { t } from '@/shared/language/language'

const productSchema = z.object({
  productId: z.number(),
  sku: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  /** The name of a file in shared/shop/products. */
  picture: z.string().nullable(),
  /** In stock, and with a price in force today. */
  canBeOrdered: z.boolean(),
  /** Null unless an administrator asks. */
  stockQuantity: z.number().nullable(),
  price: z.number(),
  /** Null when no price is in force today: the product cannot be sold yet. */
  currency: z.string().nullable(),
})
export type Product = z.output<typeof productSchema>

const categorySchema = z.object({ categoryId: z.number(), name: z.string(), description: z.string().nullable() })
export type Category = z.output<typeof categorySchema>

const QUANTITY_MESSAGE = { error: () => t('stock.unitsInvalid') }

/** What the administrator types. Same limits as ProductStockAdjust.Validator. */
export const adjustStockSchema = z.object({
  quantity: z
    .int(QUANTITY_MESSAGE)
    .min(-10_000, QUANTITY_MESSAGE)
    .max(10_000, QUANTITY_MESSAGE)
    .refine((quantity) => quantity !== 0, QUANTITY_MESSAGE),
})
export type AdjustStock = z.output<typeof adjustStockSchema>

export interface ProductFilters {
  search?: string
  categoryId?: number
  page: number
}

export const PRODUCTS_PER_PAGE = 12

/** Same limit as GetProductsPaged.Validator. */
export const SEARCH_MAX_LENGTH = 100

export const getProducts = (filters: ProductFilters, signal?: AbortSignal) =>
  request(pagedSchema(productSchema), '/api/v1/products', {
    query: { ...filters, limit: PRODUCTS_PER_PAGE },
    signal,
  })

/** The product with exactly this SKU, or null when the catalogue has none. The API also finds a part of a SKU, and names and descriptions. */
export async function getProductBySku(sku: string, signal?: AbortSignal): Promise<Product | null> {
  for (let page = 1; ; page++) {
    const { items, totalPages } = await request(pagedSchema(productSchema), '/api/v1/products', {
      query: { search: sku, orderBy: 'Sku', page, limit: 50 },
      signal,
    })
    const product = items.find((item) => item.sku === sku)
    if (product || page >= totalPages) return product ?? null
  }
}

export const getCategories = (signal?: AbortSignal) =>
  request(z.array(categorySchema), '/api/v1/categories', { signal })

/** Answers with the stock after the adjustment. */
export const adjustStock = ({ productId, quantity }: AdjustStock & { productId: number }) =>
  request(z.object({ stockQuantity: z.number() }), `/api/v1/products/${productId}/stock-adjustments`, {
    method: 'POST',
    body: { quantity },
  })
