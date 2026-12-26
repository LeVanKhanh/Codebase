import { expect, it } from 'vitest'
import { ApiError } from '@/shared/api/apiError'
import { shouldRetry } from './queryClient'

const withStatus = (status: number) => new ApiError(status, 'title', 'message')

it('retries a transient failure twice', () => {
  expect(shouldRetry(0, ApiError.network())).toBe(true)
  expect(shouldRetry(1, withStatus(502))).toBe(true)
  expect(shouldRetry(2, withStatus(502))).toBe(false)
})

it('never retries a refusal or a bug', () => {
  expect(shouldRetry(0, withStatus(422))).toBe(false)
  expect(shouldRetry(0, new TypeError('bug'))).toBe(false)
})
