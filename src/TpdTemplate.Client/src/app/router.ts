import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { wantedPage } from '@/features/auth/wantedPage'
import { shopText, t } from '@/shared/language/language'
import { shop } from '@/shared/shop/shop'

declare module 'vue-router' {
  interface RouteMeta {
    /** A function, so that it changes with the language. App.vue shows it in the tab. */
    title: () => string
    /** Like the API: a route that says nothing requires a signed-in user. */
    allowAnonymous?: boolean
    /** The page fills the window and brings its own frame: no header, no menu. */
    fullPage?: boolean
  }
}

// Pages are loaded on demand: each one becomes its own chunk.
const createRoutes = (): RouteRecordRaw[] => [
  {
    path: '/',
    name: 'home',
    component: () => import('./HomePage.vue'),
    meta: { title: () => t('page.home'), allowAnonymous: true },
  },
  {
    path: '/sign-in',
    name: 'sign-in',
    component: () => import('@/features/auth/SignInPage.vue'),
    meta: { title: () => t('page.signIn'), allowAnonymous: true, fullPage: true },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/features/products/ProductsPage.vue'),
    meta: { title: () => shopText(shop.productsName), allowAnonymous: true },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/features/cart/CartPage.vue'),
    meta: { title: () => shopText(shop.bagName) },
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/features/orders/OrdersPage.vue'),
    meta: { title: () => t('page.orders') },
  },
  {
    path: '/orders/:id(\\d+)',
    name: 'order',
    component: () => import('@/features/orders/OrderPage.vue'),
    props: (route) => ({ id: Number(route.params.id) }),
    meta: { title: () => t('page.order') },
  },
  {
    path: '/:path(.*)*',
    name: 'not-found',
    component: () => import('./NotFoundPage.vue'),
    meta: { title: () => t('page.notFound'), allowAnonymous: true },
  },
]

export function createAppRouter(history = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({ history, routes: createRoutes() })

  router.beforeEach((to) => {
    const session = useSessionStore()
    const isSignedIn = session.getAccessToken() !== undefined
    // Once a sign-in has expired, a page that everybody may open shows a visitor.
    if (!isSignedIn && session.token) session.signOut()
    // The sign-in page has no menu, so it would be a dead end for somebody who is already signed in.
    if (to.name === 'sign-in' && isSignedIn) return wantedPage(to)
    if (to.meta.allowAnonymous || isSignedIn) return true
    return { name: 'sign-in', query: { redirect: to.fullPath } }
  })
  return router
}
