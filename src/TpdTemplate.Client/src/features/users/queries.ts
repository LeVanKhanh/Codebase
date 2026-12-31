import { useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter } from 'vue'
import { getCurrentUser } from './api'

/**
 * Only to show or hide actions: the API checks every request. No answer, or a failure, means "not an administrator".
 * A page that visitors see too says whether somebody is signed in: the API knows nothing about a visitor.
 */
export const useCurrentUser = (isSignedIn: MaybeRefOrGetter<boolean> = true) =>
  useQuery({ queryKey: ['users', 'me'], queryFn: ({ signal }) => getCurrentUser(signal), enabled: isSignedIn })
