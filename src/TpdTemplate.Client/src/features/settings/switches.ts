import { shallowRef } from 'vue'
import { t } from '@/shared/language/language'
import type { MySettingsChange } from './api'
import { useLastingMessages } from './lastingMessages'
import { concernsUser } from './mySettings'
import { useChangeMySettings } from './queries'

/** The last choice of a switch at the top of the page, for "My settings" when that is open. */
export const lastSwitched = shallowRef<MySettingsChange>({})

/** Saves the choice of a switch in the account. The site and the browser have it already. */
export function useSaveSwitch() {
  const change = useChangeMySettings()
  const messages = useLastingMessages()

  return async (choice: Pick<MySettingsChange, 'language'> | Pick<MySettingsChange, 'appearance'>): Promise<void> => {
    lastSwitched.value = choice
    const setting = 'language' in choice ? 'language' : 'appearance'
    messages.withdraw(setting)
    const { started, saved } = change(choice)
    try {
      await saved
    } catch (error) {
      // A later choice of the same setting says by itself how it ended.
      const isReplaced = started.isSameUser() && !started.isLast(setting)
      if (!isReplaced && concernsUser(started, error))
        messages.show(setting, { title: () => t('mySettings.notInAccount'), help: () => t('mySettings.notInAccountHelp') })
    }
  }
}
