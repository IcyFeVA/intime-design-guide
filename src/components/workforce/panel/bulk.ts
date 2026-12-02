import { formatHeader, segmentHours, segmentKind, type Chip, type Segment } from '../../schedule/data'
import { dayKey, findWatch, HOME_BRANCH, shortName, type OpenShiftEdit, type SegmentDetails, type Watch, type WorkforceMember, type WorkforceSegment } from '../data'
import { flattenDay, regroupDay, type DaySegment, type PanelItem } from '../model'
import type { EditCommit } from '../useScheduleEdits'
import type { LeaveRequest } from './LeaveEntry'
import { attachmentsOf, noAttachments, type AttachedTask, type AttachmentPick, type Attachments } from '../attachments'
import { segmentDetails } from './options'
import { normalizeEnd } from './format'

/* ------------------------------------------------------------------ */
/* Bulk edits: what the panel does to several selected cells at once.  */
/* Each action is one commit, so one Undo reverts all of it.           */
/* ------------------------------------------------------------------ */

type OpenItem = Extract<PanelItem, { kind: 'open-shift' }>

/** A person's day with the lines selected on it (none when the day is empty) */
export interface BulkDay {
  key: string
  member: WorkforceMember
  watch: Watch
  day: number
  blocks: Chip[]
  lines: number[]
}

export interface BulkSelection {
  days: BulkDay[]
  open: OpenItem[]
}

/** What an action saves, how many cells it changed, and why others were left alone */
export interface BulkResult {
  commit: EditCommit
  changed: number
  skipped: string[]
}

export const plural = (count: number, word: string, many = `${word}s`) => `${count} ${count === 1 ? word : many}`
const isLeave = (segment: Segment) => segmentKind(segment) === 'leave'
const ownLines = (day: BulkDay) => day.lines.filter((line) => !day.blocks[line].locked)
const lockedLines = (day: BulkDay) => day.lines.length - ownLines(day).length
const unitOf = (day: BulkDay, chip: Chip) => (chip.outOfUnit ? chip.unit ?? day.watch.unit : day.watch.unit)
/** An error inside a sentence: "Overlaps PatD …" → "overlaps PatD …" (codes keep their case) */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 8)}`

/** Groups the selected cells by person-day (two lines of one day are one day) and open shift */
export function bulkSelection(items: PanelItem[]): BulkSelection {
  const days = new Map<string, BulkDay>()
  const open: OpenItem[] = []
  for (const item of items) {
    if (item.kind === 'open-shift') {
      open.push(item)
      continue
    }
    const key = dayKey(item.member.id, item.day)
    const entry = days.get(key) ?? { key, member: item.member, watch: item.watch, day: item.day, blocks: item.blocks, lines: [] }
    // A cell worked for another watch can be selected twice: in the person's row and in that watch's (a guest row)
    if (item.chip && item.blocks[item.line] && !entry.lines.includes(item.line)) entry.lines.push(item.line)
    days.set(key, entry)
  }
  return { days: [...days.values()], open }
}

/** Selected cells that aren't locked, open shifts included: what Delete all removes */
export const deletableCount = (selection: BulkSelection) =>
  selection.days.reduce((sum, day) => sum + ownLines(day).length, 0) + selection.open.length

/** The selected cells that aren't locked */
export const ownChips = (selection: BulkSelection) => selection.days.flatMap((day) => ownLines(day).map((line) => day.blocks[line]))

export const lockedCount = (selection: BulkSelection) => selection.days.reduce((sum, day) => sum + lockedLines(day), 0)

/** A working segment the bulk form shows and edits: of a selected, unlocked cell, or a selected open shift */
export interface BulkSegment {
  day: number
  code: string
  start: number
  end: number
  details: SegmentDetails
}

const openDetails = (shift: OpenItem['shift']) =>
  segmentDetails({ code: shift.code, details: shift.details }, findWatch(shift.watch).unit, shift.id, shift.location)

/** The working segments of the selected cells (leave and locked cells left out) and the selected open shifts */
export function bulkSegments(selection: BulkSelection, pick?: SegmentPick): BulkSegment[] {
  const segments: BulkSegment[] = []
  for (const day of selection.days) {
    for (const line of ownLines(day)) {
      const chip = day.blocks[line]
      chip.segments.forEach((segment: WorkforceSegment, index) => {
        if (isLeave(segment) || (pick && !pick.has(segmentKey(day.key, line, index)))) return
        const details = segmentDetails(segment, unitOf(day, chip), `${day.key}:${segment.id ?? `s${line}.${index}`}`)
        segments.push({ day: day.day, code: segment.code, ...segmentHours(segment), details })
      })
    }
  }
  for (const { shift } of selection.open) {
    segments.push({ day: shift.day, code: shift.code, start: shift.start, end: shift.end, details: openDetails(shift) })
  }
  return segments
}

/** The shared value of a field, or null when the cells differ (or there are none) */
export const commonValue = <T,>(values: T[]): T | null => (values.length && values.every((value) => value === values[0]) ? values[0] : null)

/** What a bulk change does to one segment: a new code, fields and/or cancelled, or null to leave it */
export type SegmentChange = (segment: BulkSegment) => { code?: string; details?: SegmentDetails; cancelled?: boolean } | null

/** Skipped cells, for the status line */
function skippedCells(selection: BulkSelection, leaveOnly: number, extra: string[] = []) {
  const locked = lockedCount(selection)
  const empty = selection.days.filter((day) => !day.lines.length).length
  return [
    ...(locked ? [plural(locked, 'locked cell')] : []),
    ...(leaveOnly ? [plural(leaveOnly, 'leave cell')] : []),
    ...(empty ? [plural(empty, 'empty cell')] : []),
    ...extra,
  ]
}

/**
 * Changes every working segment of the selected unlocked cells, and the selected open shifts. Leave segments and
 * locked cells stay. Segment ids are filled in as `s{block}.{index}`, as `flattenDay` does, so the mock defaults hold.
 */
export function changeSegments(selection: BulkSelection, change: SegmentChange, pick?: SegmentPick): BulkResult {
  const days: [string, Chip[]][] = []
  let changed = 0
  let leaveOnly = 0
  for (const day of selection.days) {
    const own = ownLines(day)
    let touched = false
    const chips = day.blocks.map((chip, line) => {
      if (!own.includes(line)) return chip
      if (chip.segments.every(isLeave)) {
        leaveOnly += 1
        return chip
      }
      let chipChanged = false
      const segments = chip.segments.map((segment: WorkforceSegment, index) => {
        if (isLeave(segment) || (pick && !pick.has(segmentKey(day.key, line, index)))) return segment
        const id = segment.id ?? `s${line}.${index}`
        const details = segmentDetails(segment, unitOf(day, chip), `${day.key}:${id}`)
        const next = change({ day: day.day, code: segment.code, ...segmentHours(segment), details })
        if (!next) return segment
        chipChanged = true
        return { ...segment, id, details: next.details ?? details, code: next.code ?? segment.code, ...(next.cancelled !== undefined && { cancelled: next.cancelled }) }
      })
      if (!chipChanged) return chip
      changed += 1
      touched = true
      return { ...chip, segments }
    })
    if (touched) days.push([day.key, chips])
  }
  const open: [string, OpenShiftEdit][] = []
  for (const { shift } of selection.open) {
    const next = change({ day: shift.day, code: shift.code, start: shift.start, end: shift.end, details: openDetails(shift) })
    if (!next) continue
    open.push([shift.id, { ...(next.code ? { code: next.code } : {}), ...(next.details ? { details: next.details } : {}) }])
  }
  return { commit: { days, open }, changed: changed + open.length, skipped: skippedCells(selection, leaveOnly) }
}

/**
 * New times from a bulk edit: the typed start and/or end, the segment's own for the other. An end at or before the
 * start is the next day, as in the single-cell form. Null when it would start and end at the same time.
 */
export function applyTimes(span: { start: number; end: number }, times: { start?: number; end?: number }) {
  const start = times.start ?? span.start
  const end = times.end ?? (span.end % 24 || 24)
  if (start % 24 === end % 24 && !(start === 0 && end === 24)) return null
  return { start, end: normalizeEnd(start, end) }
}

/**
 * Scheduled times on every selected assignment with one working segment, and on open shifts. Assignments split into
 * several working segments are skipped (which one would get the times?), and so are days where the new times clash.
 */
export function changeTimes(selection: BulkSelection, times: { start?: number; end?: number }, pick?: SegmentPick): BulkResult {
  const days: [string, Chip[]][] = []
  const problems: string[] = []
  let changed = 0
  let split = 0
  let leaveOnly = 0
  for (const day of selection.days) {
    const own = ownLines(day)
    const items = flattenDay(day.blocks)
    let count = 0
    let error = null as string | null
    const next = items.map((item) => {
      if (!own.includes(item.from)) return item
      const block = items.filter((other) => other.from === item.from)
      if (pick) {
        if (!pick.has(segmentKey(day.key, item.from, block.indexOf(item)))) return item
      } else if (isLeave(item.segment) || block.filter((other) => !isLeave(other.segment)).length !== 1) return item
      const span = applyTimes(segmentHours(item.segment), times)
      if (!span) {
        error = 'starts and ends at the same time'
        return item
      }
      count += 1
      return { ...item, segment: { ...item.segment, ...span } }
    })
    for (const line of own) {
      const segments = day.blocks[line].segments
      if (segments.every(isLeave)) leaveOnly += 1
      else if (!pick && segments.filter((segment) => !isLeave(segment)).length > 1) split += 1
    }
    if (!count && !error) continue
    const result = error ? { chips: day.blocks, error } : regroupDay(day.blocks, next)
    if (result.error) problems.push(`${shortName(day.member)}, ${formatHeader(day.day)} (${lowerFirst(result.error)})`)
    else {
      days.push([day.key, result.chips])
      changed += count
    }
  }
  const open: [string, OpenShiftEdit][] = []
  for (const { shift } of selection.open) {
    const span = applyTimes(shift, times)
    if (span) open.push([shift.id, span])
  }
  const extra = [...(split ? [`${plural(split, 'split assignment')} (set those one at a time)`] : []), ...problems]
  return { commit: { days, open }, changed: changed + open.length, skipped: skippedCells(selection, leaveOnly, extra) }
}

/* ------------------------------------------------------------------ */
/* Shared segments: several cells that hold the same segments           */
/* ------------------------------------------------------------------ */

/** A segment of a selected cell: its day, line and index in the cell's segments */
export const segmentKey = (day: string, line: number, index: number) => `${day}|${line}|${index}`
/** The segments a bulk change is limited to (`segmentKey`s) */
export type SegmentPick = ReadonlySet<string>

/** One selected cell in the shared list: its segments' indexes in time order */
export interface ShapeCell {
  day: BulkDay
  line: number
  order: number[]
}

/** Several selected cells whose segments have the same activities in the same order. Row N is each cell's Nth segment. */
export interface SegmentShape {
  cells: ShapeCell[]
  rows: number
}

/**
 * The shared shape of the selected cells, or null: every selected cell holds an assignment (no blank, locked or open
 * shift), and all have the same activities in the same order. Times may differ.
 */
export function segmentShape(selection: BulkSelection): SegmentShape | null {
  if (selection.open.length) return null
  const cells: ShapeCell[] = []
  for (const day of selection.days) {
    if (!day.lines.length) return null
    for (const line of day.lines) {
      const chip = day.blocks[line]
      if (chip.locked) return null
      const order = chip.segments.map((_, index) => index)
        .sort((a, b) => segmentHours(chip.segments[a]).start - segmentHours(chip.segments[b]).start)
      cells.push({ day, line, order })
    }
  }
  const codes = (cell: ShapeCell) => cell.order.map((index) => cell.day.blocks[cell.line].segments[index].code).join('|')
  if (cells.length < 2 || cells.some((cell) => codes(cell) !== codes(cells[0]))) return null
  return { cells, rows: cells[0].order.length }
}

/** Each cell's segment on `row` */
export const rowSegments = (shape: SegmentShape, row: number): WorkforceSegment[] =>
  shape.cells.map((cell) => cell.day.blocks[cell.line].segments[cell.order[row]])

export const rowPick = (shape: SegmentShape, row: number): SegmentPick =>
  new Set(shape.cells.map((cell) => segmentKey(cell.day.key, cell.line, cell.order[row])))

/** Rebuilds each touched day from its new segments; days that clash are skipped with the reason */
function regroupDays(shape: SegmentShape, edit: (day: BulkDay, items: DaySegment[]) => DaySegment[]): BulkResult {
  const days: [string, Chip[]][] = []
  const problems: string[] = []
  const seen = new Set<string>()
  for (const { day } of shape.cells) {
    if (seen.has(day.key)) continue
    seen.add(day.key)
    const result = regroupDay(day.blocks, edit(day, flattenDay(day.blocks)))
    if (result.error) problems.push(`${shortName(day.member)}, ${formatHeader(day.day)} (${lowerFirst(result.error)})`)
    else days.push([day.key, result.chips])
  }
  const changed = shape.cells.filter((cell) => days.some(([key]) => key === cell.day.key)).length
  return { commit: { days }, changed, skipped: problems }
}

/** Add segment, on every cell: after its last segment, for an hour, with the block's root activity (the last segment's when the root is leave) */
export function addSegmentToCells(shape: SegmentShape): BulkResult {
  return regroupDays(shape, (day, items) => {
    const added = shape.cells.filter((cell) => cell.day.key === day.key).map((cell) => {
      const segments = cell.day.blocks[cell.line].segments
      const last = segments[cell.order[cell.order.length - 1]]
      const root = segments[cell.order[0]]
      const end = segmentHours(last).end
      const code = isLeave(root) ? last.code : root.code
      return { segment: { id: newId('n'), code, start: end, end: end + 1 }, from: cell.line }
    })
    return [...items, ...added]
  })
}

/** Delete segment, on every cell: the segment on `row` */
export function deleteRow(shape: SegmentShape, row: number): BulkResult {
  const pick = rowPick(shape, row)
  return regroupDays(shape, (day, items) => items.filter((item) => {
    const block = items.filter((other) => other.from === item.from)
    return !pick.has(segmentKey(day.key, item.from, block.indexOf(item)))
  }))
}

/**
 * Scheduled date: moves every selected, unlocked cell to `to`, as moving one assignment does. A person's cells from
 * several days all go to that day; when they would clash there, that person's cells stay. Open shifts stay too.
 */
export function moveCells(selection: BulkSelection, to: number): BulkResult {
  const days: [string, Chip[]][] = []
  const problems: string[] = []
  let changed = 0
  const byMember = new Map<string, BulkDay[]>()
  for (const day of selection.days) {
    if (day.day === to || !ownLines(day).length) continue
    byMember.set(day.member.id, [...(byMember.get(day.member.id) ?? []), day])
  }
  for (const sources of byMember.values()) {
    const member = sources[0].member
    const target = member.chips(to)
    const moving = sources.flatMap((day) => ownLines(day).map((line) => day.blocks[line]))
    const moved = moving.flatMap((chip, index) => chip.segments.map((segment: WorkforceSegment) => ({ segment: { ...segment, id: newId('m') }, from: target.length + index })))
    const result = regroupDay([...target, ...moving], [...flattenDay(target), ...moved])
    if (result.error) {
      problems.push(`${shortName(member)} (${lowerFirst(result.error)})`)
      continue
    }
    for (const day of sources) days.push([day.key, day.blocks.filter((_, line) => !ownLines(day).includes(line))])
    days.push([dayKey(member.id, to), result.chips])
    changed += moving.length
  }
  const locked = lockedCount(selection)
  const skipped = [
    ...(locked ? [plural(locked, 'locked cell')] : []),
    ...(selection.open.length ? [`${plural(selection.open.length, 'open shift')} (their date can’t change)`] : []),
    ...problems,
  ]
  return { commit: { days }, changed, skipped }
}

/** The branch of every selected unlocked cell and open shift (the home branch when they have none) */
export const bulkBranches = (selection: BulkSelection) => [
  ...ownChips(selection).map((chip) => chip.branch ?? HOME_BRANCH),
  ...selection.open.map(({ shift }) => shift.branch ?? HOME_BRANCH),
]

/** Branch on every selected unlocked cell and open shift. Another branch makes them out of branch. */
export function changeBranch(selection: BulkSelection, branch: string): BulkResult {
  const value = branch === HOME_BRANCH ? undefined : branch
  const days: [string, Chip[]][] = []
  let changed = 0
  for (const day of selection.days) {
    const own = ownLines(day).filter((line) => day.blocks[line].branch !== value)
    if (!own.length) continue
    changed += own.length
    days.push([day.key, day.blocks.map((chip, line) => {
      if (!own.includes(line)) return chip
      const next = { ...chip }
      if (value) next.branch = value
      else delete next.branch
      return next
    })])
  }
  const open: [string, OpenShiftEdit][] = selection.open
    .filter(({ shift }) => shift.branch !== value)
    .map(({ shift }) => [shift.id, { branch: value }])
  return { commit: { days, open }, changed: changed + open.length, skipped: skippedCells(selection, 0) }
}

/** Removes the selected cells (open shifts too), except locked ones */
export function deleteAll(selection: BulkSelection): BulkResult {
  const days: [string, Chip[]][] = selection.days
    .filter((day) => ownLines(day).length)
    .map((day) => [day.key, day.blocks.filter((_, line) => !ownLines(day).includes(line))])
  const open: [string, OpenShiftEdit][] = selection.open.map(({ shift }) => [shift.id, { deleted: true }])
  const locked = lockedCount(selection)
  return { commit: { days, open }, changed: deletableCount(selection), skipped: locked ? [plural(locked, 'locked cell')] : [] }
}

/**
 * Leave on every selected person-day, as for one cell. All day goes first in the day's first cell; the day's assignments
 * stay, on leave. Part of the day nests inside an assignment it overlaps; a day where it would clash is skipped.
 */
export function addLeave(selection: BulkSelection, leave: LeaveRequest): BulkResult {
  const days: [string, Chip[]][] = []
  const problems: string[] = []
  for (const day of selection.days) {
    const segment: WorkforceSegment = { id: newId('l'), code: leave.code, start: leave.allDay ? 0 : leave.start, end: leave.allDay ? 24 : leave.end }
    const result = regroupDay(day.blocks, [...flattenDay(day.blocks), { segment: { ...segment, id: segment.id! }, from: day.blocks.length }])
    if (result.error) problems.push(`${shortName(day.member)}, ${formatHeader(day.day)} (${lowerFirst(result.error)})`)
    else days.push([day.key, result.chips])
  }
  const skipped = [
    ...(selection.open.length ? [plural(selection.open.length, 'open shift')] : []),
    ...problems,
  ]
  return { commit: { days }, changed: days.length, skipped }
}

/* ------------------------------------------------------------------ */
/* Attachments on several cells                                        */
/* ------------------------------------------------------------------ */

/**
 * One selected cell's attachments, wherever they live: an assignment (a day's line), an empty day (tasks and a note
 * only), or an open shift. Locked cells aren't holders: they stay as they are.
 */
export type Holder =
  | { kind: 'chip'; key: string; line: number; value: Attachments }
  | { kind: 'day'; key: string; value: Attachments }
  | { kind: 'open'; id: string; value: Attachments }

const pickKey = (item: AttachmentPick) => `${item.category}␟${item.value}`

export function bulkHolders(selection: BulkSelection): { holders: Holder[]; locked: number } {
  const holders: Holder[] = []
  let locked = 0
  for (const day of selection.days) {
    if (!day.blocks.length) {
      holders.push({ kind: 'day', key: day.key, value: day.member.dayAttachments(day.day) })
      continue
    }
    for (const line of day.lines) {
      if (day.blocks[line].locked) locked += 1
      else holders.push({ kind: 'chip', key: day.key, line, value: attachmentsOf(day.blocks[line]) })
    }
  }
  for (const item of selection.open) holders.push({ kind: 'open', id: item.shift.id, value: item.shift.attachments ?? noAttachments })
  return { holders, locked }
}

/** What every holder has: tags and assets on every assignment, tasks on every cell, and the note when it's the same everywhere */
export function sharedAttachments(holders: Holder[]): { value: Attachments; mixedNote: boolean } {
  const filled = holders.filter((holder) => holder.kind !== 'day')
  const common = (pick: (value: Attachments) => AttachmentPick[]) => filled.length
    ? pick(filled[0].value).filter((item) => filled.every((holder) => pick(holder.value).some((other) => pickKey(other) === pickKey(item))))
    : []
  const tasks = holders.length ? holders[0].value.tasks.filter((task) => holders.every((holder) => holder.value.tasks.some((other) => other.id === task.id))) : []
  const notes = new Set(holders.map((holder) => holder.value.note.trim()))
  return {
    value: { tags: common((value) => value.tags), assets: common((value) => value.assets), tasks, note: notes.size === 1 ? [...notes][0] : '' },
    mixedNote: notes.size > 1,
  }
}

/** Applies the change from `before` to `after` (both the shared view) on one holder's own attachments */
export function applyDiff(value: Attachments, before: Attachments, after: Attachments, picks: boolean): Attachments {
  const diffPicks = (own: AttachmentPick[], was: AttachmentPick[], now: AttachmentPick[]) => {
    if (!picks) return own
    const removed = new Set(was.filter((item) => !now.some((other) => pickKey(other) === pickKey(item))).map(pickKey))
    const added = now.filter((item) => !was.some((other) => pickKey(other) === pickKey(item)) && !own.some((other) => pickKey(other) === pickKey(item)))
    return [...own.filter((item) => !removed.has(pickKey(item))), ...added]
  }
  const removedTasks = new Set(before.tasks.filter((task) => !after.tasks.some((other) => other.id === task.id)).map((task) => task.id))
  const changed = new Map<string, AttachedTask>(after.tasks.map((task) => [task.id, task]))
  const tasks = [
    ...value.tasks.filter((task) => !removedTasks.has(task.id)).map((task) => changed.get(task.id) ?? task),
    ...after.tasks.filter((task) => !value.tasks.some((other) => other.id === task.id)),
  ]
  return {
    tags: diffPicks(value.tags, before.tags, after.tags),
    assets: diffPicks(value.assets, before.assets, after.assets),
    tasks,
    note: after.note !== before.note ? after.note : value.note,
  }
}

/** The tab's count: what every selected cell has */
export const bulkAttachmentCount = (selection: BulkSelection) => {
  const { value } = sharedAttachments(bulkHolders(selection).holders)
  return value.tags.length + value.assets.length + value.tasks.length + (value.note ? 1 : 0)
}
