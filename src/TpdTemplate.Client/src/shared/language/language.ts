import { computed, readonly, ref } from 'vue'
import { shop, type ShopText } from '@/shared/shop/shop'
import { en, languages, type RefusalCode, type TextKey } from './texts'

// Of the browser, not of the user: it says nothing about them, and signing out keeps it.
const STORAGE_KEY = 'tpdtemplate.language'

/** A choice too: whatever the default of the site is, the browser decides. */
export const LANGUAGE_BY_DEVICE = 'device'

const choice = ref(remembered())
let byDefault: string | undefined
const current = ref(firstLanguage())

/** The ISO 639 code of the language on screen. */
export const language = readonly(current)

/** What Nuxt UI says by itself, in the language on screen. */
export const uiLocale = computed(() => languages[current.value]!.ui)

/** The languages of the shop, its main one first. One that has no texts is left out. */
export function offeredLanguages(): string[] {
  const offered = shop.languages.filter((code) => code in languages)
  return offered.length > 0 ? offered : ['en']
}

export const languageName = (code: string): string => languages[code]!.name

/** A language, or "by device". Without one the default of the site counts again. Nothing is remembered before somebody chooses. */
export function chooseLanguage(value?: string): void {
  choice.value = value
  current.value = firstLanguage()
  rememberLanguage(value)
}

/** For the next visit only: the screen stays as it is. */
export function rememberLanguage(value?: string): void {
  try {
    if (value === undefined) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // A browser that stores nothing keeps the choice until the page is loaded again.
  }
}

/** What was chosen in this browser. A language that is no longer offered counts as no choice. */
export function chosenLanguage(): string | undefined {
  const isChoice = choice.value === LANGUAGE_BY_DEVICE || offeredLanguages().includes(choice.value ?? '')
  return isChoice ? choice.value : undefined
}

/** With one language there is nothing to choose, so nothing is open. */
export const hasChosenLanguage = (): boolean => offeredLanguages().length === 1 || chosenLanguage() !== undefined

/** A visit starts, with what the browser remembers. */
export function startLanguage(): void {
  choice.value = remembered()
  current.value = firstLanguage()
}

/** What counts as long as nobody has chosen: a language, or "by device". */
export function setDefaultLanguage(value: string): void {
  byDefault = value
  current.value = firstLanguage()
}

/** The chosen language, else the default of the site, else the first one of the browser, else the main one. What the shop does not offer is passed over. */
function firstLanguage(): string {
  const offered = offeredLanguages()
  const first = choice.value === LANGUAGE_BY_DEVICE ? [] : [choice.value, byDefault]
  // "en-GB" counts as "en".
  const wanted = [...first, ...navigator.languages].map((tag) => tag?.split('-')[0]!.toLowerCase())
  return wanted.find((code) => code !== undefined && offered.includes(code)) ?? offered[0]!
}

function remembered(): string | undefined {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? undefined
  } catch {
    return undefined
  }
}

type Values = Record<string, string | number>

/** A text of the site. In a template, a computed or a getter it changes with the language: never keep the result in a constant. */
export function t(key: TextKey, values: Values = {}): string {
  return fill(languages[current.value]!.texts[key] ?? en[key], values)
}

/** A text that the shop sets for itself, in shared/shop/shop.ts. */
export function shopText(text: ShopText): string {
  return typeof text === 'string' ? text : (text[current.value] ?? text.en)
}

/**
 * The same text within a sentence, where a common word starts with a small letter: "View menu".
 * A first word with more capitals is a name and stays as it is, such as "BBQ & Grill". So does every word in German, where nouns have a capital.
 */
export function shopTextInSentence(text: ShopText): string {
  const word = shopText(text)
  const restOfFirst = word.split(' ')[0]!.slice(1)
  const isName = restOfFirst !== restOfFirst.toLocaleLowerCase(current.value)
  return isName || current.value === 'de' ? word : word.charAt(0).toLocaleLowerCase(current.value) + word.slice(1)
}

/** What a refusal with this code says, or undefined when only the API can say it. */
export function refusalText(code: string | undefined, values: Values): string | undefined {
  const text = languages[current.value]!.refusals[code as RefusalCode]
  if (text === undefined) return undefined
  // When the API did not give a value that the text needs, its own text is better than a gap.
  const isComplete = [...text.matchAll(/\{(\w+)\}/g)].every(([, name]) => name! in values)
  return isComplete ? fill(text, values) : undefined
}

const fill = (text: string, values: Values): string =>
  text.replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap))
