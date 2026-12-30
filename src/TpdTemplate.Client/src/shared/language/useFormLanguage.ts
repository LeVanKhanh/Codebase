import type { Form } from '@nuxt/ui'
import { watch, type Ref } from 'vue'
import { language } from './language'

/** A form keeps the messages on its fields as they were written. This writes them again when the language changes. */
export function useFormLanguage(form: Readonly<Ref<Pick<Form<object>, 'getErrors' | 'setErrors' | 'validate'> | null>>): void {
  watch(language, async () => {
    const shown = form.value?.getErrors() ?? []
    const names = shown.flatMap((error) => error.name ?? [])
    if (!form.value || names.length === 0) return
    await form.value.validate({ name: names as never, silent: true })
    // What the API said about a field is not found by checking again.
    const current = form.value.getErrors()
    const fromApi = shown.filter((error) => !current.some((other) => other.name === error.name))
    if (fromApi.length > 0) form.value.setErrors([...current, ...fromApi])
  })
}
