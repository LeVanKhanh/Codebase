import type { Form } from '@nuxt/ui'
import { watch, type Ref } from 'vue'
import { language } from './language'

/**
 * A form keeps the messages on its fields as they were written. This checks those fields again when the language changes.
 * A form in a dialog does not need it: nobody reaches the language while the dialog is open.
 */
export function useFormLanguage(form: Readonly<Ref<Pick<Form<object>, 'getErrors' | 'validate'> | null>>): void {
  watch(language, () => {
    const names = form.value?.getErrors().flatMap((error) => error.name ?? []) ?? []
    if (names.length > 0) void form.value!.validate({ name: names as never, silent: true })
  })
}
