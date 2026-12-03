import { shiftCodeMap } from '../../../tokens/schedule'
import { rand, weekdayIndex, type Chip, type Segment } from '../../schedule/data'
import { findWatch, watches, withDays, type SegmentDetails, type WatchId, type WorkforceMember, type WorkforceSegment } from '../data'
import { customers, locationTree, workingActivityTree } from '../panel/options'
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
 * always shows, with at least that many lines. Activities without targets (training, court…) show their assignments only.
 */
const every = (need: number) => [need, need, need, need, need, need, need]
const weekdays = (need: number) => [need, need, need, need, need, 0, 0]
export const staffingTargets: Record<string, { location: string; need: number[] }[]> = {
  PatD: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: every(1) }, { location: 'Sector C', need: every(1) }, { location: 'Sector D', need: every(1) }],
  PatS: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: every(1) }, { location: 'Sector C', need: every(1) }, { location: 'Sector D', need: every(1) }],
  PatN: [{ location: 'Sector A', need: every(1) }, { location: 'Sector B', need: every(1) }, { location: 'Sector C', need: every(1) }, { location: 'Sector D', need: every(1) }],
  SupD: [{ location: 'Station house', need: weekdays(1) }],
  SupS: [{ location: 'Station house', need: every(1) }],
  SupN: [{ location: 'Station house', need: every(1) }],
  OnC: [{ location: 'Station house', need: every(1) }],
  Office: [{ location: 'Station house', need: weekdays(1) }],
}

export const needAt = (code: string, location: string, day: number) =>
  staffingTargets[code]?.find((target) => target.location === location)?.need[weekdayIndex(day)] ?? 0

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
 * The schedule Activity View starts from: Work Scheduling's people and days, with sergeants and the lieutenant
 * supervising instead of patrolling, field training pairs, office days and people on call. Each day the people on
 * patrol are spread over the sectors in turn, so sectors are short only on thin days.
 */
export const activityWatches = withDays(watches, (member, day, chips) => {
  const other = otherActivity(member, day)
  if (other) return swap(chips, member, other.code, other.location)
  const index = onCall.indexOf(member.id)
  if (index >= 0 && chips.length === 0 && rand(day * 13 + index * 101) < 0.5) return [{ segments: [{ code: 'OnC' }] }]
  const base = baseCodes[member.watch]
  if (!chips.some((chip) => plain(chip, base))) return null
  const colleagues = findWatch(member.watch).members
  const turn = colleagues.slice(0, colleagues.indexOf(member))
    .filter((colleague) => !otherActivity(colleague, day) && colleague.chips(day).some((chip) => plain(chip, base))).length
  return swap(chips, member, base, sectors[(turn + day) % sectors.length])
})
