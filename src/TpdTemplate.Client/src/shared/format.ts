export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount)
}

/** The API stores UTC. A value without an offset would be read as local time, so say it is UTC. */
export function formatDateTime(value: string): string {
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(value)
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(hasOffset ? value : `${value}Z`),
  )
}
