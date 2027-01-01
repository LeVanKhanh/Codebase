import { afterEach, describe, expect, it } from 'vitest'
import { chosenTimeZone, findTimeZone, listTimeZones, setTimeZone } from './timeZone'

const winter = new Date('2027-01-01T00:00:00Z')
const entries = listTimeZones(winter)
afterEach(() => setTimeZone())

describe('the list', () => {
  it('MYSET:BR7: has every time zone that the browser knows, once', () => {
    expect(entries.map(({ value }) => value).sort()).toEqual([...Intl.supportedValuesOf('timeZone')].sort())
    expect(new Set(entries.map(({ label }) => label)).size).toBe(entries.length)
  })

  it('MYSET:BR7: has the names that the cities have today', () => {
    const labels = entries.map(({ label }) => label)
    expect(labels).toEqual(expect.arrayContaining(['Asia / Ho Chi Minh (GMT+7)', 'Asia / Kolkata (GMT+5:30)', 'Europe / Kyiv (GMT+2)', 'America / Argentina / Salta (GMT-3)']))
    expect(labels.join()).not.toMatch(/Saigon|Calcutta|Kiev|Rangoon|Katmandu/)
  })

  it('MYSET:BR7: has the distance of the moment', () => {
    const inSummer = listTimeZones(new Date('2027-07-01T00:00:00Z'))
    // Browsers write no distance as "GMT" or as "GMT+0".
    expect(entries.find(({ value }) => value === 'Europe/London')!.label).toMatch(/^Europe \/ London \(GMT(\+0)?\)$/)
    expect(inSummer.map(({ label }) => label)).toContain('Europe / London (GMT+1)')
  })
})

describe('a name from an account', () => {
  it.each([
    ['Asia/Ho_Chi_Minh', 'Asia / Ho Chi Minh (GMT+7)'],
    ['Asia/Saigon', 'Asia / Ho Chi Minh (GMT+7)'],
    ['Etc/GMT-3', 'Etc / GMT-3 (GMT+3)'],
    ['Mars/Base', undefined],
  ])('MYSET:BR3: %s is %s', (name, label) => {
    expect(findTimeZone(entries, name, winter)?.label).toBe(label)
  })

  it('FOLLOW:BR7: counts as that of the device when the browser does not know it', () => {
    setTimeZone('Asia/Tokyo')
    expect(chosenTimeZone()).toBe('Asia/Tokyo')
    setTimeZone('Mars/Base')
    expect(chosenTimeZone()).toBeUndefined()
  })
})
