import { useEffect, useId, useRef, useState } from 'react'
import { Button, Group, Menu, Stack, Text } from '@mantine/core'
import { ClipboardPaste, LayoutTemplate, Plus } from 'lucide-react'
import { formatHeader, formatHour, segmentHours } from '../../schedule/data'
import type { PanelItem } from '../model'
import type { EditCommit } from '../useScheduleEdits'
import { PanelFooter, PanelTabs } from './parts'
import { BulkAttachments } from './BulkAttachments'
import { LeaveEntry, type LeaveRequest } from './LeaveEntry'
import { BulkFields } from './BulkFields'
import { BranchSelect } from './BranchSelect'
import { SHOW_ASSIGNMENT_BRANCH } from '../../../tokens/workforce'
import { DraftForm } from './DraftForm'
import { draftChips, draftLabel, draftReady, newDraft, type Draft } from './draft'
import { HOME_BRANCH } from '../data'
import { SegmentList, type PanelSegment, type SegmentHandlers } from './SegmentList'
import {
  addLeave, addSegmentToCells, bulkAttachmentCount, bulkBranches, bulkSegments, changeBranch, bulkSelection, changeSegments, changeTimes, moveCells, commonValue, deletableCount, deleteAll, deleteRow, ownChips, plural, rowPick, rowSegments, segmentShape,
  type BulkResult, type SegmentChange, type SegmentShape,
} from './bulk'
import classes from '../WorkforcePanel.module.css'

type Preview = (action: string) => void

/**
 * Several cells selected. All blank: one new assignment for all of them (Branch, times and fields), saved by the
 * footer's "Assign to N". Otherwise: Branch and the same fields as one cell, each change saved on all of them. When the
 * cells hold the same segments (`segmentShape`), their shared segment list shows too, with Add segment, and the fields
 * change the selected row's segment on every cell. Leave takes the fields' place, as for one cell. Each action is one save, so one Undo reverts it. The grid shows which cells
 * are selected, so the panel doesn't list them.
 */
export function BulkEditor({ items, defaultActivity = null, onActivity, onEdit, onPreview, onStatus, onPaste }: {
  items: PanelItem[]
  /** What blank cells' new assignment starts with: the last activity selected (none: empty) */
  defaultActivity?: string | null
  /** The shared row's Activity (cells with the same segments), so blank cells can start with it */
  onActivity?: (code: string) => void
  onEdit: (commit: EditCommit) => void
  onPreview: Preview
  /** Says what an action did, in the demo's status line */
  onStatus: (text: string) => void
  /** Pastes what was copied into the selected cells. Missing: Paste is disabled (nothing copied). */
  onPaste?: () => void
}) {
  const selection = bulkSelection(items)
  const people = selection.days.length
  const blank = items.every((item) => item.kind === 'day' && !item.blocks.length)
  const own = ownChips(selection)
  const [draft, setDraft] = useState<Draft>(() => newDraft(items[0]?.key ?? 'bulk', defaultActivity))
  const [mode, setMode] = useState<'leave' | 'delete' | null>(null)
  const deletable = deletableCount(selection)
  /* Branch: the selected cells' shared branch ("Mixed" when they differ). Blank cells: the new assignment's branch. */
  const branches = bulkBranches(selection)
  const [pickedBranch, setPickedBranch] = useState<string | null>(null)
  const branch = branches.length ? commonValue(branches) : pickedBranch ?? HOME_BRANCH
  /* Same segments on every selected cell: a shared list, and the fields edit the selected row */
  const shape = blank ? null : segmentShape(selection)
  const [row, setRow] = useState(0)
  const selectedRow = shape ? Math.min(row, shape.rows - 1) : 0
  const pick = shape ? rowPick(shape, selectedRow) : undefined
  /* The shared row's Activity is what the next blank cells start with */
  const rowCode = shape ? rowSegments(shape, selectedRow)[0]?.code : null
  useEffect(() => {
    if (rowCode) onActivity?.(rowCode)
  }, [rowCode, onActivity])

  /** Save one action and say what it did */
  const run = (result: BulkResult, done: (count: string) => string): boolean => {
    const parts: string[] = []
    if (result.changed) {
      onEdit(result.commit)
      parts.push(`${done(plural(result.changed, 'cell'))} Undo reverts it.`)
    } else parts.push('Nothing changed.')
    if (result.skipped.length) parts.push(`Skipped ${result.skipped.join('; ')}.`)
    onStatus(parts.join(' '))
    return result.changed > 0
  }

  /** Assign to N: every selected (blank) day gets the new assignment, in one save */
  const assignAll = () => {
    const days: EditCommit['days'] = selection.days.map((day) => [day.key, draftChips(draft, pickedBranch)])
    run({ changed: days.length, commit: { days }, skipped: [] }, (count) => `Assigned ${draftLabel(draft)} to ${count}.`)
    setDraft(newDraft(items[0]?.key ?? 'bulk', defaultActivity))
  }

  const setBranch = (value: string | null) => {
    if (!value) return
    setPickedBranch(value)
    if (branches.length) run(changeBranch(selection, value), (count) => `Set the branch to ${value} on ${count}.`)
  }

  const change = (segmentChange: SegmentChange, what: string) => {
    run(changeSegments(selection, segmentChange, pick), (count) => `${what} ${count}.`)
  }

  const setTimes = (times: { start?: number; end?: number }) => {
    const what = [times.start !== undefined && `start ${formatHour(times.start)}`, times.end !== undefined && `end ${formatHour(times.end)}`].filter(Boolean).join(', ')
    run(changeTimes(selection, times, pick), (count) => `Set ${what} on ${count}.`)
  }

  const moveDay = (to: number) => {
    run(moveCells(selection, to), (count) => `Moved ${count} to ${formatHeader(to)}.`)
  }

  /** Leave takes the fields' place until it's added or cancelled, as for one cell */
  const openLeave = () => setMode('leave')
  const closeLeave = () => setMode(null)

  const leave = (request: LeaveRequest): string | null => {
    const result = addLeave(selection, request)
    if (!result.changed) return result.skipped.length ? `None of the days can take it: ${result.skipped.join('; ')}` : 'Nothing to add'
    run(result, (count) => `Added ${request.code} to ${count.replace('cell', 'day')}.`)
    closeLeave()
    return null
  }

  /** Where part-of-day leave starts: the first selected assignment, or the first person's watch */
  const firstChip = own[0]
  const leaveSpan = firstChip
    ? { start: Math.min(...firstChip.segments.map((segment) => segmentHours(segment).start)), end: Math.max(...firstChip.segments.map((segment) => segmentHours(segment).end)) }
    : { start: selection.days[0]?.watch.start ?? 7, end: selection.days[0]?.watch.end ?? 17 }

  return (
    <>
      <PanelTabs
        count={bulkAttachmentCount(selection)}
        attachments={<BulkAttachments selection={selection} onEdit={onEdit} onStatus={onStatus} day={items[0]?.day ?? selection.days[0]?.day} />}
        details={(
        <div className={classes.body}>
          {blank && mode !== 'leave' && (
            <DraftForm
              value={draft}
              onChange={setDraft}
              branch={pickedBranch ?? HOME_BRANCH}
              onBranch={setPickedBranch}
              seed={items[0]?.key ?? 'bulk'}
              onPreview={onPreview}
            />
          )}
          {!blank && SHOW_ASSIGNMENT_BRANCH && <BranchSelect value={branch} onChange={setBranch} placeholder="Mixed" />}
          {shape && <SharedSegments shape={shape} row={selectedRow} onRow={setRow} run={run} onPreview={onPreview} />}
          {!blank && mode !== 'leave' && <BulkFields key={selectedRow} segments={bulkSegments(selection, pick)} onTimes={setTimes} onMoveDay={moveDay} onChange={change} />}
          {mode === 'leave' && (
            <LeaveEntry
              title={`Add leave to ${plural(people, 'day')}`}
              span={leaveSpan}
              replaces={selection.days.some((day) => day.blocks.some((chip) => !chip.locked)) ? 'their assignments on those days' : null}
              defaultCode="Vac"
              defaultAllDay
              onAdd={leave}
              onCancel={closeLeave}
            />
          )}
          {mode === 'delete' && (
            <DeleteConfirm
              count={deletable}
              onCancel={() => setMode(null)}
              onConfirm={() => {
                run(deleteAll(selection), (count) => `Deleted ${count}.`)
                setMode(null)
              }}
            />
          )}
        </div>
        )}
      />
      <PanelFooter
        onPreview={onPreview}
        onAssign={blank && mode !== 'leave' ? assignAll : undefined}
        assignLabel={`Assign to ${people}`}
        canAssign={draftReady(draft)}
        onLeave={openLeave}
        canLeave={people > 0 && mode !== 'leave'}
        deleteLabel="Delete all…"
        onDelete={deletable ? () => setMode('delete') : undefined}
        moreItems={(
          <>
            <Menu.Item leftSection={<LayoutTemplate size={16} aria-hidden="true" />} onClick={() => onPreview('Load from template')}>Load from template</Menu.Item>
            <Menu.Item leftSection={<ClipboardPaste size={16} aria-hidden="true" />} onClick={onPaste} disabled={!onPaste}>Paste</Menu.Item>
          </>
        )}
      />
    </>
  )
}

/**
 * The segment list of several cells that hold the same segments: row N is each cell's Nth segment, with its times or
 * "Mixed". Add segment, Delete segment and Cancel segment act on every cell in one save.
 */
function SharedSegments({ shape, row, onRow, run, onPreview }: {
  shape: SegmentShape
  row: number
  onRow: (row: number) => void
  run: (result: BulkResult, done: (count: string) => string) => boolean
  onPreview: Preview
}) {
  const rowOf = (id: string) => Number(id.slice(3))
  const mixed = new Set<string>()
  const rows: PanelSegment[] = Array.from({ length: shape.rows }, (_, index) => {
    const segments = rowSegments(shape, index)
    const hours = segments.map(segmentHours)
    const id = `row${index}`
    if (hours.some((item) => item.start !== hours[0].start || item.end !== hours[0].end)) mixed.add(id)
    return { id, code: segments[0].code, ...hours[0], ...(segments.every((segment) => segment.cancelled) && { cancelled: true }) }
  })
  const handlers: SegmentHandlers = {
    onPatch: (id, change) => {
      if (change.cancelled === undefined) return
      run(changeSegments({ days: shape.cells.map((cell) => cell.day), open: [] }, () => ({ cancelled: change.cancelled }), rowPick(shape, rowOf(id))),
        (count) => `${change.cancelled ? 'Cancelled' : 'Restored'} the segment on ${count}.`)
    },
    onCancel: (ids, cancelled) => {
      const pick = new Set(ids.flatMap((id) => [...rowPick(shape, rowOf(id))]))
      run(changeSegments({ days: shape.cells.map((cell) => cell.day), open: [] }, () => ({ cancelled }), pick),
        (count) => `${cancelled ? 'Cancelled' : 'Restored'} ${ids.length > 1 ? 'the assignment' : 'the segment'} on ${count}.`)
    },
    onDelete: shape.rows > 1 ? (id) => { run(deleteRow(shape, rowOf(id)), (count) => `Deleted the segment on ${count}.`) } : undefined,
    onPreview,
  }
  const add = () => {
    if (run(addSegmentToCells(shape), (count) => `Added a segment to ${count}.`)) onRow(shape.rows)
  }
  return (
    <Stack gap={4}>
      <SegmentList blocks={[rows]} selectedId={`row${row}`} onSelect={(id) => onRow(rowOf(id))} handlers={handlers} mixedTimes={mixed} />
      <Button variant="subtle" size="xs" leftSection={<Plus size={14} aria-hidden="true" />} className={classes.linkButton} onClick={add}>
        Add segment
      </Button>
    </Stack>
  )
}

/** Delete all asks first: it can remove a lot at once (Undo still brings it back) */
function DeleteConfirm({ count, onCancel, onConfirm }: { count: number; onCancel: () => void; onConfirm: () => void }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }, [])
  return (
    <div
      className={classes.times}
      ref={ref}
      role="group"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        onCancel()
      }}
    >
      <Text id={titleId} size="sm" fw={600}>Delete {plural(count, 'cell')}?</Text>
      <Text size="sm" c="dimmed" mt={4}>Removes every selected assignment, leave and open shift. Locked cells stay. Undo brings them back.</Text>
      <Group gap={8} mt={12} justify="flex-end">
        <Button variant="default" size="xs" onClick={onCancel}>Cancel</Button>
        <Button color="red" size="xs" onClick={onConfirm}>Delete all</Button>
      </Group>
    </div>
  )
}
