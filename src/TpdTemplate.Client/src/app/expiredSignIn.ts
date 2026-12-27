import { isNavigationFailure, NavigationFailureType, type Router } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'

/**
 * Once a sign-in has expired, a page that everybody may open shows a visitor, and any other page asks for a sign-in.
 * The guard of the router decides this for a page that is about to open; this is for the page that is open already.
 * Returns what to do when the API refuses the sign-in.
 */
export function handleExpiredSignIn(router: Router): () => void {
  const session = useSessionStore()

  // While the page the user wants is loading, the current route is still the one they are leaving.
  let wantedRoute = router.currentRoute.value

  function check(): void {
    if (session.token && !session.getAccessToken()) session.signOut()
    const needsSignIn = wantedRoute.matched.length > 0 && !wantedRoute.meta.allowAnonymous
    if (!session.token && needsSignIn) void router.push({ name: 'sign-in', query: { redirect: wantedRoute.fullPath } })
  }

  router.beforeEach((to) => {
    wantedRoute = to
  })
  // Also runs when the user chooses the page they are on, which gives up a page that is still loading.
  router.afterEach((_to, _from, failure) => {
    // Cancelled means that a newer navigation has taken over.
    if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return
    wantedRoute = router.currentRoute.value
    check()
  })
  // The file of a page could not be loaded: the user stays where they are.
  router.onError((error, to) => {
    // The router reports it only while nobody listens.
    console.error(error)
    if (to !== wantedRoute) return
    wantedRoute = router.currentRoute.value
    // Asking again for a sign-in page that does not load would never end.
    if (to.name !== 'sign-in') check()
  })

  return () => {
    // Several requests can be refused at once, and a visitor has no sign-in that could have expired.
    if (!session.token) return
    session.signOut()
    check()
  }
}
