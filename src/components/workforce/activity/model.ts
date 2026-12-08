import { shiftCodeMap } from '../../../tokens/schedule'
import { segmentHours, type Chip } from '../../schedule/data'
import { allDayLeaveOver, dayKey, leaveCover, onLeaveChip, type Watch, type WorkforceMember } from '../data'
import { flattenDay, HEADER_ROW, type PanelContent, type PanelItem } from '../model'
import { dayWarnings } from '../warnings'
import { segmentDetails } from '../panel/options'
import type { CellRef } from '../useGridSelection'
import { demandAt, isClosed, needAt, staffingTargets } from './activities'

/* ------------------------------------------------------------------ */
/* Activity View's grid: activities and times (groups) › locations › lines */
/* ------------------------------------------------------------------ */

/** One person's assignment (block) in the grid, under the activity and location of its first working segment */
export interface ActivityCell {
  member: WorkforceMember
  /** The person's own watch */
  watch: Watch
  /** The day it belongs to: the column's own day, unless it's shown on another day (`Chip.displayOffset`) */
  day: number
  /** Which of the person's cells that day it is (index into `member.chips(day)`) */
  block: number
  chip: Chip
  /** As drawn: in the leave fill when the person is on all-day leave */
  shown: Chip
  /** Hours worked in it, without leave */
  hours: number
  /** The activity (its first working segment's code) */
  code: string
  /** Start and end of its working segments */
  span: { start: number; end: number }
  /** Its times aren't its group's: other times on a day with no demand, or extra segments making it longer */
  custom: boolean
  /** The day's warnings about it, joined */
  warning: string | null
}

/** An activity at some times: its set times, or other times someone works it at (`code@start-end`) */
export interface ActivityGroup {
  /** `code` for the set times, `code@start-end` for others: what `collapsed` holds */
  id: string
  code: string
  start: number
  end: number
  /** Not the activity's set times (someone works it at others on a day with demand): no staffing target or demand, shows only while someone works it */
  custom: boolean
}

export type ActivityRow =
  | ({ kind: 'group'; key: string; expanded: boolean; locations: number; assignments: number; hours: number } & ActivityGroup)
  | ({
    kind: 'slot'; key: string; location: string; line: number
    /** How many lines the location has */
    lines: number
    /** The group's first line: it carries the activity's name */
    first: boolean
    cells: (ActivityCell | null)[]
    /** Per day: this line is one of the people the location needs (an empty one is understaffed) */
    needed: boolean[]
    /** Per day: the location is closed for the activity, so an empty cell is disabled */
    closed: boolean[]
  } & ActivityGroup)
  | {
    kind: 'total'; key: string; code: string
    /** Per day, the hours worked */
    hours: number[]
    /** Per day, the hours the activity needs worked (`demandAt`): 0 for none, always for other times */
    demand: number[]
  }

/** A location and day with fewer people than it needs */
export interface ActivityAlert {
  code: string
  location: string
  day: number
  have: number
  need: number
}

/** An empty cell: a place to assign someone to */
export interface ActivitySlot {
  key: string
  day: number
  code: string
  /** The times of its group: what the new assignment starts with */
  start: number
  end: number
  location: string
  /** One of the people the location needs that day */
  needed: boolean
}

export interface ActivityModel {
  rows: ActivityRow[]
  rowKeys: string[]
  navRows: string[]
  byKey: Map<string, ActivityRow>
  days: number[]
  rowGroup: (row: string) => readonly string[]
  isSelectable: (row: string, day: number) => boolean
  fallbackRow: (row: string) => string | null
  alerts: ActivityAlert[]
  cellAt: (row: string, day: number) => ActivityCell | null
  /** Where a person's assignment is on a day: the cell of block `block`, or of the first block that `match`es */
  find: (member: string, day: number, match?: (chip: Chip, block: number) => boolean) => CellRef | null
}

export interface ActivityModelInput {
  watches: Watch[]
  days: number[]
  /** The activities (shift codes) to show, in order: what the Activity picker's entry holds */
  codes: string[]
  /** Collapsed groups (`ActivityGroup.id`) */
  collapsed: ReadonlySet<string>
}

const slotKey = (group: string, location: string, line: number) => `as:${group}:${location}:${line}`
/**
 * The group an assignment shows in: its activity at the set times, or (on a day the activity has demand) at the times
 * of its first working segment, out of the demand. With no demand that day it stays put and shows its own times.
 */
const groupId = (code: string, day: number, start: number, end: number) => {
  const set = shiftCodeMap[code]
  return (start === set.start && end === set.end) || demandAt(code, day) === 0 ? code : `${code}@${start}-${end}`
}
const isLeaveCode = (code: string) => shiftCodeMap[code]?.kind === 'leave'
export const NO_LOCATION = 'No location'

/**
 * Each person's assignments, by activity, times and location, for `codes`. An assignment (a block of touching segments, one grid
 * cell in Work Scheduling) belongs to the activity, times and location of its first working segment; segments added to it
 * show in the same cell. Each activity's set times come first. On days the activity has demand (`demandAt`), other times
 * someone works it at take the assignment out of the demand, to a group of their own below it, with no staffing target or
 * demand, while anyone works them; on days without demand it stays and shows its times. Leave alone (no activity) isn't an assignment. Locations with a staffing target always show, with as
 * many lines as they need, or more when more people are there. People fill the lines in watch order. On days a
 * location is closed for the activity, its empty cells are disabled.
 */
export function buildActivityModel({ watches, days, codes, collapsed }: ActivityModelInput): ActivityModel {
  /** group id → location → per day, the cells */
  const found = new Map<string, Map<string, ActivityCell[][]>>(codes.map((code) => [code, new Map()]))
  /** code → its groups at other times than the set ones */
  const others = new Map<string, Map<string, ActivityGroup>>()
  const members = watches.flatMap((watch) => watch.members.map((member) => ({ member, watch })))

  const dayIndex = new Map(days.map((day, index) => [day, index]))
  /** group id and location → per day, how many people work there and their hours (where a cell shows doesn't change them) */
  const counts = new Map<string, { people: number[]; hours: number[] }>()
  const countsOf = (group: string, location: string) => counts.get(`${group}\n${location}`) ?? { people: days.map(() => 0), hours: days.map(() => 0) }
  // The days just outside the range too: a cell can show on the next or previous day (`displayOffset`)
  const sourceDays = days.length ? [days[0] - 1, ...days, days[days.length - 1] + 1] : []
  for (const { member, watch } of members) {
    sourceDays.forEach((day) => {
      const ownIndex = dayIndex.get(day)
      const chips = member.chips(day)
      if (!chips.length) return
      const items = flattenDay(chips)
      const cover = leaveCover(items.map((item) => item.segment))
      const leave = allDayLeaveOver(chips)
      const warnings = dayWarnings(member, day)
      chips.forEach((chip, block) => {
        const index = dayIndex.get(day + (chip.displayOffset ?? 0))
        // Neither shown nor counted in the range
        if (index === undefined && ownIndex === undefined) return
        const own = items.map((item, at) => ({ ...item, at })).filter((item) => item.from === block)
        const base = own.find((item) => !isLeaveCode(item.segment.code))
        if (!base || !found.has(base.segment.code)) return
        const code = base.segment.code
        const times = segmentHours(base.segment)
        const group = groupId(code, day, times.start, times.end)
        if (group !== code && !found.has(group)) {
          found.set(group, new Map())
          others.set(code, (others.get(code) ?? new Map()).set(group, { id: group, code, start: times.start, end: times.end, custom: true }))
        }
        const shownTimes = group === code ? shiftCodeMap[code] : times
        const byLocation = found.get(group)!
        const unit = chip.outOfUnit ? chip.unit ?? watch.unit : watch.unit
        const location = segmentDetails(base.segment, unit, `${dayKey(member.id, day)}:${base.segment.id}`).location ?? NO_LOCATION
        const working = own.filter((item) => !isLeaveCode(item.segment.code)).map((item) => segmentHours(item.segment))
        const start = Math.min(...working.map((hours) => hours.start))
        const end = Math.max(...working.map((hours) => hours.end))
        const titles = warnings.filter((warning) => warning.blocks.includes(block)).map((warning) => warning.title)
        const hours = own.reduce((sum, item) => sum + cover[item.at].worked, 0)
        if (ownIndex !== undefined) {
          const count = countsOf(group, location)
          count.people[ownIndex] += 1
          count.hours[ownIndex] += hours
          counts.set(`${group}\n${location}`, count)
        }
        const perDay = byLocation.get(location) ?? days.map(() => [])
        byLocation.set(location, perDay)
        if (index === undefined) return
        perDay[index].push({
          member,
          watch,
          day,
          block,
          chip,
          shown: leave ? onLeaveChip(chip, leave) : chip,
          hours,
          code,
          span: { start, end },
          custom: start !== shownTimes.start || end !== shownTimes.end,
          warning: titles.length ? titles.join('; ') : null,
        })
      })
    })
  }

  const rows: ActivityRow[] = []
  const alerts: ActivityAlert[] = []
  // Each activity at its set times, then at the other times people work it, earliest first
  const groups = codes.flatMap((code): ActivityGroup[] => {
    const set = shiftCodeMap[code]
    const extra = [...(others.get(code)?.values() ?? [])].sort((a, b) => a.start - b.start || a.end - b.end)
    return [{ id: code, code, start: set.start, end: set.end, custom: false }, ...extra]
  })
  for (const group of groups) {
    const { id, code } = group
    const byLocation = found.get(id)!
    // Staffing targets are for the set times: other times show the locations people work at
    const targets = group.custom ? [] : (staffingTargets[code] ?? []).map((target) => target.location)
    const rest = [...byLocation.keys()].filter((location) => !targets.includes(location)).sort((a, b) => a.localeCompare(b))
    const locations = [...targets, ...rest]
    if (!locations.length) continue

    const cellsOf = (location: string) => byLocation.get(location) ?? days.map(() => [])
    // Totals count each assignment on its own day, wherever it shows
    const hoursByDay = days.map((_, index) => locations.reduce((sum, location) => sum + countsOf(id, location).hours[index], 0))
    const expanded = !collapsed.has(id)
    rows.push({
      kind: 'group', key: `ag:${id}`, ...group, expanded, locations: locations.length,
      assignments: locations.reduce((sum, location) => sum + countsOf(id, location).people.reduce((total, people) => total + people, 0), 0),
      hours: hoursByDay.reduce((sum, hours) => sum + hours, 0),
    })
    let first = true
    for (const location of locations) {
      const perDay = cellsOf(location)
      const needs = days.map((day) => (group.custom ? 0 : needAt(code, location, day)))
      const closed = days.map((day) => isClosed(code, location, day))
      const have = countsOf(id, location).people
      days.forEach((day, index) => {
        if (have[index] < needs[index]) alerts.push({ code, location, day, have: have[index], need: needs[index] })
      })
      if (!expanded) continue
      const lines = Math.max(1, ...needs, ...perDay.map((cells) => cells.length))
      for (let line = 0; line < lines; line += 1) {
        rows.push({
          kind: 'slot', key: slotKey(id, location, line), ...group, location, line, lines, first,
          cells: perDay.map((cells) => cells[line] ?? null),
          needed: needs.map((need) => line < need),
          closed,
        })
        first = false
      }
    }
    if (expanded) {
      rows.push({ kind: 'total', key: `at:${id}`, code, hours: hoursByDay, demand: days.map((day) => (group.custom ? 0 : demandAt(code, day))) })
    }
  }

  const byKey = new Map(rows.map((row) => [row.key, row]))
  const lineGroups = new Map<string, string[]>()
  for (const row of rows) {
    if (row.kind !== 'slot') continue
    const id = `${row.id}:${row.location}`
    lineGroups.set(id, [...(lineGroups.get(id) ?? []), row.key])
  }
  const cellAt = (key: string, day: number) => {
    const row = byKey.get(key)
    const index = dayIndex.get(day)
    return row?.kind === 'slot' && index !== undefined ? row.cells[index] : null
  }

  return {
    rows,
    rowKeys: rows.map((row) => row.key),
    navRows: [HEADER_ROW, ...rows.map((row) => row.key)],
    byKey,
    days,
    alerts,
    rowGroup: (key) => {
      const row = byKey.get(key)
      return row?.kind === 'slot' ? lineGroups.get(`${row.id}:${row.location}`)! : [key]
    },
    // A closed day's empty cells can't be selected: there is nothing to assign there
    isSelectable: (key, day) => {
      const row = byKey.get(key)
      const index = dayIndex.get(day)
      return row?.kind === 'slot' && index !== undefined && (!row.closed[index] || row.cells[index] !== null)
    },
    // A line that is gone (fewer people there now) falls back to the location's first line
    fallbackRow: (key) => (/^as:.+:[1-9]\d*$/.test(key) ? key.replace(/:\d+$/, ':0') : null),
    cellAt,
    // Where the cell shows: its own day, or the next or previous one (`displayOffset`)
    find: (member, day, match) => {
      for (const row of rows) {
        if (row.kind !== 'slot') continue
        const index = row.cells.findIndex((cell) => cell?.day === day && cell.member.id === member && (!match || match(cell.chip, cell.block)))
        if (index >= 0) return { row: row.key, day: days[index] }
      }
      return null
    },
  }
}

/** What the details panel edits for the selected cells: filled ones are the person's day; empty ones are slots */
export function activityPanel(model: ActivityModel, cells: CellRef[]): { content: PanelContent; slots: ActivitySlot[] } {
  const items: PanelItem[] = []
  const slots: ActivitySlot[] = []
  for (const { row: key, day } of cells) {
    const row = model.byKey.get(key)
    if (row?.kind !== 'slot') continue
    const index = model.days.indexOf(day)
    const cell = row.cells[index]
    if (!cell) {
      slots.push({ key: `${key}@${day}`, day, code: row.code, start: row.start, end: row.end, location: row.location, needed: row.needed[index] })
      continue
    }
    // A cell shown on another day edits the day it belongs to
    const { member, watch, block, chip, day: owner } = cell
    items.push({ kind: 'day', key: `${key}@${day}`, day: owner, member, watch, blocks: member.chips(owner), line: block, chip, held: member.dayAttachments(owner) })
  }
  const content: PanelContent = items.length === 0 ? { mode: 'none' } : items.length === 1 ? { ...items[0], mode: 'single' } : { mode: 'bulk', items }
  return { content, slots }
}
