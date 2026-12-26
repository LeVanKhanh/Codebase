import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ApiError } from './apiError'
import { configureHttp, request } from './http'

const schema = z.object({ id: z.number() })
const onUnauthorized = vi.fn()

function stubFetch(answer: () => Promise<Response>) {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(answer)
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const json = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status })

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('request', () => {
  beforeEach(() => {
    onUnauthorized.mockClear()
    configureHttp({ getAccessToken: () => 'token-1', onUnauthorized })
  })

  it('sends the token and only the query values that are set', async () => {
    const fetch = stubFetch(json({ id: 1 }))

    await request(schema, '/items', { query: { page: 2, search: '', categoryId: undefined } })

    const [url, init] = fetch.mock.calls[0]!
    expect(url).toBe('/items?page=2')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token-1')
  })

  it('refuses an answer that breaks the contract', async () => {
    stubFetch(json({ id: 'one' }))
    await expect(request(schema, '/items')).rejects.toBeInstanceOf(z.ZodError)
  })

  it('exposes the code, the real reason and the diagnostic of a refusal', async () => {
    const errors = { ORDER_STOCK_INSUFFICIENT: ['Not enough stock for: HW-KEYB.'] }
    const diagnostic = { schemaVersion: '1.0', requestType: 'Order', kind: 'StockInsufficient', data: { lines: [] } }
    stubFetch(
      json(
        {
          title: 'Validation Failure',
          status: 422,
          detail: 'One or more validation errors occurred.',
          errorCode: 'ORDER_STOCK_INSUFFICIENT',
          errors,
          diagnostic,
        },
        422,
      ),
    )

    expect(await failure(request(schema, '/items'))).toMatchObject({
      status: 422,
      code: 'ORDER_STOCK_INSUFFICIENT',
      message: 'Not enough stock for: HW-KEYB.',
      fieldErrors: errors,
      diagnostic,
    })
  })

  it('uses the detail when there are no field errors', async () => {
    stubFetch(json({ title: 'Not Found', status: 404, detail: 'Register first.', errorCode: 'X', errors: null, diagnostic: null }, 404))
    expect((await failure(request(schema, '/items'))).message).toBe('Register first.')
  })

  it('reads an ASP.NET Core ProblemDetails, which has no detail', async () => {
    stubFetch(json({ title: 'Bad input.', status: 400, errors: { page: ['Not a number.'] } }, 400))
    expect((await failure(request(schema, '/items'))).message).toBe('Not a number.')
  })

  it('survives an error answer that is not JSON', async () => {
    stubFetch(async () => new Response('<html>', { status: 502 }))
    expect((await failure(request(schema, '/items'))).status).toBe(502)
  })

  it('reports an unreachable server as status 0', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')))
    expect((await failure(request(schema, '/items'))).status).toBe(0)
  })

  it('ends the session on 401', async () => {
    stubFetch(async () => new Response(null, { status: 401 }))
    await failure(request(schema, '/items'))
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('keeps a newer session when the 401 belongs to an older one', async () => {
    let token = 'old'
    configureHttp({ getAccessToken: () => token, onUnauthorized })
    stubFetch(async () => {
      token = 'new'
      return new Response(null, { status: 401 })
    })

    await failure(request(schema, '/items'))

    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
