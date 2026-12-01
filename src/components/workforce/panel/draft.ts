import { shiftCodeMap } from '../../../tokens/schedule'
import { segmentHours, type Chip } from '../../schedule/data'
import { HOME_BRANCH, type SegmentDetails, type WorkforceSegment } from '../data'
import { activityOf, locationOf } from './options'
import { formatSpan } from './format'

/**
 * A new assignment for blank cells, before Assign saves it: its segments, grouped into blocks like a day's cells.
 * It starts as one `DEFAULT_CODE` segment with its usual times and Location; the other fields start empty. While
 * that's the only segment, its times and Location follow its Activity until they're changed by hand (`auto`).
 */
export interface Draft {
  chips: Chip[]
  auto: { times: boolean; location: boolean }
}

/** The Activity a new assignment starts with */
export const DEFAULT_CODE = 'PatD'

let draftIds = 0
const draftId = () => `d${(draftIds += 1)}`

/** A new segment's fields: Location from its Activity, the rest empty ("Choose…") */
export const blankDetails = (code: string, seed: string): SegmentDetails => ({
  location: locationOf(activityOf(code), seed),
  modifier: null,
  bank: null,
  customer: null,
  unit: null,
  acting: null,
  actual: null,
})

/** A draft segment with an id and empty fields */
export const draftSegment = (code: string, start: number, end: number, seed: string): WorkforceSegment & { id: string } => ({
  id: draftId(),
  code,
  start,
  end,
  details: blankDetails(code, seed),
})

/** A new draft: one `DEFAULT_CODE` segment with its usual hours. `seed` varies the mock Location per cell. */
export const newDraft = (seed: string): Draft => {
  const { start, end } = shiftCodeMap[DEFAULT_CODE]
  return { chips: [{ segments: [draftSegment(DEFAULT_CODE, start, end, seed)] }], auto: { times: true, location: true } }
}

/** What one cell gets from the draft: copies with their own ids, at `branch` (the home branch: none) */
export const draftChips = (draft: Draft, branch: string | null): Chip[] => draft.chips.map((chip) => ({
  ...chip,
  segments: chip.segments.map((segment: WorkforceSegment) => ({ ...segment, id: draftId() })),
  ...(branch && branch !== HOME_BRANCH && { branch }),
}))

/** "PatD + ExP 07:00–18:00", for the status line */
export function draftLabel(draft: Draft) {
  const segments = draft.chips.flatMap((chip) => chip.segments)
  const hours = segments.map(segmentHours)
  const codes = [...new Set(segments.map((segment) => segment.code))].join(' + ')
  return `${codes} ${formatSpan(Math.min(...hours.map((h) => h.start)), Math.max(...hours.map((h) => h.end)))}`
}
