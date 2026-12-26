import { describe, expect, it } from 'vitest'
import type { LocationQuery } from 'vue-router'
import { wantedPage } from './wantedPage'

// SIGNIN:BR2, BR3
describe('wantedPage', () => {
  it('keeps a page of this site, with its filters', () => {
    expect(wantedPage({ query: { redirect: '/products?search=lamp&page=2#list' } })).toBe('/products?search=lamp&page=2#list')
  })

  it.each<[string, LocationQuery]>([
    ['another site', { redirect: 'https://example.org' }],
    ['another site without a protocol', { redirect: '//example.org' }],
    ['another site with a backslash', { redirect: '/\\example.org' }],
    ['a script', { redirect: 'javascript:alert(1)' }],
    ['nothing', { redirect: '' }],
    ['two pages', { redirect: ['/orders', '/cart'] }],
    ['no value', { redirect: null }],
    ['no page at all', {}],
  ])('is the start page for %s', (_, query) => {
    expect(wantedPage({ query })).toBe('/')
  })
})
