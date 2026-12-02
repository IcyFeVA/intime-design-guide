import { useState } from 'react'
import { Stack } from '@mantine/core'
import { shiftCodeMap } from '../../../tokens/schedule'
import { segmentHours } from '../../schedule/data'
import type { WorkforceSegment } from '../data'
import { flattenDay, regroupDay, reorderSegments, type DaySegment } from '../model'
import { BranchSelect } from './BranchSelect'
import { blankDetails, draftSegment, emptyDraft, type Draft } from './draft'
import { activityOf, locationOf, workingActivityTree } from './options'
import { SegmentFields } from './SegmentFields'
import { SegmentActions, SegmentList, type SegmentHandlers } from './SegmentList'
import { TimesCard } from './TimesCard'

/**
 * What blank cells show (one, or several that are all blank): Branch, the new assignment's segments with Add segment,
 * and the selected segment's times and fields, as for a filled cell. It starts as one PatD segment; picking another
 * Activity moves its times and Location along until they're changed by hand. Another Branch clears the draft: one
 * segment with no Activity and empty fields. A new segment takes its block's first (root) Activity; one added before
 * the root has an Activity follows it when it's picked. Nothing is saved until the footer's Assign, which waits for
 * every segment's Activity. `day` is the one cell's date (several days: none).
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
  const save = (next: DaySegment[], auto = value.auto): string | null => {
    const result = regroupDay(value.chips, next)
    if (result.error) return result.error
    onChange({ chips: result.chips, auto })
    return null
  }
  const patch = (id: string, change: Partial<WorkforceSegment>, auto?: Draft['auto']) =>
    save(items.map((entry) => (entry.segment.id === id ? { ...entry, segment: { ...entry.segment, ...change } } : entry)), auto)

  /** The block's first segment: the one its other segments take their Activity from */
  const rootOf = (block: number) => items.find((entry) => entry.from === block)!.segment

  /**
   * Another Activity: the only segment also takes its usual times and Location, unless those were set by hand.
   * On a block's root, its segments that have no Activity yet take this one too.
   */
  const setCode = (code: string) => {
    const change: Partial<WorkforceSegment> = { code }
    if (items.length === 1 && value.auto.times) Object.assign(change, { start: shiftCodeMap[code].start, end: shiftCodeMap[code].end })
    if (items.length === 1 && value.auto.location) change.details = { ...details, location: locationOf(activityOf(code), seed) }
    const entry = items.find((item) => item.segment.id === selected.id)!
    const isRoot = rootOf(entry.from).id === selected.id
    const error = save(items.map((item) => (
      item.segment.id === selected.id ? { ...item, segment: { ...item.segment, ...change } }
        : isRoot && item.from === entry.from && !item.segment.code ? { ...item, segment: { ...item.segment, code } }
          : item
    )))
    if (error) onPreview(`Activity (${error})`)
  }

  /** Another Branch starts over: one segment with no Activity, every field empty */
  const setBranch = (next: string) => {
    if (next === branch) return
    onBranch(next)
    onChange(emptyDraft())
    setSelectedId(null)
  }

  /** A new segment touches the last one for an hour, with its block's root Activity */
  const addSegment = () => {
    const last = items.reduce((latest, entry) => (segmentHours(entry.segment).end > segmentHours(latest.segment).end ? entry : latest))
    const end = segmentHours(last.segment).end
    const segment = draftSegment(rootOf(last.from).code, end, end + 1, seed)
    const error = save([...items, { segment, from: last.from }])
    if (error) onPreview(`Add segment (${error})`)
    else setSelectedId(segment.id)
  }

  const handlers: SegmentHandlers = {
    onPatch: (id, change) => {
      const error = patch(id, change)
      if (error) onPreview(error)
    },
    onDelete: items.length > 1 ? (id) => { save(items.filter((entry) => entry.segment.id !== id)) } : undefined,
    onCancel: (ids, cancelled) => {
      save(items.map((entry) => (ids.includes(entry.segment.id) ? { ...entry, segment: { ...entry.segment, cancelled } } : entry)))
    },
    onPreview,
    onReorder: (id, targetId) => { save(reorderSegments(items, id, targetId)) },
  }

  return (
    <>
      <BranchSelect value={branch} onChange={(next) => next && setBranch(next)} />
      <Stack gap={4}>
        <SegmentList blocks={blocks} selectedId={selected.id} onSelect={setSelectedId} handlers={handlers} />
        <SegmentActions blocks={blocks} selectedId={selected.id} onAdd={addSegment} onReorder={handlers.onReorder!} />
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
        code={selected.code || null}
        onCode={setCode}
        codeTree={workingActivityTree}
        details={details}
        scheduled={hours}
        onChange={(change) => { patch(selected.id, { details: { ...details, ...change } }, 'location' in change ? { ...value.auto, location: false } : value.auto) }}
      />
    </>
  )
}
