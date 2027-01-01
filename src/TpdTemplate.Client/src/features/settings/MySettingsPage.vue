<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { chosenLanguage, LANGUAGE_BY_DEVICE, languageName, offeredLanguages, t } from '@/shared/language/language'
import { findTimeZone, listTimeZones, type TimeZoneEntry } from '@/shared/timeZone'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { LANGUAGE_BY_SITE, TIME_ZONE_BY_DEVICE, type MySettingsChange } from './api'
import { choiceUi } from './choices'
import { useLastingMessages } from './lastingMessages'
import { appearanceOfBrowser, follow, isUsable } from './mySettings'
import { useChangeMySettings, useMySettings } from './queries'
import { useSave } from './save'
import { lastSwitched } from './switches'

type Shown = Required<MySettingsChange>
type Setting = keyof Shown

const { data: settings, error, refetch } = useMySettings()
const sendChange = useChangeMySettings()
const messages = useLastingMessages()
const { isSending, failure, save } = useSave({ page: 'page.mySettings', saved: 'mySettings.saved', notSaved: 'mySettings.notSaved' })

const offered = offeredLanguages()
const now = new Date()
const knownTimeZones = listTimeZones(now)
const timeZoneOfAccount = computed(() => {
  const name = settings.value?.timeZone
  return name && name !== TIME_ZONE_BY_DEVICE ? findTimeZone(knownTimeZones, name, now) : undefined
})

/** What the account has, without what does nothing here: a language that is not offered, or a time zone that this browser does not know. */
const inAccount = computed<MySettingsChange | undefined>(
  () =>
    settings.value && {
      language: isUsable(settings.value.language) ? settings.value.language : undefined,
      appearance: settings.value.appearance ?? undefined,
      timeZone: timeZoneOfAccount.value?.value,
    },
)
const inBrowser = computed<MySettingsChange>(() => ({
  // With one language there is nothing to choose, and so nothing to save.
  language: offered.length > 1 ? chosenLanguage() : undefined,
  appearance: appearanceOfBrowser(),
}))
const isOnlyHere = (setting: Setting) => inAccount.value?.[setting] === undefined && inBrowser.value[setting] !== undefined

/** What holds for the user at this moment. */
const current = computed<Shown | undefined>(
  () =>
    inAccount.value && {
      language: inAccount.value.language ?? inBrowser.value.language ?? LANGUAGE_BY_SITE,
      appearance: inAccount.value.appearance ?? inBrowser.value.appearance ?? 'BySite',
      timeZone: inAccount.value.timeZone ?? TIME_ZONE_BY_DEVICE,
    },
)
/** Only what the user chose on this page and did not save yet. The rest follows the account. */
const chosen = ref<MySettingsChange>({})
watch(lastSwitched, (choice) => (chosen.value = { ...chosen.value, ...choice }))
// Once the account has a choice, it is no longer one of this page alone.
watch(inAccount, (account) => {
  chosen.value = Object.fromEntries(Object.entries(chosen.value).filter(([name, value]) => value !== account?.[name as Setting]))
})

const shown = computed(() => current.value && { ...current.value, ...chosen.value })
const change = computed<MySettingsChange>(() =>
  Object.fromEntries(
    Object.entries(shown.value ?? {}).filter(([name, value]) => value !== current.value?.[name as Setting] || isOnlyHere(name as Setting)),
  ),
)
const canSave = computed(() => Object.keys(change.value).length > 0)
// Not beside another choice, which is on this page only.
const hintFor = (setting: Setting) => isOnlyHere(setting) && shown.value?.[setting] === inBrowser.value[setting]

const languages = computed(() => [
  { value: LANGUAGE_BY_SITE, label: t('mySettings.bySite') },
  { value: LANGUAGE_BY_DEVICE, label: t('settings.byDevice') },
  ...offered.map((code) => ({ value: code, label: languageName(code) })),
])
const appearances = computed<{ value: Shown['appearance']; label: string }[]>(() => [
  { value: 'BySite', label: t('mySettings.bySite') },
  { value: 'ByDevice', label: t('settings.byDevice') },
  { value: 'Light', label: t('settings.light') },
  { value: 'Dark', label: t('settings.dark') },
])
const timeZones = computed<TimeZoneEntry[]>(() => {
  // One that only another browser lists is still the one that counts.
  const unlisted = timeZoneOfAccount.value && !knownTimeZones.some(({ value }) => value === timeZoneOfAccount.value!.value) ? [timeZoneOfAccount.value] : []
  return [{ value: TIME_ZONE_BY_DEVICE, label: t('settings.byDevice'), formerly: '' }, ...unlisted, ...knownTimeZones]
})
// By itself the button would have the name of the setting only, so a screen reader would not say what is chosen.
const timeZoneName = computed(() => `${t('mySettings.timeZone')}: ${timeZones.value.find(({ value }) => value === shown.value?.timeZone)?.label}`)
const timeZoneSearch = computed(() => {
  const name = t('mySettings.searchTimeZone')
  return { placeholder: name, 'aria-label': name, ui: { base: 'h-11' } }
})

async function submit(): Promise<void> {
  const sent = change.value
  if (!canSave.value) return
  await save(async () => {
    const { started, saved } = sendChange(sent)
    await saved
    follow(sent, started)
    // A switch may have said that its choice is not in the account. Now it is.
    for (const setting of Object.keys(sent) as Setting[]) if (started.isLast(setting)) messages.withdraw(setting)
    // A switch may have been used in the meantime: that choice is a later one.
    chosen.value = Object.fromEntries(Object.entries(chosen.value).filter(([name]) => !(name in sent && started.isLast(name as Setting))))
  })
}
</script>

<template>
  <section class="max-w-2xl space-y-6">
    <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">{{ t('page.mySettings') }}</h1>

    <!-- Only when there is nothing to show: reading them again may fail, also right after they were saved. -->
    <ErrorAlert v-if="error && !settings" :error="error" @retry="refetch()" />
    <div v-else-if="!shown" class="space-y-6" aria-hidden="true">
      <USkeleton class="h-10 w-full" />
      <USkeleton v-for="setting in 3" :key="setting" class="h-20 w-full" />
      <USkeleton class="h-11 w-24" />
    </div>
    <form v-else class="space-y-6" @submit.prevent="submit">
      <p class="text-toned">{{ t('mySettings.help') }}</p>
      <!-- Locked while the change is on its way, so that nothing chosen meanwhile gets lost. -->
      <URadioGroup
        v-if="offered.length > 1"
        :model-value="shown.language"
        :items="languages"
        :disabled="isSending"
        variant="card"
        orientation="horizontal"
        :ui="choiceUi"
        @update:model-value="chosen = { ...chosen, language: $event }"
      >
        <template #legend>
          {{ t('mySettings.language') }}
          <span v-if="hintFor('language')" class="block text-sm font-normal text-toned">{{ t('mySettings.onlyHere') }}</span>
        </template>
      </URadioGroup>
      <URadioGroup
        :model-value="shown.appearance"
        :items="appearances"
        :disabled="isSending"
        variant="card"
        orientation="horizontal"
        :ui="choiceUi"
        @update:model-value="chosen = { ...chosen, appearance: $event }"
      >
        <template #legend>
          {{ t('mySettings.appearance') }}
          <span v-if="hintFor('appearance')" class="block text-sm font-normal text-toned">{{ t('mySettings.onlyHere') }}</span>
        </template>
      </URadioGroup>
      <UFormField :label="t('mySettings.timeZone')" :description="t('mySettings.timeZoneHelp')" :ui="{ label: 'text-base font-semibold text-highlighted', description: 'text-toned' }">
        <USelectMenu
          :model-value="shown.timeZone"
          :items="timeZones"
          value-key="value"
          :filter-fields="['label', 'formerly']"
          :aria-label="timeZoneName"
          :search-input="timeZoneSearch"
          :disabled="isSending"
          class="min-h-12 w-full max-w-md bg-(--shop-card) outline-offset-2 outline-primary focus-visible:outline-2"
          :ui="{ item: 'min-h-11 items-center', value: 'whitespace-normal text-left' }"
          @update:model-value="chosen = { ...chosen, timeZone: $event }"
        />
      </UFormField>
      <ErrorAlert v-if="failure" :error="failure" />
      <UButton type="submit" class="h-11 px-6" :loading="isSending" :disabled="!canSave">{{ t('settings.save') }}</UButton>
    </form>
  </section>
</template>
