import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useQueryClient } from '@tanstack/vue-query'
import { onUnmounted } from 'vue'
import type { SiteSettings } from './api'
import SiteSettingsPage from './SiteSettingsPage.vue'

const meta = {
  title: 'Settings/SiteSettingsPage',
  component: SiteSettingsPage,
  // The API belongs to the browser tab, so two stories on one page would get the same answers.
  tags: ['!autodocs'],
} satisfies Meta<typeof SiteSettingsPage>

export default meta
type Story = StoryObj<typeof meta>

/** What the API answers. Without settings that answer never comes. */
const withApi = ({ isAdmin = true, settings }: { isAdmin?: boolean; settings?: SiteSettings }): Story => ({
  decorators: [
    () => ({
      setup() {
        useQueryClient().clear()
        const { fetch } = window
        window.fetch = (request, init) => {
          const address = String(request)
          if (address.endsWith('/users/me')) return Promise.resolve(Response.json({ isAdmin }))
          if (!address.endsWith('/site-settings')) return fetch(request, init)
          if (init?.method === 'PATCH') return Promise.resolve(new Response(null, { status: 204 }))
          return settings ? Promise.resolve(Response.json(settings)) : new Promise(() => {})
        }
        onUnmounted(() => (window.fetch = fetch))
      },
      template: '<story />',
    }),
  ],
})

export const NothingSet: Story = withApi({ settings: { language: 'device', appearance: 'ByDevice', timeZone: 'Asia/Ho_Chi_Minh' } })
export const VietnameseAndDark: Story = withApi({ settings: { language: 'vi', appearance: 'Dark', timeZone: 'Europe/Paris' } })
export const TimeZoneUnknownHere: Story = withApi({ settings: { language: 'device', appearance: 'ByDevice', timeZone: 'Mars/Base' } })
export const Loading: Story = withApi({})
export const NotAnAdministrator: Story = withApi({ isAdmin: false })
