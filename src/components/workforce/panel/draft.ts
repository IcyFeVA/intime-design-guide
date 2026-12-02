import { shiftCodeMap } from '../../../tokens/schedule'
import { segmentHours, segmentKind, type Chip } from '../../schedule/data'
import { HOME_BRANCH, type SegmentDetails, type WorkforceSegment } from '../data'
import { activityOf, locationOf } from './options'
import { formatSpan } from './format'

/**
 * A new assignment for blank cells, before Assign saves it: its segments, grouped into blocks like a day's cells.
 * It starts empty (`emptyDraft`), or as one segment of the last activity selected in the panel, with its usual times
 * and Location; the other fields start empty. While
 * that's the only segment, its times and Location follow its Activity until they're changed by hand (`auto`).
 */
export interface Draft {
  chips: Chip[]
  auto: { times: boolean; location: boolean }
}

/** Whose usual hours an empty draft's segment starts with */
export const DEFAULT_CODE = 'PatD'

let draftIds = 0
const draftId = () => `d${(draftIds += 1)}`

/** A new segment's fields: Location from its Activity (none yet: empty), the rest empty ("Choose…") */
export const blankDetails = (code: string, seed: string): SegmentDetails => ({
  location: code ? locationOf(activityOf(code), seed) : null,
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

/**
 * A new draft. With `code` (the last activity selected in the panel): one segment of it with its usual hours and
 * Location. Without: `emptyDraft()`. `seed` varies the mock Location per cell.
 */
export const newDraft = (seed: string, code?: string | null): Draft => {
  if (!code || !shiftCodeMap[code]) return emptyDraft()
  const { start, end } = shiftCodeMap[code]
  return { chips: [{ segments: [draftSegment(code, start, end, seed)] }], auto: { times: true, location: true } }
}

/** An Activity a new assignment can start with: a working shift code (not leave) */
export const startingActivity = (code: string | null | undefined) =>
  (code && shiftCodeMap[code] && segmentKind({ code }) !== 'leave' ? code : null)

/**
 * A draft with nothing picked: one segment with no Activity (empty code) and every field empty. Its times are the usual
 * hours of `DEFAULT_CODE`, and both times and Location follow the first Activity picked. Changing Branch starts here.
 */
export const emptyDraft = (): Draft => {
  const { start, end } = shiftCodeMap[DEFAULT_CODE]
  return {
    chips: [{ segments: [draftSegment('', start, end, '')] }],
    auto: { times: true, location: true },
  }
}

/** Every segment has an Activity: the draft can be assigned */
export const draftReady = (draft: Draft) => draft.chips.every((chip) => chip.segments.every((segment) => !!segment.code))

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
