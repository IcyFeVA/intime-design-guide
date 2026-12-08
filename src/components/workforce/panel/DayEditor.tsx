import { useEffect, useRef, useState } from 'react'
import { Select, Stack } from '@mantine/core'
import { formatHeader, segmentHours, segmentKind, type Segment } from '../../schedule/data'
import { dayKey, HOME_BRANCH, isAllDayLeave, shortName, watches, withReminder, type SegmentDetails, type WorkforceSegment } from '../data'
import { usePanelPeople } from './people'
import { flattenDay, regroupDay, reorderSegments, type AssignSource, type DaySegment, type PanelItem } from '../model'
import type { EditCommit } from '../useScheduleEdits'
import { SegmentActions, SegmentList, type BlockInfo, type PanelSegment, type SegmentHandlers } from './SegmentList'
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
import { blankDetails, draftChips, draftLabel, draftReady, newDraft, type Draft } from './draft'
import { AttachmentsHint, AttachmentsTab } from './AttachmentsTab'
import { attachmentCount, attachmentsOf, EMPTY_DAY_KINDS, type Attachments } from '../attachments'
import { describeReminder, type ReminderValue } from '../../calendar/reminders'
import { ReminderModal } from './ReminderModal'
import { leavePosts, leavePostShifts } from './leavePost'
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

/**
 * A person's day in the panel: every segment of the day in one list (each assignment's first segment as the root,
 * the segments that touch it indented), and one form below for the selected segment. Every change saves at once
 * and the grid follows; times that stop touching move the segment to a line of its own. A blank day shows a new
 * assignment instead (`DraftForm`), which the footer's Assign saves.
 */
export function DayEditor({ item, defaultActivity = null, onActivity, onEdit, onUndo, onPreview, onStatus, copying, onCopy }: {
  item: DayItem
  /** What a blank day's new assignment starts with: the last activity selected (none: empty) */
  defaultActivity?: string | null
  /** The selected segment's Activity (a filled day), so blank cells can start with it */
  onActivity?: (code: string) => void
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
  const [draft, setDraft] = useState<Draft>(() => newDraft(dayKey(item.member.id, item.day), defaultActivity))
  const [newBranch, setNewBranch] = useState<string | null>(null)
  const blank = item.blocks.length === 0

  const selected = items.find((entry) => entry.segment.id === selectedId)?.segment ?? items[0]?.segment ?? null

  /** Regroup and save, with `extra` in the same commit (one undo step). Returns an error and saves nothing when segments clash. */
  const save = (next: DaySegment[], extra: Omit<EditCommit, 'days'> = {}): string | null => {
    const result = regroupDay(item.blocks, next)
    if (result.error) return result.error
    setNote(null)
    onEdit({ ...extra, days: [[key, result.chips]] })
    return null
  }

  const patch = (id: string, change: Partial<WorkforceSegment>) => {
    const error = save(items.map((entry) => (entry.segment.id === id ? { ...entry, segment: { ...entry.segment, ...change } } : entry)))
    if (error) setNote({ id, text: `${error}. Not saved.`, undo: false })
  }

  /* Reminders: each segment can have one, added and edited from its ⋯ menu. Saved like any edit, so Undo reverts it. */
  const [reminderId, setReminderId] = useState<string | null>(null)
  const reminderSegment = reminderId ? items.find((entry) => entry.segment.id === reminderId)?.segment : undefined
  const reminderAbout = reminderSegment
    ? `${reminderSegment.code} ${formatSpan(segmentHours(reminderSegment).start, segmentHours(reminderSegment).end)}, ${formatHeader(day)}`
    : ''
  const saveReminder = (reminder: ReminderValue | undefined) => {
    if (!reminderSegment) return
    const had = !!reminderSegment.reminder
    const error = save(items.map((entry) => {
      return entry.segment.id === reminderSegment.id ? { ...entry, segment: withReminder(entry.segment, reminder) } : entry
    }))
    if (!error) {
      onStatus(reminder
        ? `${had ? 'Reminder changed' : 'Reminder added'} for ${shortName(member)}: ${describeReminder(reminder)} ${reminderAbout}. Undo reverts it.`
        : `Removed the reminder on ${reminderAbout}. Undo reverts it.`)
    }
    setReminderId(null)
  }

  const handlers: SegmentHandlers = {
    onPatch: patch,
    onReminder: setReminderId,
    onCancel: (ids, cancelled) => {
      save(items.map((entry) => (ids.includes(entry.segment.id) ? { ...entry, segment: { ...entry.segment, cancelled } } : entry)))
    },
    onDelete: (id) => {
      save(items.filter((entry) => entry.segment.id !== id))
      if (selectedId === id) setSelectedId(null)
    },
    onPreview,
    onReorder: (id, targetId) => { save(reorderSegments(items, id, targetId)) },
  }

  /** The working segment that ends last, among `entries` */
  const latest = (entries: DaySegment[]) => entries
    .filter((entry) => !isLeave(entry.segment))
    .reduce<DaySegment | null>((last, entry) => (!last || segmentHours(entry.segment).end > segmentHours(last.segment).end ? entry : last), null)

  const inheritedCode = (root: WorkforceSegment | undefined, last: WorkforceSegment) => (root && !isLeave(root) ? root.code : last.code)
  /** A block's first segment: its root, whose Activity new segments take */
  const rootOf = (block: number) => items.find((entry) => entry.from === block)?.segment

  /**
   * A new segment touches the day's last one, unless that is locked: then it starts an hour later. It takes the
   * Activity of the block it joins (its root; the last segment's when the root is leave).
   */
  const addSegment = () => {
    const id = newId('n')
    const last = latest(items.filter((entry) => !item.blocks[entry.from].locked))
    const other = last ? null : latest(items)
    const segment: PanelSegment = last
      ? { id, code: inheritedCode(rootOf(last.from), last.segment), start: segmentHours(last.segment).end, end: segmentHours(last.segment).end + 1 }
      : other
        ? { id, code: watch.code, start: segmentHours(other.segment).end + 1, end: segmentHours(other.segment).end + 2 }
        : { id, code: watch.code, start: watch.start, end: watch.end }
    const error = save([...items, { segment, from: last ? last.from : item.blocks.length }])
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

  /**
   * Shows an assignment in the next (1) or previous (-1) day's cell, or back in its own (0), as the current app's
   * arrows do. It stays on this day: its hours, coverage and warnings don't move. The grid selection follows the cell.
   */
  const showOn = (index: number, offset: number) => {
    const chip = item.blocks[index]
    if (!chip || (chip.displayOffset ?? 0) === offset) return
    // Its segments keep the panel's ids, so the grid can find the cell where it shows now
    const next = { ...chip, segments: blocks[index] }
    if (offset) next.displayOffset = offset
    else delete next.displayOffset
    setNote(null)
    onEdit({ days: [[key, item.blocks.map((block, b) => (b === index ? next : block))]] })
    const what = `${blocks[index][0].code} ${spanOf(blocks[index])}`
    people.onMoved?.(
      { member: member.id, day, segment: blocks[index][0].id },
      offset
        ? `${what} now shows on ${formatHeader(day + offset)}. It stays on ${formatHeader(day)}, where its hours count. Undo reverts it.`
        : `${what} shows on its own day, ${formatHeader(day)}, again. Undo reverts it.`,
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

  /**
   * Unit belongs to the assignment: picking one sets it on each of its segments. Another watch's unit makes it out of
   * unit (striped here, and the person gets a row in that unit's section, `syncUnit`); the home unit makes it ordinary.
   */
  const setUnit = (unit: string, details: SegmentDetails) => {
    const chip = item.blocks[selectedBlock]
    onEdit({
      days: [[key, item.blocks.map((block, index) => (index !== selectedBlock ? block : {
        ...block,
        segments: block.segments.map((segment: WorkforceSegment, at) => {
          const { id } = blocks[index][at]
          return id === selected?.id
            ? { ...segment, id, details }
            : { ...segment, id, details: { ...segmentDetails(segment, block.outOfUnit ? block.unit ?? watch.unit : watch.unit, `${key}:${id}`), unit } }
        }),
      }))]],
    })
    const home = unit === watch.unit
    if (home === !chip.outOfUnit && (home || chip.unit === unit)) return
    const section = watches.some((other) => other.unit === unit) ? ` ${shortName(member)} also shows in its section.` : ''
    setNote({ id: blocks[selectedBlock][0].id, text: home ? `Back in ${watch.unit}.` : `Worked for ${unit} (out of unit).${section}`, undo: true })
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

  /* The selected segment's Activity is what the next blank cell starts with */
  const selectedCode = blank ? null : selected?.code
  useEffect(() => {
    if (selectedCode) onActivity?.(selectedCode)
  }, [selectedCode, onActivity])
  const noteBlock = note ? blockOf(note.id) : -1
  const warnings = dayWarnings(member, day)
  const blockInfo: BlockInfo[] = item.blocks.map((chip, index) => {
    const titles = warnings.filter((warning) => warning.blocks.includes(index)).map((warning) => warning.title)
    return {
      tag: chip.locked ? `Set by ${chip.locked}` : chip.branch ? 'Out of branch' : chip.outOfUnit ? chip.unit ?? 'Another unit' : undefined,
      readOnly: !!chip.locked,
      warning: titles.length ? titles.join('; ') : undefined,
      offset: chip.displayOffset,
    }
  })

  /* Leave: part of the day starts on the selected assignment (or the day's first one that isn't locked) */
  const ownBlocks = item.blocks.map((_, index) => index).filter((index) => !item.blocks[index].locked)
  const leaveBlock = !readOnly && selectedBlock >= 0 ? selectedBlock : ownBlocks[0] ?? -1
  const leaveSpan = leaveBlock >= 0
    ? (() => {
      const working = blocks[leaveBlock].filter((segment) => !isAllDayLeave(segment))
      const hours = (working.length ? working : blocks[leaveBlock]).map(segmentHours)
      return { start: Math.min(...hours.map((h) => h.start)), end: Math.max(...hours.map((h) => h.end)) }
    })()
    : { start: watch.start, end: watch.end }
  const replaces = ownBlocks.length ? ownBlocks.map((index) => `${blocks[index][0].code} ${spanOf(blocks[index])}`).join(' and ') : null

  /**
   * Part of the day nests in the assignment it overlaps. All day goes first in the day's first assignment (no new
   * line); the day's assignments stay, on leave (leave takes precedence, as on Day Details).
   */
  const addLeave = (leave: LeaveRequest, post: boolean): string | null => {
    const id = newId('l')
    const segment: PanelSegment = leave.allDay ? { id, code: leave.code, start: 0, end: 24 } : { id, code: leave.code, start: leave.start, end: leave.end }
    const shifts = post ? leavePostShifts(leavePosts(item.blocks, leave, watch.unit, key), day, watch.id, () => newId(`post-${day}-`)) : []
    const error = save([...items, { segment, from: item.blocks.length }], { open: shifts.map((shift) => [shift.id, { created: shift }]) })
    if (error) return error
    selectSegment(id)
    setLeaveOpen(false)
    if (shifts.length) {
      const posted = shifts.map((shift) => `${shift.code} ${formatSpan(shift.start, shift.end)}`).join(' and ')
      onStatus(`Added ${leave.code} for ${shortName(member)}, ${formatHeader(day)}, and posted ${posted} as a live shift for sign-up. Undo reverts both.`)
    }
    return null
  }
  /** What Post would post for a leave: the working hours it takes, if any. Not on a blank day: there's nothing to cover. */
  const postsFor = blank ? undefined : (leave: LeaveRequest) =>
    leavePosts(item.blocks, leave, watch.unit, key).map((post) => `${post.code} ${formatSpan(post.start, post.end)}`)

  /** Copy to other cells: copy mode with the selected assignment */
  const startCopy = () => {
    if (selectedChip) onCopy({ chip: selectedChip, from: `${shortName(member)}, ${formatHeader(day)}` })
  }

  /** Assign: save a blank day's new assignment. The panel then shows it like any filled day. */
  const assign = () => {
    setDraft(newDraft(key, defaultActivity))
    setNewBranch(null)
    onEdit({ days: [[key, draftChips(draft, newBranch)]] })
    onStatus(`Assigned ${draftLabel(draft)} to ${shortName(member)}, ${formatHeader(day)}. Undo reverts it.`)
  }

  const form = selected && (() => {
    const unit = selectedChip?.outOfUnit ? selectedChip.unit ?? watch.unit : watch.unit
    const details = segmentDetails(selected, unit, `${key}:${selected.id}`)
    if (readOnly) return <ReadOnlyFields segment={selected} details={details} day={day} />
    const hours = segmentHours(selected)
    const setDetails = (change: Partial<SegmentDetails>) => {
      if (change.unit && change.unit !== details.unit && selectedBlock >= 0) setUnit(change.unit, { ...details, ...change })
      else patch(selected.id, { details: { ...details, ...change } })
    }
    const leave = isLeave(selected)
    return (
      <>
        <TimesCard
          key={selected.id}
          start={hours.start}
          end={hours.end}
          day={day}
          onTimes={(start, end) => save(items.map((entry) => (entry.segment.id === selected.id ? { ...entry, segment: { ...entry.segment, start, end } } : entry)))}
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
              blockActions={{ day, onMove: moveBlock, onShowOn: showOn }}
              blockInfo={blockInfo}
            />
            <SegmentActions blocks={blocks} selectedId={selected?.id ?? null} onAdd={addSegment} onReorder={handlers.onReorder!} readOnly={readOnly} />
          </Stack>
          {leaveOpen
            ? <LeaveEntry span={leaveSpan} replaces={replaces} onAdd={addLeave} onCancel={() => setLeaveOpen(false)} postsFor={postsFor} />
            : form}
        </>
      )}
      <ReminderModal
        opened={reminderSegment !== undefined}
        name={shortName(member)}
        about={reminderAbout}
        value={reminderSegment?.reminder}
        onClose={() => setReminderId(null)}
        onSave={saveReminder}
        onRemove={() => saveReminder(undefined)}
      />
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
        canAssign={draftReady(draft)}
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
