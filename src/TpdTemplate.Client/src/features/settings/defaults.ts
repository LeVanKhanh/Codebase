import { LANGUAGE_BY_DEVICE } from '@/shared/language/language'
import { getSiteSettings, siteSettingsSchema, type SiteSettings } from './api'

// Of the site, not of the user. Apart from what somebody chose: a default never counts as a choice.
const STORAGE_KEY = 'tpdtemplate.site-defaults'
const MAX_WAIT_MS = 1000

/** The defaults that this browser got last, and "by device" when it never got any. */
export function lastDefaults(): SiteSettings {
  try {
    return siteSettingsSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY)!))
  } catch {
    return { language: LANGUAGE_BY_DEVICE, appearance: 'ByDevice' }
  }
}

/** The defaults of the site, or the last ones when they fail or take too long. An answer that is too late counts the next time. */
export function loadDefaults(): Promise<SiteSettings> {
  const last = lastDefaults()
  const answer = getSiteSettings().then(
    (defaults) => {
      remember(defaults)
      return defaults
    },
    () => last,
  )
  const tooLate = new Promise<SiteSettings>((resolve) => setTimeout(resolve, MAX_WAIT_MS, last))
  return Promise.race([answer, tooLate])
}

function remember(defaults: SiteSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults))
  } catch {
    // A browser that stores nothing asks again the next time, as every other one does.
  }
}
