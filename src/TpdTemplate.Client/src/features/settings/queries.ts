import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/vue-query'
import { onUnmounted, type Ref } from 'vue'
import { productKeys } from '@/features/products/queries'
import { changeMySettings, changeSiteSettings, getMySettings, getShopTimeZone, getSiteSettings, type MySettings, type MySettingsChange, type SiteSettings } from './api'
import { startNow, type Started } from './mySettings'

const settingsKeys = { site: ['settings', 'site'] as const, mine: ['settings', 'mine'] as const, shopTimeZone: ['settings', 'shopTimeZone'] as const }

// Somebody else, or the user on another device, may change them before the page is opened again: then it must not start with the old ones.
// For the same reason they are read again when one comes back to the tab.
function useRemoveWhenLeft(queryKey: readonly string[]): void {
  const queryClient = useQueryClient()
  onUnmounted(() => queryClient.removeQueries({ queryKey }))
}

/** What was sent is saved, whether or not the settings can be read again. */
async function keepSaved<Settings extends object>(queryClient: QueryClient, queryKey: readonly string[], change: Partial<Settings>): Promise<void> {
  // They may have been read before the change, and still be on their way.
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData<Settings>(queryKey, (settings) => settings && { ...settings, ...change })
  void queryClient.invalidateQueries({ queryKey })
}

/** Sent once, and at once: without a connection it fails, instead of being sent when nobody expects it any more. */
const sentOnce = { retry: false, networkMode: 'always' } as const

/** For the page that changes them. The site itself starts with loadDefaults, before there is a page. */
export function useSiteSettings(enabled: Ref<boolean>) {
  useRemoveWhenLeft(settingsKeys.site)
  return useQuery({ queryKey: settingsKeys.site, queryFn: ({ signal }) => getSiteSettings(signal), enabled, staleTime: 0 })
}

export function useChangeSiteSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    ...sentOnce,
    mutationFn: changeSiteSettings,
    onSuccess: (_, change) => {
      // It can be another day at the shop now, with other prices.
      if (change.timeZone !== undefined) void queryClient.invalidateQueries({ queryKey: productKeys.all })
      return keepSaved<SiteSettings>(queryClient, settingsKeys.site, change)
    },
  })
}

/**
 * For everybody. Forgotten when the page is left: whoever opens one after a change must not see the earlier one.
 * With a key of its own, as "Site settings" removes its answer when it is left, which can be after the next page has asked.
 */
export const useShopTimeZone = () =>
  useQuery({ queryKey: settingsKeys.shopTimeZone, queryFn: ({ signal }) => getShopTimeZone(signal), staleTime: 0, gcTime: 0 })

/** For the page that changes them. The site itself takes them on with followAccount. */
export function useMySettings() {
  useRemoveWhenLeft(settingsKeys.mine)
  return useQuery({ queryKey: settingsKeys.mine, queryFn: ({ signal }) => getMySettings(signal), staleTime: 0 })
}

/** The change that was sent last, or waits to be. `answered` never fails. */
let last: { started: Started; answered: Promise<void> } | undefined

/** Returns at once, with a promise for the answer: whoever changes a setting twice has to know which change was the last one. */
export function useChangeMySettings() {
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation({
    ...sentOnce,
    // One after the other, so that the last choice is also the last one to be saved. Not with the `scope` of Vue Query: it drops those that
    // wait when the user changes, and nobody would hear that they were not saved.
    mutationFn: async ({ change, started, before }: { change: MySettingsChange; started: Started; before?: Promise<void> }) => {
      await before
      if (!started.isSameUser()) throw new Error('The user it was for is not signed in any more.')
      await changeMySettings(change)
    },
  })
  return (change: MySettingsChange): { started: Started; saved: Promise<void> } => {
    const started = startNow(change)
    // Nobody waits for the changes of the user before them.
    const before = last?.started.isSameUser() ? last.answered : undefined
    async function send(): Promise<void> {
      await mutateAsync({ change, started, before })
      if (started.isSameUser()) await keepSaved<MySettings>(queryClient, settingsKeys.mine, change)
    }
    const saved = send()
    last = { started, answered: saved.catch(() => {}) }
    return { started, saved }
  }
}
