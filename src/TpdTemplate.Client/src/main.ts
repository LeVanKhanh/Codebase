import './app/main.css'
import ui from '@nuxt/ui/vue-plugin'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './app/App.vue'
import { handleExpiredSignIn } from './app/expiredSignIn'
import { createQueryClient } from './app/queryClient'
import { createAppRouter } from './app/router'
import { startVisit } from './app/startVisit'
import { forgetOnUserChange } from './app/userChange'
import { useSessionStore } from './features/auth/session'
import { configureHttp } from './shared/api/http'

const queryClient = createQueryClient()
const router = createAppRouter()

const app = createApp(App).use(createPinia()).use(VueQueryPlugin, { queryClient })

const session = useSessionStore()
configureHttp({ getAccessToken: session.getAccessToken, onUnauthorized: handleExpiredSignIn(router) })

forgetOnUserChange(queryClient)

app.use(router).use(ui)
void startVisit(session.getAccessToken() !== undefined).then(() => app.mount('#app'))
