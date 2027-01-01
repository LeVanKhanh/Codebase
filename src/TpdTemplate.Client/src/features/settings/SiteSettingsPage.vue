<script setup lang="ts">
import { useToast } from '@nuxt/ui/composables'
import { computed, ref, shallowRef } from 'vue'
import { useCurrentUser } from '@/features/users/queries'
import { languageName, offeredLanguages, t } from '@/shared/language/language'
import ErrorAlert from '@/shared/ui/ErrorAlert.vue'
import { LANGUAGE_BY_DEVICE, type SiteSettings } from './api'
import { useChangeSiteSettings, useSiteSettings } from './queries'

const toast = useToast()
const { data: currentUser, error: userError, refetch: refetchUser } = useCurrentUser()
const isAdmin = computed(() => currentUser.value?.isAdmin === true)
const { data: settings, error: settingsError, refetch: refetchSettings } = useSiteSettings(isAdmin)
const { mutateAsync } = useChangeSiteSettings()

const offered = offeredLanguages()
/** What is saved, as the site uses it: a language that is not offered does nothing. */
const saved = computed<SiteSettings | undefined>(
  () => settings.value && { ...settings.value, language: offered.includes(settings.value.language) ? settings.value.language : LANGUAGE_BY_DEVICE },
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
const radioUi = {
  legend: 'mb-2 text-base font-semibold',
  fieldset: 'gap-2',
  // The whole choice shows that it has the focus: the round button of Nuxt UI does not.
  item: 'min-h-12 items-center bg-(--shop-card) pr-5 outline-offset-2 outline-primary has-focus-visible:outline-2 has-aria-checked:border-primary',
}

// Set before the first await, so that a second click finds it.
const isSending = ref(false)
const failure = shallowRef<Error>()

async function save(): Promise<void> {
  if (isSending.value || !isChanged.value) return
  isSending.value = true
  failure.value = undefined
  try {
    await mutateAsync(change.value)
    chosen.value = {}
    toast.add({ title: t('settings.saved'), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    failure.value = error as Error
  } finally {
    isSending.value = false
  }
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
      <USkeleton v-for="setting in 2" :key="setting" class="h-20 w-full" />
      <USkeleton class="h-11 w-24" />
    </div>
    <form v-else class="space-y-6" @submit.prevent="save">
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
        :ui="radioUi"
        @update:model-value="chosen = { ...chosen, language: $event }"
      />
      <URadioGroup
        :model-value="shown.appearance"
        :items="appearances"
        :legend="t('settings.appearance')"
        :disabled="isSending"
        variant="card"
        orientation="horizontal"
        :ui="radioUi"
        @update:model-value="chosen = { ...chosen, appearance: $event }"
      />
      <ErrorAlert v-if="failure" :error="failure" />
      <UButton type="submit" class="h-11 px-6" :loading="isSending" :disabled="!isChanged">{{ t('settings.save') }}</UButton>
    </form>
  </section>
</template>
