import './app/main.css'
import ui from '@nuxt/ui/vue-plugin'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, watch } from 'vue'
import App from './app/App.vue'
import { createQueryClient } from './app/queryClient'
import { createAppRouter } from './app/router'
import { useSessionStore } from './features/auth/session'
import { useCartStore } from './features/cart/cart'
import { configureHttp } from './shared/api/http'

const queryClient = createQueryClient()
const router = createAppRouter()

const app = createApp(App).use(createPinia()).use(VueQueryPlugin, { queryClient })

const session = useSessionStore()
const cart = useCartStore()
configureHttp({ getAccessToken: session.getAccessToken, onUnauthorized: session.signOut })

watch(
  () => session.token,
  (token) => {
    // Nothing of one user may be shown to the next one.
    queryClient.clear()
    cart.clear()
    if (!token) void router.push({ name: 'sign-in', query: { redirect: router.currentRoute.value.fullPath } })
  },
)

app.use(router).use(ui).mount('#app')
