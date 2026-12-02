import { MOCK_TODAY, PERIOD_DAYS, chipParts, periodStartOf, segmentHours, segmentKind, startOfWeek, type Chip } from '../schedule/data'
import { allMembers, findWatch, ownSpans, spanHours, type WorkforceMember, type WorkforceSegment } from './data'
import { WEEKLY_HOURS_CAP, workedHours } from './warnings'

/* ------------------------------------------------------------------ */
/* A person's hours: the employee row's Hours card and Hours summary.  */
/* ------------------------------------------------------------------ */

export interface HoursTotals {
  /** First and last day */
  from: number
  to: number
  /** Everything on the schedule: working hours plus leave */
  scheduled: number
  /** Hours actually worked or taken, up to yesterday (actual times where set). Null before the period starts. */
  actual: number | null
  /** Working hours, minus any leave over them (as the weekly hours cap counts them) */
  worked: number
  /** Working hours that aren't overtime */
  regular: number
  /** Leave hours. A whole day of leave counts as the person's watch length (e.g. 10h). */
  leave: number
  /** The overtime part of the working hours: whole overtime assignments and the end of partly-overtime ones */
  overtime: number
  /** Working hours between 18:00 and 06:00, paid with a night differential */
  differential: number
  /** Extra patrol (ExP) hours */
  extra: number
  /** Hours put in a time bank instead of being paid */
  banked: number
  /** Hours on standby or on call */
  standby: number
  /** Unpaid hours */
  unpaid: number
}

export type HoursRow = Exclude<keyof HoursTotals, 'from' | 'to' | 'worked'>

/** The Hours summary's rows, in order. `short`: also in the Hours card. */
export const hoursRows: { key: HoursRow; label: string; short?: boolean }[] = [
  { key: 'scheduled', label: 'Scheduled', short: true },
  { key: 'actual', label: 'Actual', short: true },
  { key: 'regular', label: 'Regular', short: true },
  { key: 'leave', label: 'Leave', short: true },
  { key: 'overtime', label: 'Overtime', short: true },
  { key: 'differential', label: 'Differential', short: true },
  { key: 'extra', label: 'Extra' },
  { key: 'banked', label: 'Banked' },
  { key: 'standby', label: 'Standby' },
  { key: 'unpaid', label: 'Unpaid' },
]

export interface BankBalance {
  bank: string
  /** Balance at the end of each period in `HoursSummary.periods` */
  balances: number[]
}

export interface HoursSummary {
  /** Last, this and next schedule period */
  periods: [HoursTotals, HoursTotals, HoursTotals]
  /** The week (Monday to Sunday) that holds the day, for the weekly cap */
  week: HoursTotals
  cap: number
  workGroup: string
  periodDays: number
  banks: BankBalance[]
}

const overlap = (start: number, end: number, from: number, to: number) => Math.max(0, Math.min(end, to) - Math.max(start, from))
/** Hours of a span (end past 24 = next day) between 18:00 and 06:00 */
const nightHours = (start: number, end: number) => overlap(start, end, 0, 6) + overlap(start, end, 18, 30) + overlap(start, end, 42, 48)

const isWork = (segment: WorkforceSegment) => segmentKind(segment) !== 'leave' && !segment.cancelled

function totals(member: WorkforceMember, from: number, days: number): HoursTotals {
  const leaveDay = findWatch(member.watch).end - findWatch(member.watch).start
  const result: HoursTotals = {
    from, to: from + days - 1, scheduled: 0, actual: from < MOCK_TODAY ? 0 : null, worked: 0, regular: 0,
    leave: 0, overtime: 0, differential: 0, extra: 0, banked: 0, standby: 0, unpaid: 0,
  }
  for (let day = from; day < from + days; day += 1) {
    const chips: Chip[] = member.chips(day)
    const worked = workedHours(chips)
    let leave = 0
    let actualWork = 0
    result.worked += worked
    for (const part of chips.flatMap(chipParts)) {
      if (part.overtime && !part.cancelled) result.overtime += part.end - part.start
    }
    const segments = chips.flatMap((chip) => chip.segments) as WorkforceSegment[]
    /* A nested segment takes its part of the outer one's time, so each hour counts once */
    const own = ownSpans(segments)
    for (const [index, segment] of segments.entries()) {
      const { start, end } = segmentHours(segment)
      if (segmentKind(segment) === 'leave') {
        leave += end - start >= 24 ? leaveDay : end - start
        continue
      }
      if (!isWork(segment)) continue
      const hours = spanHours(own[index])
      const actual = segment.details?.actual
      actualWork += actual ? actual.end - actual.start : hours
      result.differential += own[index].reduce((sum, span) => sum + nightHours(span.start, span.end), 0)
      if (segment.code === 'ExP') result.extra += hours
      if (segment.details?.bank) result.banked += segment.details.bank.amount
      const modifier = segment.details?.modifier
      if (modifier === 'Standby' || modifier === 'On call') result.standby += hours
      if (modifier === 'Unpaid time') result.unpaid += hours
    }
    result.leave += leave
    if (result.actual !== null && day < MOCK_TODAY) result.actual += actualWork + leave
  }
  result.scheduled = result.worked + result.leave
  result.regular = Math.max(0, result.worked - result.overtime)
  return result
}

/** Leave hours of one code (Sick, PTO, Vac) in a period, for the leave banks */
function leaveOf(member: WorkforceMember, code: string, from: number, days: number) {
  const leaveDay = findWatch(member.watch).end - findWatch(member.watch).start
  let total = 0
  for (let day = from; day < from + days; day += 1) {
    for (const segment of member.chips(day).flatMap((chip) => chip.segments)) {
      if (segment.code !== code) continue
      const { start, end } = segmentHours(segment)
      total += end - start >= 24 ? leaveDay : end - start
    }
  }
  return total
}

/** Banked hours into one bank in a period */
function bankedInto(member: WorkforceMember, bank: string, from: number, days: number) {
  let total = 0
  for (let day = from; day < from + days; day += 1) {
    for (const segment of member.chips(day).flatMap((chip) => chip.segments) as WorkforceSegment[]) {
      if (segment.details?.bank?.bank === bank) total += segment.details.bank.amount
    }
  }
  return total
}

/**
 * Time bank balances at the end of each period (mock starting balances, different for each person but the same
 * every time). Banked hours add to Overtime, Comp Time and Holiday; sick leave, PTO and vacation take from their banks.
 */
function balances(member: WorkforceMember, starts: number[]): BankBalance[] {
  const index = Math.max(0, allMembers.findIndex((item) => item.id === member.id))
  const banks: { bank: string; start: number; change: (from: number) => number }[] = [
    { bank: 'Comp Time', start: 8 + ((index * 11) % 53), change: (from) => bankedInto(member, 'Comp Time', from, PERIOD_DAYS) },
    { bank: 'Overtime', start: 4 + ((index * 7) % 37) + (index % 3 === 0 ? 0.5 : 0), change: (from) => bankedInto(member, 'Overtime', from, PERIOD_DAYS) },
    { bank: 'Holiday', start: [0, 8, 16, 24][index % 4], change: (from) => bankedInto(member, 'Holiday', from, PERIOD_DAYS) },
    { bank: 'Paid time off', start: 16 + ((index * 5) % 24), change: (from) => -leaveOf(member, 'PTO', from, PERIOD_DAYS) },
    { bank: 'Sick time', start: ((index * 13) % 90) - 20, change: (from) => -leaveOf(member, 'Sick', from, PERIOD_DAYS) },
    { bank: 'Vacation', start: 40 + ((index * 17) % 120), change: (from) => -leaveOf(member, 'Vac', from, PERIOD_DAYS) },
  ]
  return banks.map(({ bank, start, change }) => {
    let balance = start
    return { bank, balances: starts.map((from) => (balance += change(from))) }
  })
}

/** Hours in the last, this and next schedule period around `day`, its week, and the time banks */
export function hoursSummary(member: WorkforceMember, day: number): HoursSummary {
  const current = periodStartOf(day)
  const starts = [current - PERIOD_DAYS, current, current + PERIOD_DAYS]
  const [last, now, next] = starts.map((from) => totals(member, from, PERIOD_DAYS))
  return {
    periods: [last, now, next],
    week: totals(member, startOfWeek(day), 7),
    cap: WEEKLY_HOURS_CAP,
    workGroup: `Full time, ${findWatch(member.watch).end - findWatch(member.watch).start}-hour shifts`,
    periodDays: PERIOD_DAYS,
    banks: balances(member, starts),
  }
}
