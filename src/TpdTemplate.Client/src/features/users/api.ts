import { z } from 'zod'
import { request } from '@/shared/api/http'

const currentUserSchema = z.object({ isAdmin: z.boolean() })

export const getCurrentUser = (signal?: AbortSignal) => request(currentUserSchema, '/api/v1/users/me', { signal })
