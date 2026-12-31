import { minutesOfDay } from '@/shared/format'
import type { OpeningHours } from '@/shared/shop/shop'

/** By the clock at the shop, wherever the visitor is. At the closing time it is closed. */
export function isOpen({ opens, closes, timeZone }: OpeningHours, now: Date): boolean {
  const atTheShop = minutesOfDay(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now))
  return atTheShop >= minutesOfDay(opens) && atTheShop < minutesOfDay(closes)
}

/** The distance of the shop from Greenwich at this moment, such as "GMT+7". It can change with summer time. */
export function distanceFromGreenwich({ timeZone }: OpeningHours, now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(now)
  return parts.find(({ type }) => type === 'timeZoneName')!.value
}
