import { createRouter, createWebHistory, type RouteLocationNormalized, type RouteRecordRaw } from 'vue-router'
import { findArticle } from '@/features/articles/articles'
import { useSessionStore } from '@/features/auth/session'
import { wantedPage } from '@/features/auth/wantedPage'
import { shopText, t } from '@/shared/language/language'
import { articles } from '@/shared/shop/articles'
import { shop } from '@/shared/shop/shop'

declare module 'vue-router' {
  interface RouteMeta {
    /** A function, so that it changes with the language. App.vue shows it in the tab. */
    title: (route: RouteLocationNormalized) => string
    /** Like the API: a route that says nothing requires a signed-in user. */
    allowAnonymous?: boolean
    /** The page fills the window and brings its own frame: no header, no menu. */
    fullPage?: boolean
  }
}

/**
 * Only the address of an article leads to its page, so any other is not found like every wrong address. A redirect in the guard would
 * take the place of the page before it, and Back would skip that one. An address has only letters, digits and hyphens: see readArticle.
 */
const createArticleRoute = (): RouteRecordRaw[] =>
  articles.length === 0
    ? []
    : [
        {
          path: `/articles/:address(${articles.map(({ address }) => address).join('|')})`,
          name: 'article',
          sensitive: true,
          component: () => import('@/features/articles/ArticlePage.vue'),
          props: true,
          meta: { title: (route) => findArticle(String(route.params.address))!.title, allowAnonymous: true },
        },
      ]

// Pages are loaded on demand: each one becomes its own chunk.
const createRoutes = (): RouteRecordRaw[] => [
  {
    path: '/',
    name: 'home',
    component: () => import('./HomePage.vue'),
    meta: { title: () => t('page.home'), allowAnonymous: true },
  },
  {
    path: '/first-visit',
    name: 'first-visit',
    component: () => import('./FirstVisitPage.vue'),
    meta: { title: () => t('page.firstVisit'), allowAnonymous: true },
  },
  {
    path: '/articles',
    name: 'articles',
    component: () => import('@/features/articles/ArticlesPage.vue'),
    meta: { title: () => t('page.articles'), allowAnonymous: true },
  },
  ...createArticleRoute(),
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
    path: '/my-settings',
    name: 'my-settings',
    component: () => import('@/features/settings/MySettingsPage.vue'),
    meta: { title: () => t('page.mySettings') },
  },
  {
    path: '/site-settings',
    name: 'site-settings',
    component: () => import('@/features/settings/SiteSettingsPage.vue'),
    meta: { title: () => t('page.siteSettings') },
  },
  {
    path: '/:path(.*)*',
    name: 'not-found',
    component: () => import('./NotFoundPage.vue'),
    meta: { title: () => t('page.notFound'), allowAnonymous: true },
  },
]

export function createAppRouter(history = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({
    history,
    routes: createRoutes(),
    // Another page starts at its top, and Back returns to where one was. A filter or a page number leaves the place alone.
    scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
  })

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
