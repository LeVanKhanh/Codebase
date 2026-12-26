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
    message: string,
    /** Stable code from the API. Branch on this, never on the message. */
    readonly code?: string,
    readonly fieldErrors: Readonly<Record<string, string[]>> = {},
    /** The numbers behind a refusal: for a support ticket, not for the user. */
    readonly diagnostic?: unknown,
  ) {
    super(message)
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const parsed = errorBodySchema.safeParse(await response.json().catch(() => null))
    // A 401 has no body, and a proxy may answer with HTML.
    if (!parsed.success) {
      return new ApiError(response.status, 'Request failed', `The server answered with status ${response.status}.`)
    }

    const { title = 'Request failed', detail, errorCode, errors, diagnostic } = parsed.data
    return new ApiError(
      response.status,
      title,
      // A 400 of ASP.NET Core's own model binding has errors and no detail.
      detail || Object.values(errors ?? {}).flat().join(' ') || title,
      errorCode ?? undefined,
      errors ?? {},
      diagnostic,
    )
  }

  static network(): ApiError {
    return new ApiError(0, 'No connection', 'The server could not be reached. Check your connection and try again.')
  }
}
