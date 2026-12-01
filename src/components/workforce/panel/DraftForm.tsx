import { useState } from 'react'
import { Button, Stack } from '@mantine/core'
import { Plus } from 'lucide-react'
import { shiftCodeMap } from '../../../tokens/schedule'
import { segmentHours } from '../../schedule/data'
import type { WorkforceSegment } from '../data'
import { flattenDay, regroupDay, type DaySegment } from '../model'
import { BranchSelect } from './BranchSelect'
import { blankDetails, draftSegment, type Draft } from './draft'
import { activityOf, locationOf, workingActivityTree } from './options'
import { SegmentFields } from './SegmentFields'
import { SegmentList, type SegmentHandlers } from './SegmentList'
import { TimesCard } from './TimesCard'
import classes from '../WorkforcePanel.module.css'

/**
 * What blank cells show (one, or several that are all blank): Branch, the new assignment's segments with Add segment,
 * and the selected segment's times and fields, as for a filled cell. It starts as one PatD segment; picking another
 * Activity moves its times and Location along until they're changed by hand. Nothing is saved until the footer's
 * Assign. `day` is the one cell's date (several days: none).
 */
export function DraftForm({ value, onChange, branch, onBranch, seed, day, onPreview }: {
  value: Draft
  onChange: (draft: Draft) => void
  branch: string
  onBranch: (branch: string) => void
  /** Varies the default Location per cell */
  seed: string
  day?: number
  onPreview: (action: string) => void
}) {
  const items = flattenDay(value.chips)
  const blocks = value.chips.map((_, index) => items.filter((entry) => entry.from === index).map((entry) => entry.segment))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = items.find((entry) => entry.segment.id === selectedId)?.segment ?? items[0].segment
  const details = selected.details ?? blankDetails(selected.code, seed)
  const hours = segmentHours(selected)

  /** Regroup the draft's segments. Returns an error and changes nothing when they clash. */
  const save = (next: DaySegment[], focusId?: string, auto = value.auto): string | null => {
    const result = regroupDay(value.chips, next, focusId)
    if (result.error) return result.error
    onChange({ chips: result.chips, auto })
    return null
  }
  const patch = (id: string, change: Partial<WorkforceSegment>, auto?: Draft['auto']) =>
    save(items.map((entry) => (entry.segment.id === id ? { ...entry, segment: { ...entry.segment, ...change } } : entry)), id, auto)

  /** Another Activity: the only segment also takes its usual times and Location, unless those were set by hand */
  const setCode = (code: string) => {
    const change: Partial<WorkforceSegment> = { code }
    if (items.length === 1 && value.auto.times) Object.assign(change, { start: shiftCodeMap[code].start, end: shiftCodeMap[code].end })
    if (items.length === 1 && value.auto.location) change.details = { ...details, location: locationOf(activityOf(code), seed) }
    const error = patch(selected.id, change)
    if (error) onPreview(`Activity (${error})`)
  }

  /** A new segment touches the last one, with its Activity, for an hour */
  const addSegment = () => {
    const last = items.reduce((latest, entry) => (segmentHours(entry.segment).end > segmentHours(latest.segment).end ? entry : latest))
    const end = segmentHours(last.segment).end
    const segment = draftSegment(last.segment.code, end, end + 1, seed)
    const error = save([...items, { segment, from: last.from }], segment.id)
    if (error) onPreview(`Add segment (${error})`)
    else setSelectedId(segment.id)
  }

  const handlers: SegmentHandlers = {
    onPatch: (id, change) => {
      const error = patch(id, change)
      if (error) onPreview(error)
    },
    onDelete: items.length > 1 ? (id) => { save(items.filter((entry) => entry.segment.id !== id)) } : undefined,
    onPreview,
  }

  return (
    <>
      <BranchSelect value={branch} onChange={(next) => next && onBranch(next)} />
      <Stack gap={4}>
        <SegmentList blocks={blocks} selectedId={selected.id} onSelect={setSelectedId} handlers={handlers} />
        <Button variant="subtle" size="xs" leftSection={<Plus size={14} aria-hidden="true" />} className={classes.linkButton} onClick={addSegment}>
          Add segment
        </Button>
      </Stack>
      <TimesCard
        key={selected.id}
        start={hours.start}
        end={hours.end}
        day={day}
        onTimes={(start, end) => patch(selected.id, { start, end }, { ...value.auto, times: false })}
        actual={details.actual}
        onActual={(actual) => { patch(selected.id, { details: { ...details, actual } }) }}
      />
      <SegmentFields
        isNew
        code={selected.code}
        onCode={setCode}
        codeTree={workingActivityTree}
        details={details}
        scheduled={hours}
        onChange={(change) => { patch(selected.id, { details: { ...details, ...change } }, 'location' in change ? { ...value.auto, location: false } : value.auto) }}
      />
    </>
  )
}
