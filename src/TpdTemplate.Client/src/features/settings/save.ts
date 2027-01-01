import { useToast } from '@nuxt/ui/composables'
import { onUnmounted, ref, shallowRef } from 'vue'
import { t } from '@/shared/language/language'
import type { TextKey } from '@/shared/language/texts'
import { useLastingMessages } from './lastingMessages'
import { concernsUser, startNow } from './mySettings'

/** What the button "Save" of a page of settings does: send once, and say how it ended, also when the page was left by then. */
export function useSave(texts: { page: TextKey; saved: TextKey; notSaved: TextKey }) {
  const toast = useToast()
  const messages = useLastingMessages()
  // Set before the first await, so that a second click finds it.
  const isSending = ref(false)
  const failure = shallowRef<Error>()
  let isOpen = true
  onUnmounted(() => (isOpen = false))

  async function save(send: () => Promise<unknown>): Promise<void> {
    if (isSending.value) return
    isSending.value = true
    failure.value = undefined
    messages.withdraw(texts.page)
    const started = startNow()
    try {
      await send()
      if (started.isSameUser()) toast.add({ title: t(texts.saved), color: 'success', icon: 'i-lucide-check' })
    } catch (error) {
      // When the sign-in has expired the page is still there, but about to give way to the sign-in page.
      if (isOpen && started.isSameUser()) failure.value = error as Error
      else if (concernsUser(started, error))
        messages.show(texts.page, { title: () => t(texts.notSaved), help: () => t('settings.notSavedHelp', { page: t(texts.page) }) })
    } finally {
      isSending.value = false
    }
  }

  return { isSending, failure, save }
}
