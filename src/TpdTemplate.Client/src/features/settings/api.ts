import { z } from 'zod'
import { request, requestNoContent } from '@/shared/api/http'

const PATH = '/api/v1/site-settings'

/** In place of a language: each browser decides. */
export const LANGUAGE_BY_DEVICE = 'device'

export const siteSettingsSchema = z.object({
  /** "device", or the code of a language, which the shop may not offer any more. */
  language: z.string(),
  appearance: z.enum(['ByDevice', 'Light', 'Dark']),
})
export type SiteSettings = z.infer<typeof siteSettingsSchema>

export const getSiteSettings = (signal?: AbortSignal) => request(siteSettingsSchema, PATH, { signal })

/** A setting that is left out is not changed. */
export const changeSiteSettings = (change: Partial<SiteSettings>) => requestNoContent(PATH, { method: 'PATCH', body: change })
