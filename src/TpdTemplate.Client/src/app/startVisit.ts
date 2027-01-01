import type { SiteSettings } from '@/features/settings/api'
import { lastDefaults, loadDefaults } from '@/features/settings/defaults'
import { followAccount } from '@/features/settings/mySettings'
import { chosenAppearance, setDefaultAppearance, startAppearance } from '@/shared/appearance'
import { hasChosenLanguage, setDefaultLanguage, startLanguage } from '@/shared/language/language'

const brightness = { ByDevice: undefined, Light: 'light', Dark: 'dark' } as const

/**
 * Before the first page appears: the language and the brightness it starts with. Later nothing changes them but the user or the device.
 * A signed-in user waits for their own settings. Only who has not chosen both then waits for the defaults of the site. Both are asked for
 * together, and neither takes longer than 1 second.
 */
export async function startVisit(isSignedIn = false): Promise<void> {
  startLanguage()
  startAppearance()
  // The window is empty until then, but has a background.
  setDefaults(lastDefaults())

  const ownSettings = isSignedIn ? followAccount() : undefined
  // Who has chosen both needs them too, but not now: a user can go back to "default of the site".
  const defaults = loadDefaults().then(setDefaults)
  await ownSettings
  if (!hasChosenLanguage() || chosenAppearance() === undefined) await defaults
}

function setDefaults({ language, appearance }: SiteSettings): void {
  setDefaultLanguage(language)
  setDefaultAppearance(brightness[appearance])
}
