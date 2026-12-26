import { z } from 'zod'
import { request } from '@/shared/api/http'

const tokenSchema = z.object({ accessToken: z.string() })

export interface DevelopmentAccount {
  email: string
  name: string
  isAdmin: boolean
}

/** The API maps this endpoint in Development only. */
export const issueDevelopmentToken = (account: DevelopmentAccount) =>
  request(tokenSchema, '/dev/token', { method: 'POST', body: account })
