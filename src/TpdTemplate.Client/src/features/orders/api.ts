import { z } from 'zod'
import { request, requestNoContent } from '@/shared/api/http'
import { pagedSchema } from '@/shared/api/paging'

const orderStatusSchema = z.enum(['Pending', 'Confirmed', 'Cancelled'])
export type OrderStatus = z.output<typeof orderStatusSchema>

const orderSummarySchema = z.object({
  orderId: z.number(),
  number: z.string().nullable(),
  status: orderStatusSchema,
  placedDate: z.string(),
  total: z.number(),
  currency: z.string(),
})
export type OrderSummary = z.output<typeof orderSummarySchema>

const orderSchema = orderSummarySchema.extend({
  lines: z.array(
    z.object({ productId: z.number(), productName: z.string(), quantity: z.number(), unitPrice: z.number() }),
  ),
})

const placedOrderSchema = z.object({ orderId: z.number(), number: z.string(), total: z.number(), currency: z.string() })

export interface PlaceOrder {
  currency: string
  lines: { productId: number; quantity: number }[]
}

export const ORDERS_PER_PAGE = 10

export const getMyOrders = (page: number, signal?: AbortSignal) =>
  request(pagedSchema(orderSummarySchema), '/api/v1/orders', { query: { page, limit: ORDERS_PER_PAGE }, signal })

export const getOrder = (orderId: number, signal?: AbortSignal) =>
  request(orderSchema, `/api/v1/orders/${orderId}`, { signal })

export const placeOrder = (body: PlaceOrder) => request(placedOrderSchema, '/api/v1/orders', { method: 'POST', body })

export const cancelOrder = (orderId: number) =>
  requestNoContent('/api/v1/orders/status', { method: 'PATCH', body: { orderIds: [orderId], status: 'Cancelled' } })
