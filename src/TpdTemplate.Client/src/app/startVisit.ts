import type { SiteSettings } from '@/features/settings/api'
import { lastDefaults, loadDefaults } from '@/features/settings/defaults'
import { hasChosenAppearance, startAppearance } from '@/shared/appearance'
import { hasChosenLanguage, startLanguage } from '@/shared/language/language'

const brightness = { ByDevice: undefined, Light: 'light', Dark: 'dark' } as const

/**
 * Before the first page appears: the language and the brightness it starts with. Later nothing changes them but the visitor or the device.
 * Only who has not chosen both waits for the defaults of the site.
 */
export async function startVisit(): Promise<void> {
  // The window is empty until then, but has a background.
  start(lastDefaults())
  if (!hasChosenLanguage() || !hasChosenAppearance()) start(await loadDefaults())
}

function start({ language, appearance }: SiteSettings): void {
  startLanguage(language)
  startAppearance(brightness[appearance])
}
