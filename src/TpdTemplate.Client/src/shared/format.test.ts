import { expect, it } from 'vitest'
import { formatDateTime, formatMoney } from './format'

it('formats money in its own currency', () => {
  expect(formatMoney(49.9, 'EUR')).toBe('€49.90')
})

it('reads a date without an offset as UTC', () => {
  expect(formatDateTime('2026-01-02T03:04:05')).toBe(formatDateTime('2026-01-02T03:04:05Z'))
})
