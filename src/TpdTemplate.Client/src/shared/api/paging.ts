import { z } from 'zod'

/** PagedResponse<TItem> of the API. */
export const pagedSchema = <TItem extends z.ZodType>(item: TItem) =>
  z.object({
    currentPage: z.number(),
    totalItems: z.number(),
    totalPages: z.number(),
    items: z.array(item),
  })
