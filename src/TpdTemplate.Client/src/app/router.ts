import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    /** Like the API: a route that says nothing requires a signed-in user. */
    allowAnonymous?: boolean
  }
}

// Pages are loaded on demand: each one becomes its own chunk.
const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/products' },
  {
    path: '/sign-in',
    name: 'sign-in',
    component: () => import('@/features/auth/SignInPage.vue'),
    meta: { title: 'Sign in', allowAnonymous: true },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/features/products/ProductsPage.vue'),
    meta: { title: 'Products' },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/features/cart/CartPage.vue'),
    meta: { title: 'Cart' },
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/features/orders/OrdersPage.vue'),
    meta: { title: 'My orders' },
  },
  {
    path: '/orders/:id(\\d+)',
    name: 'order',
    component: () => import('@/features/orders/OrderPage.vue'),
    props: (route) => ({ id: Number(route.params.id) }),
    meta: { title: 'Order' },
  },
  {
    path: '/:path(.*)*',
    name: 'not-found',
    component: () => import('./NotFoundPage.vue'),
    meta: { title: 'Page not found', allowAnonymous: true },
  },
]

export function createAppRouter(history = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({ history, routes })

  router.beforeEach((to) => {
    if (to.meta.allowAnonymous || useSessionStore().getAccessToken()) return true
    return { name: 'sign-in', query: { redirect: to.fullPath } }
  })
  router.afterEach((to) => {
    document.title = `${to.meta.title} · TpdTemplate`
  })
  return router
}
