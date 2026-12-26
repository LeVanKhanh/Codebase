import '../src/app/main.css'
import ui from '@nuxt/ui/vue-plugin'
import UApp from '@nuxt/ui/components/App.vue'
import { setup, type Preview } from '@storybook/vue3-vite'
import { createMemoryHistory, createRouter } from 'vue-router'

setup((app) => {
  // Nuxt UI links need a router. Stories show components, not pages, so it has no real routes.
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { render: () => null } }],
  })
  app.use(router).use(ui)
})

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [() => ({ components: { UApp }, template: '<UApp><story /></UApp>' })],
}

export default preview
