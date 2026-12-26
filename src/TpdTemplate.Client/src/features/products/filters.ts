import type { LocationQuery } from 'vue-router'
import { z } from 'zod'
import type { ProductFilters } from './api'

const positiveInt = z.coerce.number().int().positive()

const filtersSchema = z.object({
  search: z.string().optional().catch(undefined),
  categoryId: positiveInt.optional().catch(undefined),
  page: positiveInt.catch(1),
})

/** The URL is user input: a value that makes no sense falls back to its default. */
export const parseFilters = (query: LocationQuery): ProductFilters => filtersSchema.parse(query)
