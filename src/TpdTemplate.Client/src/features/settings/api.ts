import { z } from 'zod'
import { request, requestNoContent } from '@/shared/api/http'

const PATH = '/api/v1/site-settings'
const MY_PATH = '/api/v1/users/me/settings'

/** What somebody gets who has not chosen for themselves. */
export const siteDefaultsSchema = z.object({
  /** "device", or the code of a language, which the shop may not offer any more. */
  language: z.string(),
  appearance: z.enum(['ByDevice', 'Light', 'Dark']),
})
export type SiteDefaults = z.infer<typeof siteDefaultsSchema>

const siteSettingsSchema = siteDefaultsSchema.extend({
  /** Of the shop. A name that this browser may not know. */
  timeZone: z.string(),
})
export type SiteSettings = z.infer<typeof siteSettingsSchema>

export const getSiteSettings = (signal?: AbortSignal) => request(siteSettingsSchema, PATH, { signal })
export const getSiteDefaults = () => request(siteDefaultsSchema, PATH)
export const getShopTimeZone = async (signal?: AbortSignal) => (await request(siteSettingsSchema.pick({ timeZone: true }), PATH, { signal })).timeZone

/** A setting that is left out is not changed. */
export const changeSiteSettings = (change: Partial<SiteSettings>) => requestNoContent(PATH, { method: 'PATCH', body: change })

/** In place of a language: the default of the site. */
export const LANGUAGE_BY_SITE = 'site'
/** In place of a time zone: each device decides. */
export const TIME_ZONE_BY_DEVICE = 'device'

/** Null means that the user never set it, which is not the same as "default of the site": the browser then keeps what it remembers. */
const mySettingsSchema = z.object({
  /** "site", "device", or the code of a language, which the shop may not offer any more. */
  language: z.string().nullable(),
  appearance: z.enum(['BySite', 'ByDevice', 'Light', 'Dark']).nullable(),
  /** "device", or a name that this browser may not know. */
  timeZone: z.string().nullable(),
})
export type MySettings = z.infer<typeof mySettingsSchema>
/** A setting that is left out is not changed. */
export type MySettingsChange = { [Setting in keyof MySettings]?: NonNullable<MySettings[Setting]> }

export const getMySettings = (signal?: AbortSignal) => request(mySettingsSchema, MY_PATH, { signal })

export const changeMySettings = (change: MySettingsChange) => requestNoContent(MY_PATH, { method: 'PATCH', body: change })
