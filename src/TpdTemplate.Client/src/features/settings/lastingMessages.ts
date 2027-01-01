import { useToast } from '@nuxt/ui/composables'
import { h } from 'vue'

/** What did not work. It stays until it is closed, or is no longer true. */
export interface LastingMessage {
  title: () => string
  help: () => string
}

const shown = new Map<string, string | number>()

/** For a failure that the page on screen knows nothing about. There is at most one message about each subject. */
export function useLastingMessages() {
  const toast = useToast()

  function withdraw(subject: string): void {
    const id = shown.get(subject)
    if (id !== undefined) toast.remove(id)
    shown.delete(subject)
  }

  function show(subject: string, { title, help }: LastingMessage): void {
    withdraw(subject)
    const { id } = toast.add({
      // Functions, so that a message that is already there changes with the language.
      title: () => h('span', title()),
      description: () => h('span', help()),
      color: 'error',
      icon: 'i-lucide-circle-alert',
      duration: 0,
      close: { class: 'size-11 justify-center' },
    })
    shown.set(subject, id)
  }

  return { show, withdraw, withdrawAll: () => [...shown.keys()].forEach(withdraw) }
}
