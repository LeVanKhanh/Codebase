import { en as enUi, vi as viUi } from '@nuxt/ui/locale'
import { texts as en, type RefusalCode, type TextKey } from './en'
import { refusals as viRefusals, texts as vi } from './vi'

interface LanguageTexts {
  /** Its own name, as its speakers write it. */
  name: string
  texts: Partial<Record<TextKey, string>>
  /** What a refusal of the API says. English needs none: the API speaks it. */
  refusals: Partial<Record<RefusalCode, string>>
  /** The texts of Nuxt UI itself, such as "Next page". */
  ui: typeof enUi
}

/**
 * The languages the site has. To add one: copy vi.ts, translate it, add a line here, and offer it in shared/shop/shop.ts.
 * The key is the ISO 639 code: browsers, dates and amounts use it.
 */
export const languages: Record<string, LanguageTexts> = {
  en: { name: 'English', texts: en, refusals: {}, ui: enUi },
  vi: { name: 'Tiếng Việt', texts: vi, refusals: viRefusals, ui: viUi },
}

export { en }
export type { RefusalCode, TextKey }
