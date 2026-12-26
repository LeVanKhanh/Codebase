import { useQuery } from '@tanstack/vue-query'
import { getCurrentUser } from './api'

/** Only to show or hide actions: the API checks every request. No answer, or a failure, means "not an administrator". */
export const useCurrentUser = () =>
  useQuery({ queryKey: ['users', 'me'], queryFn: ({ signal }) => getCurrentUser(signal) })
