import { z } from 'zod'

/** The error body of the API (ExpectedExceptionHandler): Problem Details with our own fields, absent when ASP.NET Core answers by itself. */
const errorBodySchema = z.object({
  title: z.string().optional(),
  detail: z.string().nullish(),
  errorCode: z.string().nullish(),
  errors: z.record(z.string(), z.array(z.string())).nullish(),
  diagnostic: z.unknown().optional(),
})

export class ApiError extends Error {
  override readonly name = 'ApiError'

  constructor(
    /** HTTP status, or 0 when no answer arrived. */
    readonly status: number,
    readonly title: string,
    /** Why, in the English of the API. Empty when it gave no reason, or did not answer. */
    message: string,
    /** Stable code from the API. Branch on this, never on the message. */
    readonly code?: string,
    readonly fieldErrors: Readonly<Record<string, string[]>> = {},
    /** The numbers behind a refusal: for a support ticket, and for a text in another language. */
    readonly diagnostic?: unknown,
  ) {
    super(message)
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const parsed = errorBodySchema.safeParse(await response.json().catch(() => null))
    // A 401 has no body, and a proxy may answer with HTML.
    if (!parsed.success) {
      return new ApiError(response.status, 'Request failed', '')
    }

    const { title = 'Request failed', detail, errorCode, errors, diagnostic } = parsed.data
    return new ApiError(
      response.status,
      title,
      // A 400 of ASP.NET Core's own model binding has errors and no detail.
      detail || Object.values(errors ?? {}).flat().join(' '),
      errorCode ?? undefined,
      errors ?? {},
      diagnostic,
    )
  }

  static network(): ApiError {
    return new ApiError(0, 'No connection', '')
  }
}
