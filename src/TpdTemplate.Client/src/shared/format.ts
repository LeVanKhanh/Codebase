import { language } from './language/language'

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(language.value, { style: 'currency', currency }).format(amount)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(language.value).format(value)
}

/** The API stores UTC. A value without an offset would be read as local time, so say it is UTC. */
export function formatDateTime(value: string): string {
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(value)
  return new Intl.DateTimeFormat(language.value, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(hasOffset ? value : `${value}Z`),
  )
}
