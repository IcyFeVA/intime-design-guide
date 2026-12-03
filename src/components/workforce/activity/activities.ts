import { shiftCodeMap } from '../../../tokens/schedule'
import { rand, weekdayIndex, type Chip, type Segment } from '../../schedule/data'
import { dayKey, findWatch, watches, withDays, type SegmentDetails, type WatchId, type WorkforceMember, type WorkforceSegment } from '../data'
import { activityOf, customers, locationOf, locationTree, segmentDetails, workingActivityTree } from '../panel/options'
import type { TreeNode } from '../panel/TreeSelect'

/* ------------------------------------------------------------------ */
/* Activity View: activity types, staffing targets and mock days       */
/* ------------------------------------------------------------------ */

export const ALL_ACTIVITIES = 'all'

/**
 * The toolbar's Activity picker: the panel's Activity tree (working activities, no leave) under All. Unlike in the
 * panel, every folder can be picked too: it shows all the activities in it.
 */
export const activityFilterTree: TreeNode[] = [{
  value: ALL_ACTIVITIES,
  label: 'All',
  children: (function pickable(nodes: TreeNode[]): TreeNode[] {
    return nodes.map((node) => (node.children ? { ...node, group: false, children: pickable(node.children) } : node))
  })(workingActivityTree),
}]

export const DEFAULT_ACTIVITY_FILTER = 'group:Patrol shifts'

const findFilterNode = (value: string, nodes: TreeNode[] = activityFilterTree): TreeNode | undefined => {
  for (const node of nodes) {
    if (node.value === value) return node
    const found = node.children && findFilterNode(value, node.children)
    if (found) return found
  }
  return undefined
}

/** The activities (shift codes) a picker entry shows, in tree order: itself, or every one in its folder */
export function codesUnder(value: string): string[] {
  const node = findFilterNode(value) ?? findFilterNode(DEFAULT_ACTIVITY_FILTER)!
  const leaves = (item: TreeNode): string[] => (item.children ? item.children.flatMap(leaves) : [item.value])
  return leaves(node)
}

/** "Patrol shifts", "Day patrol", "All activities" */
export function filterLabel(value: string): string {
  if (value === ALL_ACTIVITIES) return 'All activities'
  const node = findFilterNode(value)
  return node?.children ? node.label : activityLabel(value)
}

/** "Day patrol" */
export const activityLabel = (code: string) => shiftCodeMap[code]?.label ?? code

/**
 * People each activity needs per day at each location, Monday to Sunday: its empty cells. A location with a target
 * always shows, with at least that many lines. 0: no one is needed that day, but someone can still be assigned.
 * `null`: the location is closed for that activity that day (no patrol there, the office shut): its cells are disabled.
 * Activities without targets (training, court…) show their assignments only.
 */
export type Need = number | null
const every = (need: number): Need[] => [need, need, need, need, need, need, need]
const weekdays = (need: number, weekend: 0 | null = 0): Need[] => [need, need, need, need, need, weekend, weekend]
export const staffingTargets: Record<string, { location: string; need: Need[] }[]> = {
  // Sector D (the park) has no day patrol at weekends; Sector B is short-handed on purpose at weekends
  PatD: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: [1, 1, 1, 1, 1, 0, 0] }, { location: 'Sector C', need: every(1) }, { location: 'Sector D', need: weekdays(1, null) }],
  // Sector C needs no one on Sundays
  PatS: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: every(1) }, { location: 'Sector C', need: [1, 1, 1, 1, 1, 1, 0] }, { location: 'Sector D', need: every(1) }],
  // Sector B is covered by the neighboring precinct on Monday and Tuesday nights; Sector D needs someone Friday to Sunday only
  PatN: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: [null, null, 1, 1, 1, 1, 1] }, { location: 'Sector C', need: every(1) }, { location: 'Sector D', need: [0, 0, 0, 0, 1, 1, 1] }],
  SupD: [{ location: 'Station house', need: weekdays(1) }],
  SupS: [{ location: 'Station house', need: every(1) }],
  SupN: [{ location: 'Station house', need: every(1) }],
  OnC: [{ location: 'Station house', need: every(1) }],
  // The office is shut at weekends
  Office: [{ location: 'Station house', need: weekdays(1, null) }],
}

const targetAt = (code: string, location: string, day: number): Need => {
  const target = staffingTargets[code]?.find((item) => item.location === location)
  return target ? target.need[weekdayIndex(day)] : 0
}

/** People a location needs for an activity on a day (0 when closed) */
export const needAt = (code: string, location: string, day: number) => targetAt(code, location, day) ?? 0

/** The location is closed for the activity that day: no one works it, and its empty cells are disabled */
export const isClosed = (code: string, location: string, day: number) => targetAt(code, location, day) === null

/** Where a location sits in the location tree, for its label: "South Patrol › Sector C" (the place and its parent) */
export function locationPath(name: string): string {
  const find = (nodes: TreeNode[], trail: string[]): string[] | null => {
    for (const node of nodes) {
      if (node.label === name) return [...trail, node.label]
      const found = node.children && find(node.children, [...trail, node.label])
      if (found) return found
    }
    return null
  }
  const path = find(locationTree, [])
  return path ? path.slice(-2).join(' › ') : name
}

/* ------------------------------------------------------------------ */
/* Mock days for the activities Work Scheduling's data doesn't have     */
/* ------------------------------------------------------------------ */

const baseCodes: Record<WatchId, string> = { day: 'PatD', swing: 'PatS', night: 'PatN' }
const supervision: Record<WatchId, string> = { day: 'SupD', swing: 'SupS', night: 'SupN' }

/** A segment with its fields set, as if picked in the panel */
const withDetails = (member: WorkforceMember, segment: Segment, location: string): WorkforceSegment => ({
  ...segment,
  details: { location, modifier: 'None', bank: null, customer: customers[0], unit: findWatch(member.watch).unit, acting: 'None', actual: null } satisfies SegmentDetails,
})

/** A cell that is just the watch's own shift, as set up: these can become another activity */
const plain = (chip: Chip, code: string) => chip.segments.length === 1 && !chip.outOfUnit && !chip.branch && !chip.locked
  && chip.segments[0].code === code && chip.segments[0].start === undefined && chip.segments[0].end === undefined && !chip.segments[0].overtime

const swap = (chips: Chip[], member: WorkforceMember, to: string, location?: string) => {
  const from = baseCodes[member.watch]
  if (!chips.some((chip) => plain(chip, from))) return null
  return chips.map((chip) => (plain(chip, from) ? { ...chip, segments: [location ? withDetails(member, { code: to }, location) : { code: to }] } : chip))
}

/** Field training pairs: the training officer and their trainee ride together on Tuesdays and Thursdays */
const fieldTraining: Record<string, { code: 'FT' | 'FTO'; location: string }> = {
  okafor: { code: 'FTO', location: 'Sector B' },
  rodriguez: { code: 'FT', location: 'Sector B' },
  thompson: { code: 'FTO', location: 'Sector C' },
  yamamoto: { code: 'FT', location: 'Sector C' },
}
/** On call on some of their days off */
const onCall = ['silva', 'mensah', 'kim', 'walsh']

/** The activity someone works instead of their watch's patrol that day, if any */
function otherActivity(member: WorkforceMember, day: number): { code: string; location?: string } | null {
  const weekday = weekdayIndex(day)
  if (member.supervisor) return { code: supervision[member.watch] }
  const pair = fieldTraining[member.id]
  if (pair && (weekday === 1 || weekday === 3)) return pair
  if (member.id === 'abara' && (weekday === 0 || weekday === 4)) return { code: 'Office' }
  return null
}

const sectors = ['Sector A', 'Sector B', 'Sector C', 'Sector D']

/**
 * Assignments the spread below leaves alone (overtime, out of unit…) keep their mock location. One that would land in
 * a sector closed that day moves to one that needs someone, so closed days stay empty. Same seed as the grid's.
 */
function avoidClosed(member: WorkforceMember, day: number, chips: Chip[]): Chip[] | null {
  let moved = false
  const next = chips.map((chip, block) => ({
    ...chip,
    segments: chip.segments.map((segment: WorkforceSegment, index) => {
      if (segment.details || !staffingTargets[segment.code]) return segment
      const seed = `${dayKey(member.id, day)}:${segment.id ?? `s${block}.${index}`}`
      const location = locationOf(activityOf(segment.code), seed)
      if (!location || !isClosed(segment.code, location, day)) return segment
      const open = sectors.filter((sector) => needAt(segment.code, sector, day) > 0)
      const home = findWatch(member.watch).unit
      moved = true
      return { ...segment, details: segmentDetails(segment, chip.outOfUnit ? chip.unit ?? home : home, seed, open[(block + index + day) % open.length]) }
    }),
  }))
  return moved ? next : null
}

/**
 * The schedule Activity View starts from: Work Scheduling's people and days, with sergeants and the lieutenant
 * supervising instead of patrolling, field training pairs, office days and people on call. Each day the people on
 * patrol are spread over the sectors that need someone that day in turn, so sectors are short only on thin days and
 * closed or unneeded ones stay empty.
 */
export const activityWatches = withDays(watches, (member, day, chips) => {
  const changed = arrange(member, day, chips)
  return avoidClosed(member, day, changed ?? chips) ?? changed
})

function arrange(member: WorkforceMember, day: number, chips: Chip[]): Chip[] | null {
  const other = otherActivity(member, day)
  if (other) return swap(chips, member, other.code, other.location)
  const index = onCall.indexOf(member.id)
  if (index >= 0 && chips.length === 0 && rand(day * 13 + index * 101) < 0.5) return [{ segments: [{ code: 'OnC' }] }]
  const base = baseCodes[member.watch]
  if (!chips.some((chip) => plain(chip, base))) return null
  const colleagues = findWatch(member.watch).members
  const turn = colleagues.slice(0, colleagues.indexOf(member))
    .filter((colleague) => !otherActivity(colleague, day) && colleague.chips(day).some((chip) => plain(chip, base))).length
  // Only the sectors that need someone that day: the others stay empty
  const open = sectors.filter((sector) => needAt(base, sector, day) > 0)
  return swap(chips, member, base, open[(turn + day) % open.length])
}
