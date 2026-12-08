import { formatHour, segmentHours, segmentKind, type Chip, type Segment } from '../schedule/data'
import {
  allDayLeaveOver, byStart, daysUnder, formatLongDay, isAllDayLeave, onLeaveChip, openShifts, sortWorkforce, withReminder, type OpenShift, type OpenShiftEdit, type Watch, type WatchId, type WorkforceMember, type WorkforceSegment,
  type WorkforceSort,
} from './data'
import { dayWarnings } from './warnings'
import { attachmentCount, attachmentsOf, mergeAttachments, type Attachments, type WorkforceChip } from './attachments'
import type { CoverageAlert } from './CoverageAlerts'

/* ------------------------------------------------------------------ */
/* Grid model: the rendered rows, worked out once per structure change */
/* (range, date, collapse, sort, filter), never per selection change.  */
/* ------------------------------------------------------------------ */

export type StaffingMetric = 'bodies' | 'supervisors' | 'hours' | 'timeOfDay'

export const staffingMetrics: { key: StaffingMetric; label: string }[] = [
  { key: 'bodies', label: 'Bodies' },
  { key: 'supervisors', label: 'Supervisors' },
  { key: 'hours', label: 'Hours' },
  { key: 'timeOfDay', label: 'Time of day' },
]

export type EmployeeFilter = 'all' | 'scheduled' | 'supervisors'

export interface UnderAlert {
  watch: Watch
  day: number
  have: number
  need: number
}

export type GridRow =
  | { kind: 'open'; key: string; line: number; lines: number; cells: (OpenShift | null)[] }
  | { kind: 'group'; key: string; watch: Watch; expanded: boolean; count: number }
  | { kind: 'staffing-toggle'; key: string; watch: Watch; expanded: boolean; daysUnder: number }
  | { kind: 'staffing'; key: string; watch: Watch; metric: StaffingMetric }
  | {
    kind: 'member'; key: string; watch: Watch; member: WorkforceMember; line: number; overflow: boolean; cells: (Chip | null)[]
    /**
     * Per day (column): where this line's cell comes from, the person's day and which of their cells on it (index into
     * `member.chips(day)`), or null when blank. Usually the column's own day; a cell shown on another day
     * (`Chip.displayOffset`) comes from the day before or after.
     */
    from: (CellSource | null)[]
    /** What the grid draws per day: `cells`, in the leave fill on a day with all-day leave (`onLeaveChip`) */
    shown: (Chip | null)[]
    /** Per day: an empty day's tasks and note (first line only), or null when there are none */
    held: (Attachments | null)[]
    /** Per day: the warnings about this line's cell (see `dayWarnings`), joined for its label, or null */
    warnings: (string | null)[]
    /**
     * Set on a row for someone from another watch who works for this one (out of unit) in the range: `home` is their
     * own watch. Only those cells show (`from`), as ordinary assignments here; the name is striped.
     */
    guest?: { home: Watch }
  }

/** A person's cell: the day it belongs to and its index in `member.chips(day)` */
export interface CellSource {
  day: number
  block: number
}

/** Work Scheduling's Coverage alerts: each watch-day below its minimum */
export const watchAlerts = (alerts: UnderAlert[]): CoverageAlert[] => alerts.map(({ watch, day, have, need }) => ({
  key: `${watch.id}@${day}`, title: `${watch.title} · ${formatLongDay(day)}`, have, need,
}))

/** Key of the date row in the selection hook: its cells select a day, the corner selects everything */
export const HEADER_ROW = 'head'

export interface GridModel {
  rows: GridRow[]
  /** Row keys in render order */
  rowKeys: string[]
  /** `HEADER_ROW` then `rowKeys`: every row the keyboard can reach, for the selection hook */
  navRows: string[]
  /** All lines of a person (or all open shift lines): what a click on a row header selects */
  rowGroup: (row: string) => readonly string[]
  byKey: Map<string, GridRow>
  days: number[]
  /** Open and live shifts in the range */
  openCount: number
  /** Watch-days below the bodies target in the range */
  underCount: number
  /** Each watch-day below the bodies target, by watch then day: the Understaffed menu */
  underAlerts: UnderAlert[]
  isSelectable: (row: string, day: number) => boolean
  /** A person's extra line falls back to their first line, e.g. when an edit removes the line */
  fallbackRow: (row: string) => string | null
  /**
   * Where the grid shows one of a person's cells (in their own rows, not a guest row): the first of their cells on
   * `day` that `match` accepts. Null when none, or when it's shown outside the range.
   */
  locate: (member: string, day: number, match: (chip: Chip, block: number) => boolean) => { row: string; day: number } | null
}

export interface GridModelInput {
  watches: Watch[]
  days: number[]
  collapsed: ReadonlySet<WatchId>
  staffingCollapsed: ReadonlySet<WatchId>
  sort: WorkforceSort
  direction: 'asc' | 'desc'
  filter: EmployeeFilter
  /** Open shifts changed in the panel */
  openEdits?: ReadonlyMap<string, OpenShiftEdit>
}

export const memberRowKey = (memberId: string, line: number) => `m:${memberId}:${line}`
const guestRowKey = (watch: WatchId, memberId: string, line: number) => `g:${watch}:${memberId}:${line}`
/** A person's extra line falls back to their first; a guest row (gone once the cell is back in its unit) to their own row */
const fallbackRow = (row: string) => {
  const guest = /^g:[^:]+:(.+):\d+$/.exec(row)
  if (guest) return memberRowKey(guest[1], 0)
  return /^m:.+:[1-9]\d*$/.test(row) ? row.replace(/:\d+$/, ':0') : null
}

type MemberRow = Extract<GridRow, { kind: 'member' }>

/**
 * Which of the person's cells on the column's own day a member row shows there, for assigning or pasting into it:
 * -1 when it's blank or shows a cell from another day (that one stays; the new one is added to the column's day).
 */
export const ownBlockAt = (row: MemberRow, index: number, day: number) => {
  const source = row.from[index]
  return source && source.day === day ? source.block : -1
}

/**
 * Per day, a person's cells that `include` keeps, laid out where they show: the cells shown there from the day before
 * (`displayOffset` 1), the day's own, then those from the day after (-1). Days just outside the range count too.
 */
function shownCells(member: WorkforceMember, days: number[], include: (chip: Chip) => boolean = () => true): CellSource[][] {
  const cache = new Map<number, Chip[]>()
  const chipsOn = (day: number) => {
    if (!cache.has(day)) cache.set(day, member.chips(day))
    return cache.get(day)!
  }
  const from = (source: number, shownOn: number) => chipsOn(source).flatMap((chip, block) =>
    include(chip) && (chip.displayOffset ?? 0) === shownOn - source ? [{ day: source, block }] : [])
  return days.map((day) => [...from(day - 1, day), ...from(day, day), ...from(day + 1, day)])
}

/** A cell as a guest row shows it: an ordinary assignment of this unit (the name carries the stripes) */
const asGuest = (chip: Chip): Chip => {
  const next = { ...chip }
  delete next.outOfUnit
  delete next.unit
  return next
}

/** A person's days, warnings and all-day leave by day, worked out once each: what a member row's cells need */
function sourceLookup(member: WorkforceMember) {
  const chipsCache = new Map<number, Chip[]>()
  const warningsCache = new Map<number, ReturnType<typeof dayWarnings>>()
  const chips = (day: number) => {
    if (!chipsCache.has(day)) chipsCache.set(day, member.chips(day))
    return chipsCache.get(day)!
  }
  return {
    chips,
    /** As drawn: in the leave fill when the day has all-day leave */
    shown: (chip: Chip | null, source: CellSource | null) => {
      if (!chip || !source) return null
      const leave = allDayLeaveOver(chips(source.day))
      return leave ? onLeaveChip(chip, leave) : chip
    },
    /** The day's warnings about the cell, joined */
    warning: (source: CellSource | null) => {
      if (!source) return null
      if (!warningsCache.has(source.day)) warningsCache.set(source.day, dayWarnings(member, source.day))
      const titles = warningsCache.get(source.day)!.filter((warning) => warning.blocks.includes(source.block)).map((warning) => warning.title)
      return titles.length ? titles.join('; ') : null
    },
  }
}

export function buildGridModel({ watches, days, collapsed, staffingCollapsed, sort, direction, filter, openEdits }: GridModelInput): GridModel {
  const rows: GridRow[] = []

  const openByDay = days.map((day) => openShifts(day, openEdits))
  const openLines = Math.max(1, ...openByDay.map((shifts) => shifts.length))
  for (let line = 0; line < openLines; line += 1) {
    rows.push({ kind: 'open', key: `open:${line}`, line, lines: openLines, cells: openByDay.map((shifts) => shifts[line] ?? null) })
  }

  for (const watch of watches) {
    const members = sortWorkforce(watch.members, sort, direction).filter((member) =>
      filter === 'all' || (filter === 'supervisors' ? member.supervisor : days.some((day) => member.chips(day).length > 0)))
    // People from other watches who work for this one (out of unit) on a day in the range, with those cells per day
    const guests = watches.filter((other) => other.id !== watch.id).flatMap((home) => sortWorkforce(home.members, sort, direction).flatMap((member) => {
      const blocks = shownCells(member, days, (chip) => !!chip.outOfUnit && chip.unit === watch.unit && !chip.branch)
      return blocks.some((list) => list.length) ? [{ home, member, blocks }] : []
    }))
    const expanded = !collapsed.has(watch.id)
    rows.push({ kind: 'group', key: `group:${watch.id}`, watch, expanded, count: members.length + guests.length })
    if (!expanded) continue

    const staffingExpanded = !staffingCollapsed.has(watch.id)
    rows.push({ kind: 'staffing-toggle', key: `staffing:${watch.id}`, watch, expanded: staffingExpanded, daysUnder: daysUnder(watch, days) })
    if (staffingExpanded) {
      for (const { key } of staffingMetrics) rows.push({ kind: 'staffing', key: `staffing:${watch.id}:${key}`, watch, metric: key })
    }

    for (const member of members) {
      const blocks = shownCells(member, days)
      const lines = Math.max(1, ...blocks.map((list) => list.length))
      const look = sourceLookup(member)
      for (let line = 0; line < lines; line += 1) {
        const from = blocks.map((list) => list[line] ?? null)
        const held = days.map((day, index) => {
          if (line > 0 || blocks[index].length || look.chips(day).length) return null
          const attachments = member.dayAttachments(day)
          return attachmentCount(attachments) ? attachments : null
        })
        const cells = from.map((source) => (source ? look.chips(source.day)[source.block] : null))
        const shown = cells.map((chip, index) => look.shown(chip, from[index]))
        rows.push({
          kind: 'member', key: memberRowKey(member.id, line), watch, member, line, overflow: line > 0, cells, from, shown, held,
          warnings: from.map(look.warning),
        })
      }
    }

    for (const { home, member, blocks } of guests) {
      const lines = Math.max(...blocks.map((list) => list.length))
      const look = sourceLookup(member)
      for (let line = 0; line < lines; line += 1) {
        const from = blocks.map((list) => list[line] ?? null)
        const cells = from.map((source) => (source ? look.chips(source.day)[source.block] : null))
        const shown = cells.map((chip, index) => look.shown(chip && asGuest(chip), from[index]))
        rows.push({
          kind: 'member', key: guestRowKey(watch.id, member.id, line), watch, member, line, overflow: line > 0, cells, from, shown,
          held: days.map(() => null), warnings: from.map(look.warning), guest: { home },
        })
      }
    }
  }

  const underAlerts = watches.flatMap((watch) => days.flatMap((day) => {
    const { have, need } = watch.coverage(day).bodies
    return have < need ? [{ watch, day, have, need }] : []
  }))

  const byKey = new Map(rows.map((row) => [row.key, row]))
  const groups = new Map<string, string[]>()
  for (const row of rows) {
    const id = row.kind === 'member' ? (row.guest ? `g:${row.watch.id}:${row.member.id}` : `m:${row.member.id}`) : row.kind === 'open' ? 'open' : row.key
    groups.set(id, [...(groups.get(id) ?? []), row.key])
  }
  const groupOf = new Map<string, string[]>()
  for (const keys of groups.values()) for (const key of keys) groupOf.set(key, keys)
  const dayIndex = new Map(days.map((day, index) => [day, index]))

  const locate: GridModel['locate'] = (member, day, match) => {
    for (const row of rows) {
      if (row.kind !== 'member' || row.guest || row.member.id !== member) continue
      const index = row.from.findIndex((source, at) => source?.day === day && match(row.cells[at]!, source.block))
      if (index >= 0) return { row: row.key, day: days[index] }
    }
    return null
  }

  return {
    locate,
    rows,
    rowKeys: rows.map((row) => row.key),
    navRows: [HEADER_ROW, ...rows.map((row) => row.key)],
    rowGroup: (key) => groupOf.get(key) ?? [key],
    byKey,
    days,
    openCount: openByDay.reduce((sum, shifts) => sum + shifts.length, 0),
    underCount: underAlerts.length,
    underAlerts,
    fallbackRow,
    isSelectable: (key, day) => {
      const row = byKey.get(key)
      const index = dayIndex.get(day)
      if (!row || index === undefined) return false
      // A guest row shows only the cells worked for this unit: its empty days belong to the person's own row
      if (row.kind === 'member') return (row.line === 0 && !row.guest) || row.cells[index] !== null
      if (row.kind === 'open') return row.cells[index] !== null
      return false
    },
  }
}

/* ------------------------------------------------------------------ */
/* Blocks: segments that touch make one block, which is one grid cell. */
/* A segment that doesn't touch goes into a block (and line) of its own. */
/* ------------------------------------------------------------------ */

const isLeave = (segment: Segment) => segmentKind(segment) === 'leave'

/**
 * Groups a day's segments into blocks (indexes into `segments`, blocks by start). Segments that touch (one ends when
 * the next starts) or overlap make one block. An overlapping segment is nested in the one it overlaps and takes that
 * part of its time (`ownSpans`). Each block starts with its root (earliest, then longest); the other segments keep
 * their order in `segments`, so a manual order (`reorderSegments`) stays. A leave that overlaps a working segment
 * stays in its block (a partial leave). All-day leave is the root of the day's first block that `canHost` (not locked),
 * so it adds no line; the activities it takes precedence over stay where they are.
 */
export function groupBlocks(segments: Segment[], canHost: (index: number) => boolean = () => true): { blocks: number[][]; error?: string } {
  const hours = segments.map(segmentHours)
  const zero = segments.findIndex((_, index) => hours[index].end <= hours[index].start)
  if (zero >= 0) return { blocks: [], error: `Starts and ends at ${formatHour(hours[zero].start)}` }

  const working = segments.map((_, index) => index).filter((index) => !isLeave(segments[index])).sort((a, b) => byStart(hours[a], hours[b]))

  const blocks: { items: number[]; start: number; end: number }[] = []
  for (const index of working) {
    const last = blocks[blocks.length - 1]
    if (last && hours[index].start <= last.end) {
      last.items.push(index)
      last.end = Math.max(last.end, hours[index].end)
    } else blocks.push({ items: [index], start: hours[index].start, end: hours[index].end })
  }
  for (const index of segments.map((_, i) => i).filter((i) => isLeave(segments[i]))) {
    // All-day leave goes first in the day's first cell that can take it; other leave nests in the block it overlaps
    if (isAllDayLeave(segments[index])) {
      const host = blocks.find((block) => block.items.every(canHost))
      if (host) host.items.unshift(index)
      else blocks.push({ items: [index], start: hours[index].start, end: hours[index].end })
      continue
    }
    const host = blocks.find((block) => hours[index].start < block.end && hours[index].end > block.start)
    if (host) host.items.push(index)
    else blocks.push({ items: [index], start: hours[index].start, end: hours[index].end })
  }
  // An all-day leave with no cell to join (only locked ones) comes first
  const allDay = (block: { items: number[] }) => Number(isAllDayLeave(segments[block.items[0]]))
  return {
    blocks: blocks
      .sort((a, b) => allDay(b) - allDay(a) || a.start - b.start)
      // An all-day leave goes before the block's own root, which stays second (the panel shows the leave apart)
      .map(({ items: [root, ...rest] }) => (isAllDayLeave(segments[root]) && rest.length
        ? [root, rest[0], ...rest.slice(1).sort((a, b) => a - b)]
        : [root, ...rest.sort((a, b) => a - b)])),
  }
}

/**
 * Moves segment `id` to where `targetId` is (both children of one block): before it when moving up, after it when
 * moving down. `regroupDay` keeps the new order.
 */
export function reorderSegments(items: DaySegment[], id: string, targetId: string): DaySegment[] {
  const from = items.findIndex((entry) => entry.segment.id === id)
  const to = items.findIndex((entry) => entry.segment.id === targetId)
  if (from < 0 || to < 0 || from === to) return items
  const next = items.slice()
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** A day's segments as one list, each with an id and the block it came from */
export interface DaySegment {
  segment: WorkforceSegment & { id: string }
  /** Index of the block (chip) it was in */
  from: number
}

export function flattenDay(chips: Chip[]): DaySegment[] {
  return chips.flatMap((chip, block) => chip.segments.map((segment: WorkforceSegment, index) => ({
    segment: { ...segment, id: segment.id ?? `s${block}.${index}` },
    from: block,
  })))
}

/**
 * Rebuilds a day's cells from its segments. Each new block keeps the cell flags (out of unit, branch, locked…) of its
 * first segment's old block. A locked assignment (e.g. a court date) can't take in segments, or lose them to another block.
 */
export function regroupDay(chips: Chip[], items: DaySegment[]): { chips: Chip[]; error?: string } {
  const lockedBy = (index: number) => chips[items[index].from]?.locked
  const { blocks, error } = groupBlocks(items.map((item) => item.segment), (index) => !lockedBy(index))
  if (error) return { chips, error }
  for (const block of blocks) {
    const locked = block.map(lockedBy).find(Boolean)
    if (locked && block.some((index) => lockedBy(index) !== locked)) {
      return { chips, error: `Touches an assignment set by ${locked}, which you can’t change` }
    }
  }
  // Attachments stay with the block that holds an old block's first segment; blocks that join keep them all
  const firstOf = new Map<number, number>()
  items.forEach((item, index) => { if (!firstOf.has(item.from)) firstOf.set(item.from, index) })
  return {
    chips: blocks.map((block) => {
      const old: Partial<Chip> = chips[items[block[0]].from] ?? {}
      const chip: WorkforceChip = { segments: block.map((index) => items[index].segment) }
      if (old.outOfUnit) Object.assign(chip, { outOfUnit: true, unit: old.unit })
      if (old.branch) chip.branch = old.branch
      if (old.locked) chip.locked = old.locked
      if (old.partialKind) chip.partialKind = old.partialKind
      if (old.displayOffset) chip.displayOffset = old.displayOffset
      const owners = [...firstOf].filter(([, index]) => block.includes(index)).map(([from]) => from)
      const attachments = mergeAttachments(owners.map((from) => attachmentsOf(chips[from])))
      if (attachments) chip.attachments = attachments
      return chip
    }),
  }
}

/* ------------------------------------------------------------------ */
/* Assign mode: give cells a copy of an assignment                     */
/* ------------------------------------------------------------------ */

/** What assign mode gives each clicked cell: a copy of a block, or one place on an open shift */
export interface AssignSource {
  chip: Chip
  /** "B. Haddad, Fri, Jun 5" or "Open shift, Tue, Jun 2" */
  from: string
  /** Set when the source is an open shift: each person given it (on its day) fills one place */
  openShift?: { id: string; day: number }
}

let assignIds = 0
/** A comparable form of a day's cells, to skip days that already hold exactly this */
const daySignature = (chips: Chip[]) => JSON.stringify(chips.map((chip) => [
  chip.outOfUnit ? chip.unit ?? true : null,
  chip.branch ?? null,
  chip.locked ?? null,
  chip.segments.map((segment) => {
    const { start, end } = segmentHours(segment)
    return [segment.code, start, end, segment.overtime ?? null, segment.cancelled ?? null]
  }),
]))

const chipSpan = (chip: Chip) => {
  const hours = chip.segments.map(segmentHours)
  return { start: Math.min(...hours.map((h) => h.start)), end: Math.max(...hours.map((h) => h.end)) }
}

/**
 * Gives a person's day a copy of `source`. It replaces the cells on `lines` (what was clicked) and any other cell of
 * that day it would overlap. Locked cells (e.g. a court date) stay; overlapping one is an error and nothing changes.
 * `changed` is false when the day already held exactly this.
 */
export function assignDay(chips: Chip[], lines: number[], source: Chip): { chips: Chip[]; changed: boolean; error?: string } {
  // Copies don't take the segments' reminders along
  const copy: Chip = { ...source, segments: source.segments.map((segment: WorkforceSegment) => ({ ...withReminder(segment), id: `a${(assignIds += 1)}` })) }
  delete copy.locked
  delete copy.displayOffset
  delete (copy as WorkforceChip).attachments
  const range = chipSpan(copy)
  const overlaps = (chip: Chip) => {
    const other = chipSpan(chip)
    return other.start < range.end && other.end > range.start
  }
  const kept = chips.filter((chip, index) => chip.locked || (!lines.includes(index) && !overlaps(chip)))
  const clash = kept.find((chip) => chip.locked && overlaps(chip))
  if (clash) return { chips, changed: false, error: `has ${clash.segments[0].code} set by ${clash.locked} then` }
  const next = [...kept, copy]
  const result = regroupDay(next, flattenDay(next))
  if (result.error) return { chips, changed: false, error: result.error[0].toLowerCase() + result.error.slice(1) }
  return { chips: result.chips, changed: daySignature(result.chips) !== daySignature(chips) }
}

/* ------------------------------------------------------------------ */
/* What the details panel shows for a selection                        */
/* ------------------------------------------------------------------ */

export type PanelItem =
  | { kind: 'open-shift'; key: string; day: number; shift: OpenShift }
  /** A person's day: every block, and the line that was selected (`chip` is that line's cell, or null when empty) */
  | { kind: 'day'; key: string; day: number; member: WorkforceMember; watch: Watch; blocks: Chip[]; line: number; chip: Chip | null
    /** The day's own tasks and note, while it has no assignment */
    held: Attachments }

export type PanelContent =
  | { mode: 'none' }
  | PanelItem & { mode: 'single' }
  | { mode: 'bulk'; items: PanelItem[] }

export function panelItem(model: GridModel, row: string, day: number): PanelItem | null {
  const gridRow = model.byKey.get(row)
  const index = model.days.indexOf(day)
  if (!gridRow || index < 0) return null
  const key = `${row}@${day}`
  if (gridRow.kind === 'open') {
    const shift = gridRow.cells[index]
    return shift ? { kind: 'open-shift', key, day, shift } : null
  }
  if (gridRow.kind === 'member') {
    const { member } = gridRow
    // A guest row edits the person's day as their own watch has it; `line` is the cell it shows. A cell shown on
    // another day (`displayOffset`) edits the day it belongs to.
    const watch = gridRow.guest?.home ?? gridRow.watch
    const source = gridRow.from[index]
    const owner = source?.day ?? day
    return {
      kind: 'day', key, day: owner, member, watch, blocks: member.chips(owner), line: source?.block ?? -1, chip: gridRow.cells[index],
      held: member.dayAttachments(owner),
    }
  }
  return null
}

export function panelContent(model: GridModel, cells: { row: string; day: number }[]): PanelContent {
  const items = cells.map((cell) => panelItem(model, cell.row, cell.day)).filter((item): item is PanelItem => item !== null)
  if (items.length === 0) return { mode: 'none' }
  if (items.length === 1) return { ...items[0], mode: 'single' }
  return { mode: 'bulk', items }
}
