import { formatWeekday, weekdayIndex } from '../schedule/data'
import { leaveTypeLabel, type BidKind } from '../../tokens/bidding'
import { coversDay, formatSpan, timeBanks, type BidRequest } from './data'

/*
 * Alerts before a request or sign-up is saved (mock). They never block: the employee reads them, then goes on or
 * cancels. Turn-based bids show a short summary (`bidAlerts`), all-at-once bids one row per day (`signUpAlerts`).
 */

export type AlertLevel = 'error' | 'warning'

/** One alert on one day: the Sign-Up Alerts table */
export interface DayAlert {
  day: number
  level: AlertLevel
  name: string
  description: string
}

/** One line of the Alerts dialog */
export interface BidAlert {
  level: AlertLevel
  message: string
}

export const alertLevels: Record<AlertLevel, string> = { error: 'Error', warning: 'Warning' }

/** The coverage the mock checks leave against */
const COVERAGE = 'Night Watch Minimum'
/** Hours a leave day takes from the bank when it has no times */
const LEAVE_DAY_HOURS = 8
/** Dates listed in a summary before “and N more” */
const MAX_DATES = 5

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** Hours on one day: the time between start and end (past midnight wraps), or a full leave day */
const dayHours = (request: BidRequest) => {
  if (!request.startTime || !request.endTime || (request.startTime === '00:00' && request.endTime === '24:00')) return LEAVE_DAY_HOURS
  const span = minutes(request.endTime) - minutes(request.startTime)
  return (span <= 0 ? span + 24 * 60 : span) / 60
}

const daysOf = (request: BidRequest) => {
  const days: number[] = []
  for (let day = request.start; day <= request.end; day += 1) if (coversDay(request, day)) days.push(day)
  return days
}

const hours = (value: number) => `${value.toFixed(1)} hours`
const dateList = (days: number[]) => {
  const shown = days.slice(0, MAX_DATES).map((day) => formatSpan(day, day)).join(', ')
  return days.length > MAX_DATES ? `${shown} and ${days.length - MAX_DATES} more` : shown
}

/** Mock: coverage falls short on about one day in four, and always on a leave request's first day if on no other */
const shortOnCoverage = (days: number[]) => {
  const short = days.filter((day) => day % 4 === 1)
  return short.length ? short : days.slice(0, 1)
}

/** Leave: the bank runs out (after the other requests in the bid of the same type), and days with too few people on */
function leaveDayAlerts(request: BidRequest, others: BidRequest[]): DayAlert[] {
  const days = daysOf(request)
  const alerts: DayAlert[] = shortOnCoverage(days).map((day) => ({
    day, level: 'warning', name: 'Coverage', description: `Coverage “${COVERAGE}” does not meet required levels`,
  }))
  const bank = timeBanks.find((item) => item.type === request.type)
  if (bank) {
    const label = leaveTypeLabel(request.type)
    let balance = bank.hours - others
      .filter((item) => item.type === request.type && item.id !== request.id)
      .reduce((sum, item) => sum + daysOf(item).length * dayHours(item), 0)
    for (const day of days) {
      balance -= dayHours(request)
      if (balance < 0) alerts.push({ day, level: 'error', name: `${label} bank`, description: `${label} overdrawn (−${hours(-balance)})` })
    }
  }
  return alerts.sort((a, b) => a.day - b.day || (a.level === 'error' ? -1 : 1))
}

/** Shifts: overtime on every day (for the work period on weekdays), and too little rest before a night shift */
function shiftDayAlerts(request: BidRequest): DayAlert[] {
  const days = daysOf(request)
  const length = hours(dayHours(request))
  const alerts: DayAlert[] = days.map((day) => ({
    day, level: 'warning', name: 'Overtime', description: weekdayIndex(day) < 5 ? `Overtime (${length}) for the work period` : `Overtime (${length})`,
  }))
  if (request.startTime && minutes(request.startTime) >= 20 * 60 && days.length) {
    alerts.unshift({ day: days[0], level: 'warning', name: 'Minimum rest', description: 'Less than 10 hours off after your previous shift' })
  }
  return alerts
}

/** Every alert for a request or sign-up, one row per day, for the Sign-Up Alerts table */
export function signUpAlerts(request: BidRequest, others: BidRequest[], kind: BidKind): DayAlert[] {
  return kind === 'shift' ? shiftDayAlerts(request) : leaveDayAlerts(request, others)
}

/** The same alerts summed up, one line per kind of alert, for the Alerts dialog (turn-based) */
export function bidAlerts(request: BidRequest, others: BidRequest[], kind: BidKind): BidAlert[] {
  const days = signUpAlerts(request, others, kind)
  const of = (name: string) => days.filter((alert) => alert.name === name)
  const lines: BidAlert[] = []
  const overdrawn = days.filter((alert) => alert.level === 'error')
  if (overdrawn.length) lines.push({ level: 'error', message: `${overdrawn[overdrawn.length - 1].description}.` })
  const rest = of('Minimum rest')
  if (rest.length) lines.push({ level: 'warning', message: `Less than 10 hours off after your previous shift on ${formatWeekday(rest[0].day)}, ${dateList([rest[0].day])}.` })
  const overtime = of('Overtime')
  if (overtime.length) {
    const total = overtime.length * dayHours(request)
    lines.push({ level: 'warning', message: `Overtime (${hours(total)}) on ${overtime.length === 1 ? '1 day' : `${overtime.length} days`}: ${dateList(overtime.map((alert) => alert.day))}.` })
  }
  const coverage = of('Coverage')
  if (coverage.length) lines.push({ level: 'warning', message: `Coverage “${COVERAGE}” does not meet required levels on: ${dateList(coverage.map((alert) => alert.day))}.` })
  return lines
}
