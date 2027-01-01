import { chooseAppearance, chosenAppearance, rememberAppearance } from '@/shared/appearance'
import { chooseLanguage, LANGUAGE_BY_DEVICE, offeredLanguages, rememberLanguage } from '@/shared/language/language'
import { setTimeZone } from '@/shared/timeZone'
import { getMySettings, LANGUAGE_BY_SITE, TIME_ZONE_BY_DEVICE, type MySettings, type MySettingsChange } from './api'

// What the settings of the signed-in user do in this browser. Answers can come late, when the user has chosen again or is gone.

type Setting = keyof MySettings

const MAX_WAIT_MS = 1000
const brightness = { BySite: undefined, ByDevice: 'device', Light: 'light', Dark: 'dark' } as const

let moment = 0
let userSince = 0
/** Since when the user was here whose sign-in has expired. Until somebody signs in, that is probably still who is here. */
let expiredUserSince = Infinity
const changedAt: Partial<Record<Setting, number>> = {}

export interface Started {
  /** Nobody signed in or out since then. */
  isSameUser: () => boolean
  /** And the user has not changed this setting again. */
  isLast: (setting: Setting) => boolean
  /** Whether the one who is here should hear that it failed: also when the sign-in has expired, but not after signing out. */
  concernsUser: () => boolean
}

/** Call it when something is asked or sent, to know later what the answer still means. */
export function startNow(change: MySettingsChange = {}): Started {
  const now = ++moment
  for (const setting of Object.keys(change) as Setting[]) changedAt[setting] = now
  const isSameUser = () => userSince < now
  return {
    isSameUser,
    isLast: (setting) => isSameUser() && (changedAt[setting] ?? 0) <= now,
    concernsUser: () => isSameUser() || expiredUserSince < now,
  }
}

/** Somebody signed in or out: answers for the user before them count no more, and neither does their time zone. */
export function forgetUser(hasExpired = false): void {
  expiredUserSince = hasExpired ? userSince : Infinity
  userSince = ++moment
  setTimeZone()
}

/** "Default of the site", "by device", or a language that the shop offers. Anything else counts as not set. */
export const isUsable = (language: string | null | undefined): language is string =>
  language != null && [LANGUAGE_BY_SITE, LANGUAGE_BY_DEVICE, ...offeredLanguages()].includes(language)

/** What the browser remembers of light or dark, in the words of an account. */
export function appearanceOfBrowser(): MySettingsChange['appearance'] {
  const chosen = chosenAppearance()
  return chosen && ({ device: 'ByDevice', light: 'Light', dark: 'Dark' } as const)[chosen]
}

/** The browser takes on what the account has, as if it had been chosen here. What the account does not have stays as it is. */
export function follow({ language, appearance, timeZone }: Partial<MySettings>, started: Started, isLate = false): void {
  if (isUsable(language) && started.isLast('language')) (isLate ? rememberLanguage : chooseLanguage)(language === LANGUAGE_BY_SITE ? undefined : language)
  if (appearance && started.isLast('appearance')) (isLate ? rememberAppearance : chooseAppearance)(brightness[appearance])
  if (timeZone && started.isLast('timeZone')) setTimeZone(timeZone === TIME_ZONE_BY_DEVICE ? undefined : timeZone)
}

/**
 * Asks for the settings of the signed-in user and takes them on. Done once they are there, cannot be loaded, or after 1 second.
 * The language and the brightness of a late answer count the next time, so that they never change in the middle of a visit.
 */
export function followAccount(): Promise<void> {
  const started = startNow()
  let isLate = false
  const answer = getMySettings().then(
    (settings) => follow(settings, started, isLate),
    () => {},
  )
  const tooLate = new Promise<void>((resolve) => {
    setTimeout(() => {
      isLate = true
      resolve()
    }, MAX_WAIT_MS)
  })
  return Promise.race([answer, tooLate])
}
