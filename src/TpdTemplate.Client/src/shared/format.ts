import { language } from './language/language'

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(language.value, { style: 'currency', currency }).format(amount)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(language.value).format(value)
}

/** A time of the day such as "7:00" or "17:30". */
export function formatTime(time: string): string {
  return new Intl.DateTimeFormat(language.value, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(minutesOfDay(time) * 60_000)
}

/** How many minutes after midnight. */
export function minutesOfDay(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours! * 60 + minutes!
}

/** The API stores UTC. A value without an offset would be read as local time, so say it is UTC. */
export function formatDateTime(value: string): string {
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(value)
  return new Intl.DateTimeFormat(language.value, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(hasOffset ? value : `${value}Z`),
  )
}
