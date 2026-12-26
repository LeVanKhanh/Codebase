import { z } from 'zod'

/** A page number read from the URL, which is user input: anything that makes no sense is the first page. */
export const pageParam = z.coerce.number().int().positive().catch(1)

/** PagedResponse<TItem> of the API. */
export const pagedSchema = <TItem extends z.ZodType>(item: TItem) =>
  z.object({
    currentPage: z.number(),
    totalItems: z.number(),
    totalPages: z.number(),
    items: z.array(item),
  })
