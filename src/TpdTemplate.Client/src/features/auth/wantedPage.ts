import type { RouteLocationNormalizedLoaded } from 'vue-router'

/**
 * The page the visitor wanted before the sign-in page, or the start page.
 * The address comes from the link, so it is user input: only a path of this site counts.
 */
export function wantedPage({ query }: Pick<RouteLocationNormalizedLoaded, 'query'>): string {
  const { redirect } = query
  return typeof redirect === 'string' && /^\/(?![/\\])/.test(redirect) ? redirect : '/'
}
