import { shiftCodeMap, shiftCodes } from '../../../tokens/schedule'
import { formatHours } from '../../schedule/data'
import type { TreeNode } from './TreeSelect'
import { navUnits } from '../../../tokens/navigation'
import { HOME_BRANCH, OTHER_BRANCH, watches, shortName, type SegmentDetails, type TimeBank, type WorkforceSegment } from '../data'

/* Mock options for the details panel's fields */

const place = (label: string, children?: TreeNode[]): TreeNode => ({ value: label, label, children })

/** Where people work, as a tree: sites, then areas, then posts. Any of them can be picked; the name is the value. */
export const locationTree: TreeNode[] = [
  place('Barclays Center', [place('North entrance'), place('Atlantic Plaza'), place('South entrance', [place('Gate 4'), place('Gate 5')])]),
  place('Coney Island Beach'),
  place('Dispatch', [place('911 call center'), place('Radio room')]),
  place('Forensics lab', [place('Evidence room')]),
  place('Kings County Court'),
  place('Patrol', [
    place('North Patrol', [place('Sector A'), place('Sector B')]),
    place('South Patrol', [place('Sector C'), place('Sector D', [place('Prospect Park')])]),
  ]),
  place('PS 321 school crossing'),
  place('Sports arenas', [place('Maimonides Park'), place('Aviator Sports Center')]),
  place('Station house', [place('Front desk'), place('Holding cells')]),
  place('SWAT staging area'),
  place('Training center'),
]

const sectors = ['Sector A', 'Sector B', 'Sector C', 'Sector D']
/** Where special details usually are */
const eventSites = ['Barclays Center', 'Maimonides Park', 'Coney Island Beach']
/** The overtime modifier a segment marked overtime starts with */
export const DEFAULT_OVERTIME_MODIFIER = 'OT · Voluntary 1.5×'

/** Hours modifiers, A to Z after None, as a flat list for the Hours modifier field. "OT ·" ones make a segment overtime. */
export const modifierList: TreeNode[] = [
  'None', 'Acting pay', 'Call back', 'FTO pay', 'Injury pay', 'On call',
  'OT · Court', 'OT · Double time 2×', 'OT · Holdover', 'OT · Holiday pay 1.5×', 'OT · Mandatory 1.5×', 'OT · Minimum staffing',
  'OT · Sick backfill', 'OT · Training 0.5×', DEFAULT_OVERTIME_MODIFIER,
  'Shift differential', 'Standby', 'Travel time', 'Unpaid time',
].map((label) => ({ value: label, label, keywords: label.startsWith('OT ·') ? 'overtime' : undefined }))
export const actingRanks = ['None', 'Corporal', 'Sergeant', 'Lieutenant']
export const customers = ['City of New York', 'NYC Transit', 'Barclays Center']
/** A branch and the branches under it */
export type BranchNode = { label: string; children?: BranchNode[] }

/** Branches people can work at, as a tree: boroughs and divisions, their precincts and companies, then squads. */
export const branchTree: BranchNode[] = [
  {
    label: 'Patrol Borough Brooklyn',
    children: [
      { label: HOME_BRANCH, children: [{ label: '99th Precinct - Anti-Crime' }, { label: '99th Precinct - Detective Squad' }] },
      { label: OTHER_BRANCH },
      { label: '90th Precinct - Brooklyn' },
    ],
  },
  { label: 'Patrol Borough Manhattan South', children: [{ label: navUnits[1] }, { label: 'Midtown South Precinct' }] },
  { label: 'Fire Division 13 - Queens', children: [{ label: navUnits[2] }, { label: 'Ladder 7 - Queens' }] },
]

/** The branch tree in list order, each with its depth and how many branches sit directly under it */
export const branchOptions = (function flatten(nodes: BranchNode[], depth: number): { value: string; label: string; depth: number; count: number }[] {
  return nodes.flatMap((node) => [
    { value: node.label, label: node.label, depth, count: node.children?.length ?? 0 },
    ...flatten(node.children ?? [], depth + 1),
  ])
})(branchTree, 0)
export const timeBanks: TimeBank[] = ['Overtime', 'Comp Time', 'Holiday']
/** Hours each bank can still take this period (mock) */
export const bankAvailable: Record<TimeBank, number> = { Overtime: 16, 'Comp Time': 40, Holiday: 8 }

/** Leave types: the leave codes, by name */
export const leaveOptions = shiftCodes.filter((code) => code.kind === 'leave').map((code) => ({ value: code.code, label: code.label }))

/** A shift code as a row of the Activity tree: "PatD · Day patrol", its usual times dimmed */
const activity = (code: string): TreeNode => {
  const shift = shiftCodeMap[code]
  return {
    value: code,
    label: `${code} · ${shift.label}`,
    detail: formatHours(shift.start, shift.end),
  }
}
const heading = (label: string, children: TreeNode[]): TreeNode => ({ value: `group:${label}`, label, group: true, children })

/**
 * Shift codes for the Activity field, grouped like the agency's setup: activities, shifts by kind, then leave.
 * The headings only open and close; the codes are the values.
 */
export const activityTree: TreeNode[] = [
  heading('Activities', ['Train', 'FT', 'FTO', 'Spe', 'OnC'].map(activity)),
  heading('Shifts', [
    heading('Administration', ['Office'].map(activity)),
    heading('Supervision', ['SupD', 'SupS', 'SupN', 'Act Sup'].map(activity)),
    heading('Court', ['C-AM', 'C-PM', 'Court'].map(activity)),
    heading('Patrol shifts', ['PatD', 'PatG', 'PatS', 'PatN', 'ExP'].map(activity)),
  ]),
  heading('Leave', shiftCodes.filter((code) => code.kind === 'leave').map((code) => activity(code.code))),
]

/** The tree without the headings left empty when `keep` drops codes */
const pruneTree = (nodes: TreeNode[], keep: (node: TreeNode) => boolean): TreeNode[] => nodes.flatMap((node) => {
  if (!node.children) return keep(node) ? [node] : []
  const children = pruneTree(node.children, keep)
  return children.length ? [{ ...node, children }] : []
})

/** Working shift codes only (no leave, which has its own entry): blank cells and several cells */
export const workingActivityTree = pruneTree(activityTree, (node) => shiftCodeMap[node.value]?.kind !== 'leave')

export const employeeOptions = watches.map((watch) => ({
  group: `${watch.title} watch`,
  items: watch.members.map((member) => ({ value: member.id, label: shortName(member) })),
}))

export const activityOf = (code: string) => {
  if (code.startsWith('Pat') || code === 'ExP') return 'Patrol'
  if (code.startsWith('C-') || code === 'Court') return 'Court'
  if (code === 'Train') return 'Training'
  if (code === 'FT' || code === 'FTO') return 'Field training'
  if (code.startsWith('Sup') || code === 'Act Sup') return 'Supervision'
  if (code === 'OnC') return 'On call'
  if (code === 'Spe') return 'Special detail'
  if (shiftCodeMap[code]?.kind === 'leave') return 'Leave'
  return 'Office duty'
}

export const locationOf = (activity: string, seed: string) => {
  if (activity === 'Court') return 'Kings County Court'
  if (activity === 'Training') return 'Training center'
  if (activity === 'Office duty' || activity === 'Supervision' || activity === 'On call') return 'Station house'
  if (activity === 'Leave') return null
  const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  if (activity === 'Special detail') return eventSites[hash % eventSites.length]
  return sectors[hash % 4]
}

/** A segment's fields: what was saved, or defaults from its code. `seed` picks a stable mock location. */
export function segmentDetails(segment: WorkforceSegment, unit: string, seed: string, location?: string): SegmentDetails {
  if (segment.details) return segment.details
  const activity = activityOf(segment.code)
  return {
    location: location ?? locationOf(activity, seed),
    modifier: segment.overtime ? DEFAULT_OVERTIME_MODIFIER : 'None',
    bank: null,
    customer: customers[0],
    unit,
    acting: segment.code === 'Act Sup' ? 'Sergeant' : 'None',
    actual: null,
  }
}
