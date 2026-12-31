import { useColorMode, useEventListener } from '@vueuse/core'
import { computed, effectScope, ref, type EffectScope } from 'vue'

export type Brightness = 'light' | 'dark'

// Of the browser, not of the user: it says nothing about them, and signing out keeps it.
// The name is the one of VueUse, which kept the choice before: who chose then does not have to choose again.
const STORAGE_KEY = 'vueuse-color-scheme'

const chosen = ref<Brightness>()
const byDefault = ref<Brightness>()
/** What the site shows: "auto" follows the device, also when that changes on an open page. Setting it is a choice, the default never is. */
const wanted = computed<Brightness | 'auto'>({
  get: () => chosen.value ?? byDefault.value ?? 'auto',
  set: (value) => choose(value === 'dark' ? 'dark' : 'light'),
})
let running: EffectScope | undefined

/** "light" or "dark" as it is on screen. Setting it remembers the choice in this browser. */
export const useAppearance = () => useColorMode({ storageRef: wanted })

export const hasChosenAppearance = (): boolean => remembered() !== undefined

/** A visit starts: the remembered choice, else the default of the site, else what the device asks for. */
export function startAppearance(defaultOfSite?: Brightness): void {
  chosen.value = remembered()
  byDefault.value = defaultOfSite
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

function choose(value: Brightness): void {
  chosen.value = value
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // A browser that stores nothing keeps the choice until the page is loaded again.
  }
}

function remembered(): Brightness | undefined {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    // VueUse also wrote "auto", for somebody who had not chosen.
    return value === 'light' || value === 'dark' ? value : undefined
  } catch {
    return undefined
  }
}
