import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { useQueryClient } from '@tanstack/vue-query'
import { onUnmounted } from 'vue'
import type { MySettings } from './api'
import MySettingsPage from './MySettingsPage.vue'

const meta = {
  title: 'Settings/MySettingsPage',
  component: MySettingsPage,
  // The API belongs to the browser tab, so two stories on one page would get the same answers.
  tags: ['!autodocs'],
} satisfies Meta<typeof MySettingsPage>

export default meta
type Story = StoryObj<typeof meta>

/** What the API answers. Without settings that answer never comes. */
const withApi = (settings?: MySettings, canSave = true): Story => ({
  decorators: [
    () => ({
      setup() {
        useQueryClient().clear()
        const { fetch } = window
        window.fetch = (request, init) => {
          if (!String(request).endsWith('/users/me/settings')) return fetch(request, init)
          if (init?.method === 'PATCH') return Promise.resolve(new Response(null, { status: canSave ? 204 : 503 }))
          return settings ? Promise.resolve(Response.json(settings)) : new Promise(() => {})
        }
        onUnmounted(() => (window.fetch = fetch))
      },
      template: '<story />',
    }),
  ],
})

export const NothingSet: Story = withApi({ language: null, appearance: null, timeZone: null })
export const EverythingSet: Story = withApi({ language: 'vi', appearance: 'Dark', timeZone: 'Asia/Ho_Chi_Minh' })
export const CannotSave: Story = withApi({ language: 'site', appearance: 'ByDevice', timeZone: 'device' }, false)
export const Loading: Story = withApi()
