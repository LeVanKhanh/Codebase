import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/apiError'
import { chooseLanguage } from '@/shared/language/language'
import { isVietnamese } from '@/shared/language/testing'
import ErrorAlert from './ErrorAlert.vue'

const ENGLISH = 'The reason in the English of the API.'
const textOf = (error: Error) => mount(ErrorAlert, { props: { error } }).text()

/** What the API sends with some refusals about stock, and with no other one. */
const diagnostic = { data: { lines: [{ sku: 'CAPPU', requestedQuantity: 4, availableQuantity: 3 }], sku: 'CAPPU', availableQuantity: 3 } }
const withDiagnostic = ['ORDER_STOCK_INSUFFICIENT', 'PRODUCT_ADJUSTMENT_EXCEEDS_STOCK']

describe('a refusal in Vietnamese', () => {
  beforeEach(() => chooseLanguage('vi'))
  afterEach(() => chooseLanguage('en'))

  // Every code in the table under Output of site-language-specs.md.
  it.each([
    [422, 'CUSTOMER_EMAIL_MISSING'],
    [422, 'CUSTOMER_ALREADY_REGISTERED'],
    [409, 'CONCURRENCY_CONFLICT'],
    [404, 'CUSTOMER_NOT_REGISTERED'],
    [404, 'PRODUCT_NOT_FOUND'],
    [422, 'ORDER_STOCK_INSUFFICIENT'],
    [422, 'PRODUCT_STOCK_INSUFFICIENT'],
    [422, 'ORDER_CURRENCY_NOT_SUPPORTED'],
    [502, 'EXTERNAL_SERVICE_FAILED'],
    [404, 'ORDER_NOT_FOUND'],
    [422, 'ORDER_NOT_ELIGIBLE'],
    [422, 'PRODUCT_ADJUSTMENT_EXCEEDS_STOCK'],
    [422, 'PRODUCT_STOCK_TOO_HIGH'],
  ])('LNG_ANY_SIT_IN_002: %i %s has its text', (status, code) => {
    const error = new ApiError(status, 'Validation Failure', ENGLISH, code, undefined, withDiagnostic.includes(code) ? diagnostic : undefined)
    const alert = mount(ErrorAlert, { props: { error } })
    const [heading, reason] = [alert.get('[data-slot="title"]').text(), alert.get('[data-slot="description"]').text()]
    expect(isVietnamese(heading)).toBe(true)
    expect(isVietnamese(reason)).toBe(true)
    expect(reason).not.toMatch(/[{}]/)
  })

  it.each(withDiagnostic)(
    'LANG:BR9: %s without the products and numbers keeps the text of the API, which names them',
    (code) => {
      expect(textOf(new ApiError(422, 'Validation Failure', ENGLISH, code))).toContain(ENGLISH)
    },
  )

  it('LANG:BR9: a code that no page knows keeps the text of the API', () => {
    expect(textOf(new ApiError(422, 'Validation Failure', ENGLISH, 'SOMETHING_NEW'))).toContain(ENGLISH)
  })
})

describe('no reason from the API', () => {
  it.each([
    [403, 'Not allowed'],
    [404, 'Not found'],
    [422, 'Not possible'],
  ])('LANG:BR11: a %i is called a refusal, without advice to try again later', (status, heading) => {
    const text = textOf(new ApiError(status, 'Request failed', ''))
    expect(text.startsWith(heading)).toBe(true)
    expect(text.length).toBeGreaterThan(heading.length)
    expect(text).not.toMatch(/again|later/i)
  })

  it('LANG:BR11: a 500 is a failure of the server, which may be over later', () => {
    expect(textOf(new ApiError(500, 'Request failed', ''))).toMatch(/try again later/i)
  })
})
