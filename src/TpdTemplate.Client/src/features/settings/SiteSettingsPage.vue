<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCurrentUser } from '@/features/users/queries'
import { LANGUAGE_BY_DEVICE, languageName, offeredLanguages, t } from '@/shared/language/language'
import { findTimeZone, listTimeZones, readableTimeZone, type TimeZoneEntry } from '@/shared/timeZone'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import type { SiteSettings } from './api'
import { choiceUi } from './choices'
import { useChangeSiteSettings, useSiteSettings } from './queries'
import { useSave } from './save'
import TimeZoneSelect from './TimeZoneSelect.vue'

const { data: currentUser, error: userError, refetch: refetchUser } = useCurrentUser()
const isAdmin = computed(() => currentUser.value?.isAdmin === true)
const { data: settings, error: settingsError, refetch: refetchSettings } = useSiteSettings(isAdmin)
const { mutateAsync } = useChangeSiteSettings()
const { isSending, failure, save } = useSave({ page: 'page.siteSettings', saved: 'settings.saved', notSaved: 'settings.notSaved' })

const offered = offeredLanguages()
const now = new Date()
const knownTimeZones = listTimeZones(now)
const savedTimeZone = computed<TimeZoneEntry | undefined>(() => {
  const name = settings.value?.timeZone
  return name === undefined ? undefined : (findTimeZone(knownTimeZones, name, now) ?? { value: name, label: readableTimeZone(name), formerly: '' })
})
/** What is saved, as the site uses it: a language that is not offered does nothing, and the time zone has the name that this browser lists. */
const saved = computed<SiteSettings | undefined>(
  () =>
    settings.value &&
    savedTimeZone.value && {
      ...settings.value,
      language: offered.includes(settings.value.language) ? settings.value.language : LANGUAGE_BY_DEVICE,
      timeZone: savedTimeZone.value.value,
    },
)
/** Only what the administrator chose. The rest follows what is saved, also when somebody else changes it meanwhile. */
const chosen = ref<Partial<SiteSettings>>({})
const shown = computed(() => saved.value && { ...saved.value, ...chosen.value })
const change = computed<Partial<SiteSettings>>(() =>
  Object.fromEntries(Object.entries(chosen.value).filter(([setting, value]) => value !== saved.value?.[setting as keyof SiteSettings])),
)
const isChanged = computed(() => Object.keys(change.value).length > 0)

const languages = computed(() => [
  { value: LANGUAGE_BY_DEVICE, label: t('settings.byDevice') },
  ...offered.map((code) => ({ value: code, label: languageName(code) })),
])
const appearances = computed<{ value: SiteSettings['appearance']; label: string }[]>(() => [
  { value: 'ByDevice', label: t('settings.byDevice') },
  { value: 'Light', label: t('settings.light') },
  { value: 'Dark', label: t('settings.dark') },
])
const timeZones = computed<TimeZoneEntry[]>(() => {
  // One that this browser does not list is still the one that counts.
  const unlisted = savedTimeZone.value && !knownTimeZones.includes(savedTimeZone.value) ? [savedTimeZone.value] : []
  return [...unlisted, ...knownTimeZones]
})

async function submit(): Promise<void> {
  if (!isChanged.value) return
  await save(async () => {
    await mutateAsync(change.value)
    chosen.value = {}
  })
}
</script>

<template>
  <section class="max-w-2xl space-y-6">
    <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl">{{ t('page.siteSettings') }}</h1>

    <p v-if="currentUser && !isAdmin">{{ t('settings.adminsOnly') }}</p>
    <ErrorAlert v-else-if="userError && !currentUser" :error="userError" @retry="refetchUser()" />
    <!-- Only when there is nothing to show: reading them again may fail, also right after they were saved. -->
    <ErrorAlert v-else-if="settingsError && !settings" :error="settingsError" @retry="refetchSettings()" />
    <div v-else-if="!shown" class="space-y-6" aria-hidden="true">
      <USkeleton class="h-10 w-full" />
      <USkeleton v-for="setting in 3" :key="setting" class="h-20 w-full" />
      <USkeleton class="h-11 w-24" />
    </div>
    <form v-else class="space-y-6" @submit.prevent="submit">
      <p class="text-toned">{{ t('settings.help') }}</p>
      <!-- Locked while the change is on its way, so that nothing chosen meanwhile gets lost. -->
      <URadioGroup
        v-if="offered.length > 1"
        :model-value="shown.language"
        :items="languages"
        :legend="t('settings.language')"
        :disabled="isSending"
        variant="card"
        orientation="horizontal"
        :ui="choiceUi"
        @update:model-value="chosen = { ...chosen, language: $event }"
      />
      <URadioGroup
        :model-value="shown.appearance"
        :items="appearances"
        :legend="t('settings.appearance')"
        :disabled="isSending"
        variant="card"
        orientation="horizontal"
        :ui="choiceUi"
        @update:model-value="chosen = { ...chosen, appearance: $event }"
      />
      <UFormField
        :label="t('settings.timeZone')"
        :description="t('settings.timeZoneHelp')"
        :help="t('settings.timeZoneWarning')"
        :ui="{ label: 'text-base font-semibold text-highlighted', description: 'text-toned', help: 'text-toned' }"
      >
        <TimeZoneSelect
          :model-value="shown.timeZone"
          :entries="timeZones"
          :name="t('settings.timeZone')"
          :disabled="isSending"
          @update:model-value="chosen = { ...chosen, timeZone: $event }"
        />
        <template #help="{ help }">
          <span class="flex gap-2"><UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-4 shrink-0" />{{ help }}</span>
        </template>
      </UFormField>
      <ErrorAlert v-if="failure" :error="failure" />
      <UButton type="submit" class="h-11 px-6" :loading="isSending" :disabled="!isChanged">{{ t('settings.save') }}</UButton>
    </form>
  </section>
</template>
