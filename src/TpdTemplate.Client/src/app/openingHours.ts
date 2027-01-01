import { minutesOfDay } from '@/shared/format'
import type { OpeningHours } from '@/shared/shop/shop'

/** By the clock in the time zone of the shop, wherever the visitor is. At the closing time it is closed. */
export function isOpen({ opens, closes }: OpeningHours, timeZone: string, now: Date): boolean {
  const atTheShop = minutesOfDay(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now))
  return atTheShop >= minutesOfDay(opens) && atTheShop < minutesOfDay(closes)
}
