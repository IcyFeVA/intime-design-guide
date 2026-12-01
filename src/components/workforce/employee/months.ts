import { dayOf, startOfWeek } from '../../schedule/data'

/* ------------------------------------------------------------------ */
/* Months for Employee View. A month is an index (year × 12 + month),  */
/* so stepping and comparing are plain arithmetic.                     */
/*                                                                     */
/* Weeks run Monday to Sunday, and a week belongs to the month its     */
/* Sunday is in. So a month's first week holds its 1st (where the      */
/* label goes) and the days after its last Sunday start the next.     */
/* ------------------------------------------------------------------ */

const toDate = (day: number) => new Date(day * 86_400_000)
const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' })
const monthShort = fmt({ month: 'short' })
const monthLong = fmt({ month: 'long' })

/** How many months load as you scroll, before Load earlier or Load more asks first */
export const AUTO_LOAD_MONTHS = 6

export const monthOf = (day: number) => { const d = toDate(day); return d.getUTCFullYear() * 12 + d.getUTCMonth() }
export const yearOf = (month: number) => Math.floor(month / 12)
export const firstDayOf = (month: number) => dayOf(yearOf(month), (month % 12) + 1, 1)
/** "Oct" */
export const monthName = (month: number) => monthShort.format(toDate(firstDayOf(month)))
/** "October 2025" */
export const monthTitle = (month: number) => `${monthLong.format(toDate(firstDayOf(month)))} ${yearOf(month)}`
/** "Oct 2025" */
export const monthLabel = (month: number) => `${monthName(month)} ${yearOf(month)}`
/** "Oct 2025 – Feb 2026", or one month */
export const monthSpan = (first: number, last: number) => (first === last ? monthLabel(first) : `${monthLabel(first)} – ${monthLabel(last)}`)

/** Days in a month */
export const monthDays = (month: number) => Array.from({ length: firstDayOf(month + 1) - firstDayOf(month) }, (_, index) => firstDayOf(month) + index)

/** The Mondays of a month's weeks: from the week that holds its 1st to the week that ends on its last Sunday */
export function monthWeeks(month: number): number[] {
  const first = startOfWeek(firstDayOf(month))
  const next = startOfWeek(firstDayOf(month + 1))
  const weeks: number[] = []
  for (let monday = first; monday < next; monday += 7) weeks.push(monday)
  return weeks
}

/** The week (its Monday) a day is shown in, and the month that week belongs to */
export const weekMonth = (day: number) => monthOf(startOfWeek(day) + 6)
