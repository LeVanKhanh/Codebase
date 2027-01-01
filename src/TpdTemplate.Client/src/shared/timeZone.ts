import { ref } from 'vue'

// Not kept in the browser: the next user has one of their own, or that of the device.
const chosen = ref<string>()

/** The one in which the site shows when something happened, or undefined for that of the device. */
export const chosenTimeZone = () => chosen.value

/** One that this browser does not know counts as that of the device. */
export function setTimeZone(name?: string): void {
  chosen.value = name !== undefined && isKnown(name) ? name : undefined
}

function isKnown(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name })
    return true
  } catch {
    return false
  }
}

/** The present distance of a time zone from Greenwich, such as "GMT+7". It can change with summer time. */
function distanceFromGreenwich(timeZone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(now)
  return parts.find(({ type }) => type === 'timeZoneName')!.value
}

/** Many browsers still list these under a name that the city has no more. All of them understand both. */
const namesOfToday: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Coral_Harbour': 'America/Atikokan',
  'America/Godthab': 'America/Nuuk',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
}

const nameOfToday = (name: string): string => namesOfToday[name] ?? name
/** "Asia / Ho Chi Minh" */
const readable = (name: string): string => name.replaceAll('/', ' / ').replaceAll('_', ' ')
/** By its name alone, for one that this browser does not know. */
export const readableTimeZone = (name: string): string => readable(nameOfToday(name))

export interface TimeZoneEntry {
  /** As this browser lists it. */
  value: string
  /** Region, city and distance: "Asia / Ho Chi Minh (GMT+7)". */
  label: string
  /** The earlier name of the city, for who looks for that. */
  formerly: string
}

/** Undefined for one that this browser does not know. */
export function describeTimeZone(name: string, now: Date): TimeZoneEntry | undefined {
  if (!isKnown(name)) return undefined
  return {
    value: name,
    label: `${readableTimeZone(name)} (${distanceFromGreenwich(name, now)})`,
    formerly: name === nameOfToday(name) ? '' : readable(name),
  }
}

/** Every time zone that this browser lists, by region and city. */
export function listTimeZones(now: Date): TimeZoneEntry[] {
  return Intl.supportedValuesOf('timeZone')
    .map((name) => describeTimeZone(name, now)!)
    .sort((a, b) => a.label.localeCompare(b.label, 'en'))
}

/** The entry for a name that another browser gave: both may call the same city differently. One that this browser knows, but does not list, gets its own. */
export function findTimeZone(entries: TimeZoneEntry[], name: string, now: Date): TimeZoneEntry | undefined {
  return entries.find(({ value }) => nameOfToday(value) === nameOfToday(name)) ?? describeTimeZone(name, now)
}
