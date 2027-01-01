import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { onUnmounted, type Ref } from 'vue'
import { changeSiteSettings, getSiteSettings, type SiteSettings } from './api'

const settingsKeys = { site: ['settings', 'site'] as const }

/** For the page that changes them. The site itself starts with loadDefaults, before there is a page. */
export function useSiteSettings(enabled: Ref<boolean>) {
  const queryClient = useQueryClient()
  // Another administrator may change them before the page is opened again: then it must not start with the old ones.
  onUnmounted(() => queryClient.removeQueries({ queryKey: settingsKeys.site }))
  return useQuery({
    queryKey: settingsKeys.site,
    queryFn: ({ signal }) => getSiteSettings(signal),
    enabled,
    // For the same reason they are read again when the administrator comes back to the tab.
    staleTime: 0,
  })
}

export function useChangeSiteSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: changeSiteSettings,
    // Sent once, and at once: without a connection it fails, instead of being sent when nobody expects it any more.
    retry: false,
    networkMode: 'always',
    onSuccess: (_, change) => {
      // What was sent is saved, whether or not the settings can be read again.
      queryClient.setQueryData<SiteSettings>(settingsKeys.site, (settings) => settings && { ...settings, ...change })
      void queryClient.invalidateQueries({ queryKey: settingsKeys.site })
    },
  })
}
