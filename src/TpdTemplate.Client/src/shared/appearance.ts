import { useColorMode, useEventListener } from '@vueuse/core'
import { computed, effectScope, ref, type EffectScope } from 'vue'

export type Brightness = 'light' | 'dark'
/** "device" is a choice too: whatever the default of the site is, the device decides. */
export type AppearanceChoice = Brightness | 'device'

// Of the browser, not of the user: it says nothing about them, and signing out keeps it.
// The name is the one of VueUse, which kept the choice before: who chose then does not have to choose again.
const STORAGE_KEY = 'vueuse-color-scheme'

const chosen = ref<AppearanceChoice>()
const byDefault = ref<Brightness>()
/** What the site shows: "auto" follows the device, also when that changes on an open page. Setting it is a choice, the default never is. */
const wanted = computed<Brightness | 'auto'>({
  get: () => (chosen.value === 'device' ? 'auto' : (chosen.value ?? byDefault.value ?? 'auto')),
  set: (value) => chooseAppearance(value === 'dark' ? 'dark' : 'light'),
})
let running: EffectScope | undefined

/** "light" or "dark" as it is on screen. Setting it remembers the choice in this browser. */
export const useAppearance = () => useColorMode({ storageRef: wanted })

/** What was chosen in this browser. */
export const chosenAppearance = (): AppearanceChoice | undefined => chosen.value

/** What counts as long as nobody has chosen. Without one the device decides. */
export function setDefaultAppearance(value?: Brightness): void {
  byDefault.value = value
}

/** A visit starts: the remembered choice, else the default of the site, else what the device asks for. */
export function startAppearance(): void {
  chosen.value = remembered()
  running?.stop()
  running = effectScope(true)
  running.run(() => {
    useAppearance()
    // A choice in another tab holds here too.
    useEventListener(window, 'storage', ({ key }) => {
      if (key === STORAGE_KEY) chosen.value = remembered()
    })
  })
}

/** Without a value the default of the site counts again. */
export function chooseAppearance(value?: AppearanceChoice): void {
  chosen.value = value
  rememberAppearance(value)
}

/** For the next visit only: the screen stays as it is. */
export function rememberAppearance(value?: AppearanceChoice): void {
  try {
    if (value === undefined) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // A browser that stores nothing keeps the choice until the page is loaded again.
  }
}

function remembered(): AppearanceChoice | undefined {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    // VueUse also wrote "auto", for somebody who had not chosen.
    return value === 'light' || value === 'dark' || value === 'device' ? value : undefined
  } catch {
    return undefined
  }
}
