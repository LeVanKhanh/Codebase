import { expect, it } from 'vitest'
import { parseFilters } from './filters'

it('reads the filters from the URL', () => {
  expect(parseFilters({ search: 'key', categoryId: '2', page: '3' })).toEqual({ search: 'key', categoryId: 2, page: 3 })
})

it('replaces values that make no sense with the defaults', () => {
  expect(parseFilters({ search: ['a', 'b'], categoryId: 'x', page: '-1' })).toMatchObject({
    search: undefined,
    categoryId: undefined,
    page: 1,
  })
})
