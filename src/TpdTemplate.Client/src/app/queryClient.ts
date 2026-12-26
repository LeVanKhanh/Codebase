import { QueryClient } from '@tanstack/vue-query'
import { ApiError } from '@/shared/api/apiError'

const MAX_RETRIES = 2

/** A refusal (4xx) or a broken contract gives the same answer again: only a transient failure is worth a retry. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  const isTransient = error instanceof ApiError && (error.status === 0 || error.status >= 500)
  return isTransient && failureCount < MAX_RETRIES
}

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } },
  })
