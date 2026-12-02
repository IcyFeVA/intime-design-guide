import { useEffect, useRef, useState } from 'react'
import { Button, Select, Stack } from '@mantine/core'
import { Plus } from 'lucide-react'
import { formatHeader, segmentHours, segmentKind, type Chip, type Segment } from '../../schedule/data'
import { dayKey, HOME_BRANCH, shortName, type SegmentDetails, type WorkforceSegment } from '../data'
import { usePanelPeople } from './people'
import { flattenDay, regroupDay, type AssignSource, type DaySegment, type PanelItem } from '../model'
import type { EditCommit } from '../useScheduleEdits'
import { SegmentList, type BlockInfo, type PanelSegment, type SegmentHandlers } from './SegmentList'
import { TimesCard } from './TimesCard'
import { EmployeeRow } from './EmployeeRow'
import { SegmentFields } from './SegmentFields'
import { AssignmentBanner, PanelFooter, PanelTabs } from './parts'
import { LeaveEntry, LeaveTypeField, type LeaveRequest } from './LeaveEntry'
import { ReadOnlyFields } from './ReadOnlyFields'
import { WarningStack } from './Warnings'
import { dayWarnings } from '../warnings'
import { segmentDetails } from './options'
import { BranchSelect } from './BranchSelect'
import { SHOW_ASSIGNMENT_BRANCH } from '../../../tokens/workforce'
import { formatSpan } from './format'
import { DraftForm } from './DraftForm'
import { blankDetails, draftChips, draftLabel, newDraft, type Draft } from './draft'
import { AttachmentsHint, AttachmentsTab } from './AttachmentsTab'
import { attachmentCount, attachmentsOf, EMPTY_DAY_KINDS, type Attachments } from '../attachments'
import classes from '../WorkforcePanel.module.css'

type DayItem = Extract<PanelItem, { kind: 'day' }>
type Preview = (action: string) => void

const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 8)}`
const isLeave = (segment: Segment) => segmentKind(segment) === 'leave'

/** "08:00–17:00" for a set of segments */
const spanOf = (segments: WorkforceSegment[]) => {
  const hours = segments.map(segmentHours)
  return formatSpan(Math.min(...hours.map((item) => item.start)), Math.max(...hours.map((item) => item.end)))
}

/** After a save: did the edited segment leave its block, or join another one? */
function moveNote(before: DaySegment[], after: Chip[], next: DaySegment[], id: string): string | null {
  const old = before.find((item) => item.segment.id === id)
  if (!old) return null
  const oldMates = before.filter((item) => item.from === old.from && item.segment.id !== id).map((item) => item.segment.id)
  const block = after.find((chip) => chip.segments.some((segment: WorkforceSegment) => segment.id === id))
  const mates = (block?.segments ?? []).map((segment: WorkforceSegment) => segment.id!).filter((mate) => mate !== id)
  const segmentsOf = (ids: string[]) => next.filter((item) => ids.includes(item.segment.id)).map((item) => item.segment)
  if (oldMates.length && !oldMates.some((mate) => mates.includes(mate))) return `Doesn’t touch ${spanOf(segmentsOf(oldMates))}. It shows on its own line.`
  const joined = mates.filter((mate) => !oldMates.includes(mate))
  if (joined.length) return `Touches ${spanOf(segmentsOf(joined))}, so it joins that line.`
  return null
}

/**
 * A person's day in the panel: every segment of the day in one list (each assignment's first segment as the root,
 * the segments that touch it indented), and one form below for the selected segment. Every change saves at once
 * and the grid follows; times that stop touching move the segment to a line of its own. A blank day shows a new
 * assignment instead (`DraftForm`), which the footer's Assign saves.
 */
export function DayEditor({ item, onEdit, onUndo, onPreview, onStatus, copying, onCopy }: {
  item: DayItem
  onEdit: (commit: EditCommit) => void
  onUndo: () => void
  onPreview: Preview
  /** Says what Assign did, in the demo's status line */
  onStatus: (text: string) => void
  copying: boolean
  onCopy: (source: AssignSource | null) => void
}) {
  const { member, watch, day } = item
  const items = flattenDay(item.blocks)
  const blocks = item.blocks.map((_, index) => items.filter((entry) => entry.from === index).map((entry) => entry.segment))
  const key = dayKey(member.id, day)
  const people = usePanelPeople()

  const [selectedId, setSelectedId] = useState<string | null>((blocks[item.line] ?? blocks[0])?.[0]?.id ?? null)
  /*
   * The panel and the grid select the same assignment. Selecting another line of this day in the grid selects its
   * first segment here; selecting a segment of another assignment here (or adding one) selects its line in the grid.
   */
  const [gridLine, setGridLine] = useState(item.line)
  if (gridLine !== item.line) {
    setGridLine(item.line)
    const segments = blocks[item.line]
    if (segments && !segments.some((segment) => segment.id === selectedId)) setSelectedId(segments[0].id)
  }
  const follow = useRef(false)
  const selectSegment = (id: string | null) => {
    follow.current = true
    setSelectedId(id)
  }
  const [note, setNote] = useState<{ id: string; text: string; undo: boolean } | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)
  /** A blank day's new assignment, until Assign saves it, and the branch picked for it (null: the home branch) */
  const [draft, setDraft] = useState<Draft>(() => newDraft(dayKey(item.member.id, item.day)))
  const [newBranch, setNewBranch] = useState<string | null>(null)
  const blank = item.blocks.length === 0

  const selected = items.find((entry) => entry.segment.id === selectedId)?.segment ?? items[0]?.segment ?? null

  /** Regroup and save. Returns an error and saves nothing when segments clash. */
  const save = (next: DaySegment[], focusId?: string): string | null => {
    const result = regroupDay(item.blocks, next, focusId)
    if (result.error) return result.error
    const text = focusId ? moveNote(items, result.chips, next, focusId) : null
    setNote(text && focusId ? { id: focusId, text, undo: true } : null)
    onEdit({ days: [[key, result.chips]] })
    return null
  }

  const patch = (id: string, change: Partial<WorkforceSegment>) => {
    const error = save(items.map((entry) => (entry.segment.id === id ? { ...entry, segment: { ...entry.segment, ...change } } : entry)))
    if (error) setNote({ id, text: `${error}. Not saved.`, undo: false })
  }

  const handlers: SegmentHandlers = {
    onPatch: patch,
    onDelete: (id) => {
      save(items.filter((entry) => entry.segment.id !== id))
      if (selectedId === id) setSelectedId(null)
    },
    onPreview,
  }

  /** The working segment that ends last, among `entries` */
  const latest = (entries: DaySegment[]) => entries
    .filter((entry) => !isLeave(entry.segment))
    .reduce<DaySegment | null>((last, entry) => (!last || segmentHours(entry.segment).end > segmentHours(last.segment).end ? entry : last), null)

  /** A new segment touches the day's last one, unless that is locked: then it starts an hour later. */
  const addSegment = () => {
    const id = newId('n')
    const last = latest(items.filter((entry) => !item.blocks[entry.from].locked))
    const other = last ? null : latest(items)
    const segment: PanelSegment = last
      ? { id, code: last.segment.code, start: segmentHours(last.segment).end, end: segmentHours(last.segment).end + 1 }
      : other
        ? { id, code: watch.code, start: segmentHours(other.segment).end + 1, end: segmentHours(other.segment).end + 2 }
        : { id, code: watch.code, start: watch.start, end: watch.end }
    const error = save([...items, { segment, from: last ? last.from : item.blocks.length }], id)
    if (error) onPreview(`Add segment (${error})`)
    else selectSegment(id)
  }

  const deleteBlock = (index: number) => {
    setNote(null)
    onEdit({ days: [[key, item.blocks.filter((_, b) => b !== index)]] })
  }

  /**
   * Moves an assignment to another day, or to another person on this day. It joins what's there (touching
   * segments make one block) and refuses to overlap. The panel then follows it to its new cell.
   */
  const moveBlock = (index: number, to: number, toMember = member) => {
    if (to === day && toMember.id === member.id) return
    const target = toMember.chips(to)
    const moved = item.blocks[index].segments.map((segment) => ({ segment: { ...segment, id: newId('m') }, from: target.length }))
    const result = regroupDay([...target, item.blocks[index]], [...flattenDay(target), ...moved])
    const where = toMember.id === member.id ? formatHeader(to) : shortName(toMember)
    if (result.error) {
      const error = result.error[0].toLowerCase() + result.error.slice(1)
      setNote({ id: blocks[index][0].id, text: `Can’t move to ${where}: ${toMember.id === member.id ? 'on that day ' : ''}it ${error}.`, undo: false })
      return
    }
    setNote(null)
    onEdit({ days: [[key, item.blocks.filter((_, b) => b !== index)], [dayKey(toMember.id, to), result.chips]] })
    people.onMoved?.(
      { member: toMember.id, day: to, segment: moved[0].segment.id },
      `Moved ${blocks[index][0].code} ${spanOf(blocks[index])} to ${toMember.id === member.id ? formatHeader(to) : `${shortName(toMember)}, ${formatHeader(to)}`}. Undo reverts it.`,
    )
  }

  /** Picking another employee moves the selected assignment to them, on this day */
  const reassign = (id: string | null) => {
    const to = id ? people.member(id) : undefined
    if (to && selectedBlock >= 0) moveBlock(selectedBlock, day, to)
  }

  /**
   * Branch belongs to the assignment: another branch makes it out of branch (muted, not counted in staffing).
   * Changing it resets the assignment's fields as on a blank cell: Location from the Activity, the rest empty.
   * Activities, times and attachments stay.
   */
  const setBranch = (value: string | null) => {
    if (!value || selectedBlock < 0 || !selectedChip) return
    const branch = value === HOME_BRANCH ? undefined : value
    if (selectedChip.branch === branch) return
    const seed = `${key}:${branch ?? HOME_BRANCH}`
    onEdit({
      days: [[key, item.blocks.map((chip, index) => {
        if (index !== selectedBlock) return chip
        const next = { ...chip, segments: chip.segments.map((segment: WorkforceSegment) => ({ ...segment, details: blankDetails(segment.code, seed) })) }
        if (branch) next.branch = branch
        else delete next.branch
        return next
      })]],
    })
    setNote({ id: blocks[selectedBlock][0].id, text: 'New branch, so its fields start over.', undo: true })
  }

  const blockOf = (id: string | undefined) => blocks.findIndex((segments) => segments.some((segment) => segment.id === id))
  const selectedBlock = blockOf(selected?.id)
  // After the panel picked a segment, the grid selects the line that holds it
  const { onSelectLine } = people
  useEffect(() => {
    if (!follow.current) return
    follow.current = false
    if (selectedBlock >= 0 && selectedBlock !== item.line) onSelectLine?.(member.id, day, selectedBlock)
  }, [selectedBlock, item.line, member.id, day, onSelectLine])
  const selectedChip = item.blocks[selectedBlock] ?? null
  /** Set outside scheduling (e.g. a court date): shown, not edited */
  const readOnly = !!selectedChip?.locked
  const noteBlock = note ? blockOf(note.id) : -1
  const warnings = dayWarnings(member, day)
  const blockInfo: BlockInfo[] = item.blocks.map((chip, index) => {
    const titles = warnings.filter((warning) => warning.blocks.includes(index)).map((warning) => warning.title)
    return {
      tag: chip.locked ? `Set by ${chip.locked}` : chip.branch ? 'Out of branch' : chip.outOfUnit ? chip.unit ?? 'Another unit' : undefined,
      readOnly: !!chip.locked,
      warning: titles.length ? titles.join('; ') : undefined,
    }
  })

  /* Leave: part of the day starts on the selected assignment (or the day's first one that isn't locked) */
  const ownBlocks = item.blocks.map((_, index) => index).filter((index) => !item.blocks[index].locked)
  const leaveBlock = !readOnly && selectedBlock >= 0 ? selectedBlock : ownBlocks[0] ?? -1
  const leaveSpan = leaveBlock >= 0
    ? (() => {
      const hours = blocks[leaveBlock].map(segmentHours)
      return { start: Math.min(...hours.map((h) => h.start)), end: Math.max(...hours.map((h) => h.end)) }
    })()
    : { start: watch.start, end: watch.end }
  const replaces = ownBlocks.length ? ownBlocks.map((index) => `${blocks[index][0].code} ${spanOf(blocks[index])}`).join(' and ') : null

  const addLeave = (leave: LeaveRequest): string | null => {
    const id = newId('l')
    if (leave.allDay) {
      const segment: PanelSegment = { id, code: leave.code, start: 0, end: 24 }
      setNote(null)
      onEdit({ days: [[key, [{ segments: [segment] }, ...item.blocks.filter((chip) => chip.locked)]]] })
    } else {
      const error = save([...items, { segment: { id, code: leave.code, start: leave.start, end: leave.end }, from: item.blocks.length }])
      if (error) return error
    }
    selectSegment(id)
    setLeaveOpen(false)
    return null
  }

  /** Copy to other cells: copy mode with the selected assignment */
  const startCopy = () => {
    if (selectedChip) onCopy({ chip: selectedChip, from: `${shortName(member)}, ${formatHeader(day)}` })
  }

  /** Assign: save a blank day's new assignment. The panel then shows it like any filled day. */
  const assign = () => {
    setDraft(newDraft(key))
    setNewBranch(null)
    onEdit({ days: [[key, draftChips(draft, newBranch)]] })
    onStatus(`Assigned ${draftLabel(draft)} to ${shortName(member)}, ${formatHeader(day)}. Undo reverts it.`)
  }

  const form = selected && (() => {
    const unit = selectedChip?.outOfUnit ? selectedChip.unit ?? watch.unit : watch.unit
    const details = segmentDetails(selected, unit, `${key}:${selected.id}`)
    if (readOnly) return <ReadOnlyFields segment={selected} details={details} day={day} />
    const hours = segmentHours(selected)
    const setDetails = (change: Partial<SegmentDetails>) => patch(selected.id, { details: { ...details, ...change } })
    const leave = isLeave(selected)
    return (
      <>
        <TimesCard
          key={selected.id}
          start={hours.start}
          end={hours.end}
          day={day}
          onTimes={(start, end) => save(items.map((entry) => (entry.segment.id === selected.id ? { ...entry, segment: { ...entry.segment, start, end } } : entry)), selected.id)}
          onMoveDay={(to) => moveBlock(selectedBlock, to)}
          actual={leave ? null : details.actual}
          warnLong={!leave}
          onActual={leave ? undefined : (actual) => setDetails({ actual })}
        />
        {leave
          ? <LeaveTypeField code={selected.code} onCode={(code) => patch(selected.id, { code })} />
          : <SegmentFields code={selected.code} onCode={(code) => patch(selected.id, { code })} details={details} scheduled={hours} onChange={setDetails} />}
      </>
    )
  })()

  const details = (
    <div className={classes.body}>
      <AssignmentBanner chip={selectedChip} />
      <EmployeeRow
        value={member.id}
        day={day}
        onChange={reassign}
        readOnly={readOnly || selectedBlock < 0}
        hint={readOnly || selectedBlock < 0 ? undefined : 'Pick someone else to move this assignment to them'}
        onPreview={onPreview}
      />
      <WarningStack warnings={warnings} onSelectBlock={(index) => { if (blocks[index]?.[0]) selectSegment(blocks[index][0].id) }} />
      {blank && !leaveOpen && (
        <DraftForm
          value={draft}
          onChange={setDraft}
          branch={newBranch ?? HOME_BRANCH}
          onBranch={(value) => setNewBranch(value === HOME_BRANCH ? null : value)}
          seed={key}
          day={day}
          onPreview={onPreview}
        />
      )}
      {blank && leaveOpen && <LeaveEntry span={leaveSpan} replaces={replaces} onAdd={addLeave} onCancel={() => setLeaveOpen(false)} />}
      {!blank && (
        <>
          {SHOW_ASSIGNMENT_BRANCH && <BranchSelect value={selectedChip?.branch ?? HOME_BRANCH} onChange={setBranch} readOnly={readOnly} />}
          <Stack gap={4}>
            <SegmentList
              blocks={blocks}
              selectedId={selected?.id ?? null}
              onSelect={selectSegment}
              handlers={handlers}
              note={note && noteBlock >= 0 ? { block: noteBlock, text: note.text, onUndo: note.undo ? () => { setNote(null); onUndo() } : undefined } : null}
              blockActions={{ day, onMove: moveBlock, onDelete: deleteBlock }}
              blockInfo={blockInfo}
            />
            <Button variant="subtle" size="xs" leftSection={<Plus size={14} aria-hidden="true" />} className={classes.linkButton} onClick={addSegment}>
              Add segment
            </Button>
          </Stack>
          {leaveOpen
            ? <LeaveEntry span={leaveSpan} replaces={replaces} onAdd={addLeave} onCancel={() => setLeaveOpen(false)} />
            : form}
        </>
      )}
    </div>
  )

  /* Attachments belong to the selected assignment (block). An empty day holds tasks and a note of its own. */
  const attachments = blank ? item.held : attachmentsOf(selectedChip)
  const setAttachments = (next: Attachments) => {
    if (blank) onEdit({ dayAttachments: [[key, next]] })
    else onEdit({ days: [[key, item.blocks.map((chip, index) => (index === selectedBlock ? { ...chip, attachments: next } : chip))]] })
  }
  const attachmentsTab = blank
    ? (
      <AttachmentsTab
        value={attachments}
        onChange={setAttachments}
        day={day}
        kinds={EMPTY_DAY_KINDS}
        notePlaceholder="Add a note for this day…"
        header={<AttachmentsHint>No assignment yet, so the day holds tasks and a note. Tags and assets need an assignment. Once one is assigned, these move onto it.</AttachmentsHint>}
      />
    )
    : (
      <AttachmentsTab
        value={attachments}
        onChange={setAttachments}
        day={day}
        readOnly={readOnly}
        header={(
          <>
            {readOnly && <AssignmentBanner chip={selectedChip} />}
            {blocks.length > 1 && (
              <Select
                label="Assignment"
                description="Each assignment on this day has its own."
                data={blocks.map((segments, index) => ({ value: String(index), label: `${segments[0].code} ${spanOf(segments)}` }))}
                value={String(selectedBlock)}
                onChange={(value) => { if (value !== null) selectSegment(blocks[Number(value)][0].id) }}
                allowDeselect={false}
                classNames={{ input: 'tabular' }}
              />
            )}
          </>
        )}
      />
    )

  return (
    <>
      <PanelTabs details={details} attachments={attachmentsTab} count={attachmentCount(attachments)} note={attachments.note} />
      <PanelFooter
        onPreview={onPreview}
        onAssign={blank && !leaveOpen ? assign : undefined}
        onCopy={!blank && selectedChip && !readOnly ? (copying ? () => onCopy(null) : startCopy) : undefined}
        copying={copying}
        onLeave={() => setLeaveOpen(true)}
        canLeave={!leaveOpen}
        deleteLabel={selectedChip?.segments.every(isLeave) ? 'Delete leave' : 'Delete assignment'}
        onDelete={selectedBlock >= 0 && !readOnly ? () => deleteBlock(selectedBlock) : undefined}
      />
    </>
  )
}
