import type { z } from 'zod'
import { ApiError } from './apiError'

type QueryValue = string | number | boolean | undefined

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, QueryValue>
  body?: unknown
  signal?: AbortSignal
}

interface HttpHooks {
  getAccessToken: () => string | undefined
  onUnauthorized: () => void
}

let hooks: HttpHooks = { getAccessToken: () => undefined, onUnauthorized: () => {} }

/** Called once by main.ts, so that this module knows nothing about the session. */
export function configureHttp(value: HttpHooks): void {
  hooks = value
}

/** Sends a request and checks the answer against its schema: a broken contract fails here, not deep in a component. */
export async function request<TSchema extends z.ZodType>(
  schema: TSchema,
  path: string,
  options: RequestOptions = {},
): Promise<z.output<TSchema>> {
  const response = await send(path, options)
  return schema.parse(await response.json())
}

/** For endpoints that answer 204 No Content. */
export async function requestNoContent(path: string, options: RequestOptions): Promise<void> {
  await send(path, options)
}

async function send(path: string, { method = 'GET', query, body, signal }: RequestOptions): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' })
  const token = hooks.getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    // Vue Query cancels requests it no longer needs: that is not a failure.
    if (signal?.aborted) throw error
    throw ApiError.network()
  }

  if (response.ok) return response
  // Compared again: a late 401 must not sign out a session that started meanwhile.
  if (response.status === 401 && token === hooks.getAccessToken()) hooks.onUnauthorized()
  throw await ApiError.fromResponse(response)
}

function buildUrl(path: string, query: Record<string, QueryValue> = {}): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const suffix = search.size > 0 ? `?${search}` : ''
  return `${import.meta.env.VITE_API_BASE_URL ?? ''}${path}${suffix}`
}
