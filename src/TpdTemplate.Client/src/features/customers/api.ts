import { z } from 'zod'
import { ApiError } from '@/shared/api/apiError'
import { request } from '@/shared/api/http'
import { t } from '@/shared/language/language'

const customerSchema = z.object({ customerId: z.number(), email: z.string(), fullName: z.string() })
export type Customer = z.output<typeof customerSchema>

/** What the user types. Same limits as CustomerRegister.Validator. */
export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(1, { error: () => t('register.fullNameMissing') }).max(128, { error: () => t('register.fullNameTooLong') }),
})
export type RegisterCustomer = z.output<typeof registerCustomerSchema>

/** Null when the signed-in user is not a customer yet: an expected answer, not an error. */
export async function getMyCustomer(signal?: AbortSignal): Promise<Customer | null> {
  try {
    return await request(customerSchema, '/api/v1/customers/me', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.code === 'CUSTOMER_NOT_REGISTERED') return null
    throw error
  }
}

export const registerCustomer = (body: RegisterCustomer) =>
  request(z.object({ customerId: z.number() }), '/api/v1/customers/me', { method: 'POST', body })
