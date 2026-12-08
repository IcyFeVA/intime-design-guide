import { Fragment, useState, type DragEvent, type ReactNode } from 'react'
import { ActionIcon, Anchor, Button, Group, Menu, Popover, Text, Tooltip, UnstyledButton } from '@mantine/core'
import { DatePicker } from '@mantine/dates'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Ban, Bell, BellPlus, Lock, Plus, CalendarArrowUp, CalendarCheck, CornerDownRight, Ellipsis, Radio, RotateCcw, Trash2, TreePalm, TriangleAlert, UserSearch } from 'lucide-react'
import { shiftCodeMap } from '../../../tokens/schedule'
import { formatDuration, formatHeader, segmentHours, segmentKind } from '../../schedule/data'
import { isAllDayLeave, leaveCover, spanHours, type LeaveCover, type Span, type WorkforceSegment } from '../data'
import { codeFill, formatActual, formatSpan, fromIso, toIso } from './format'
import { describeReminder } from '../../calendar/reminders'
import classes from '../WorkforcePanel.module.css'

export type PanelSegment = WorkforceSegment & { id: string }

export interface SegmentHandlers {
  /** Save other changes than times: code, cancelled, details */
  onPatch: (id: string, patch: Partial<WorkforceSegment>) => void
  onDelete?: (id: string) => void
  onPreview: (action: string) => void
  /** Find an employee (e.g. the Fill dialog for an open shift). Missing: preview only. */
  onFind?: () => void
  /**
   * Cancels or restores these segments in one save: a root and the segments below it (leave stays as it is).
   * Missing: `onPatch` on the one segment.
   */
  onCancel?: (ids: string[], cancelled: boolean) => void
  /** Moves a child segment to where another child of its block is (drag and drop). Missing: no dragging. */
  onReorder?: (id: string, targetId: string) => void
  /** Opens the segment's reminder: Add reminder… or Edit reminder… on a working segment's ⋯ menu. Missing: no reminders. */
  onReminder?: (id: string) => void
}

/** What the list shows about an assignment besides its segments */
export interface BlockInfo {
  /** Where it's worked, under the root row's times: "Special Ops" (out of unit), "Out of branch", or who locked it */
  tag?: string
  /** Locked (set outside scheduling): rows can be selected, but have no actions, and the tag gets a lock */
  readOnly?: boolean
  /** Warnings about the assignment, joined: its root row gets a ⚠ */
  warning?: string
  /** Shown in the next (1) or previous (-1) day's cell, though it stays on its own day (`Chip.displayOffset`) */
  offset?: number
}

/** Whole-block actions on a root row's menu */
export interface BlockActions {
  day: number
  onMove: (block: number, toDay: number) => void
  /**
   * Shows the assignment in the next (1) or previous (-1) day's cell, or back in its own (0). It stays on its day:
   * hours, coverage and warnings don't change. Missing: not offered.
   */
  onShowOn?: (block: number, offset: number) => void
}

const isLeave = (segment: WorkforceSegment) => segmentKind(segment) === 'leave'

const leaveName = (code: string) => shiftCodeMap[code]?.label ?? code
/** A block without its all-day leave (shown apart, above it): the activities, with their own root first */
const activities = (block: PanelSegment[]) => (block[0] && isAllDayLeave(block[0]) ? block.slice(1) : block)
const spansLabel = (spans: Span[]) => spans.map((span) => formatSpan(span.start, span.end)).join(', ')

/**
 * The whole block, hours first so they survive truncation: "12h total · 07:00–19:00", or "5h worked · 3h leave · 08:00–16:00".
 * A nested segment's hours count once (`ownSpans`), and leave anywhere that day takes its hours off the work it overlaps.
 */
function blockTotal(segments: PanelSegment[], cover: (segment: PanelSegment) => LeaveCover) {
  const hours = segments.map(segmentHours)
  const span = formatSpan(Math.min(...hours.map((item) => item.start)), Math.max(...hours.map((item) => item.end)))
  const working = segments.filter((segment) => !isLeave(segment) && !segment.cancelled)
  const sum = (list: PanelSegment[], hoursOf: (item: LeaveCover) => number) => list.reduce((total, segment) => total + hoursOf(cover(segment)), 0)
  if (!working.length) return `${formatDuration(sum(segments.filter(isLeave), (item) => item.own))} total · ${span}`
  const worked = sum(working, (item) => item.worked)
  const leave = sum(working, (item) => item.own - item.worked)
  return leave ? `${formatDuration(worked)} worked · ${formatDuration(leave)} leave · ${span}` : `${formatDuration(worked)} total · ${span}`
}

/** How leave shows on a row, as on Day Details */
type RowLeave =
  /** A working segment that leave takes all of: it keeps its hours, in the leave fill, as "Vacation from: PatD" */
  | { kind: 'on-leave'; leave: string }
  /** A working segment that leave takes part of: the hours that remain */
  | { kind: 'cut'; leave: string; remaining: Span[]; taken: Span[] }
  /** A leave segment: the activities it takes precedence over */
  | { kind: 'replaces'; codes: string[] }

/**
 * A day's segments as a list. Each block (touching segments, one grid cell) starts with its first segment as the
 * root; the segments that touch it are indented below. A block that doesn't touch starts a new root. Click a row
 * to edit it in the form below the list.
 */
export function SegmentList({ blocks, selectedId, onSelect, handlers, note, blockActions, blockInfo = [], mixedTimes }: {
  blocks: PanelSegment[][]
  selectedId: string | null
  onSelect: (id: string) => void
  handlers: SegmentHandlers
  /** Shown under a block after a save moved a segment: what happened, and Undo */
  note?: { block: number; text: string; onUndo?: () => void } | null
  blockActions?: BlockActions
  /** Per block, in the same order */
  blockInfo?: BlockInfo[]
  /** Segments whose times differ across the selected cells (several cells): their times read "Mixed" */
  mixedTimes?: ReadonlySet<string>
}) {
  /* Drag and drop: a block's children (not its root) move among each other */
  const [drag, setDrag] = useState<{ block: number; id: string; over: string } | null>(null)
  const order = (block: number, id: string) => blocks[block].findIndex((segment) => segment.id === id)
  const dragProps = (block: number, segment: PanelSegment, root: boolean) => {
    if (root || !handlers.onReorder || blockInfo[block]?.readOnly || activities(blocks[block]).length < 3) return {}
    return {
      draggable: true,
      onDragStart: (event: DragEvent) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', segment.id)
        setDrag({ block, id: segment.id, over: segment.id })
      },
      onDragOver: (event: DragEvent) => {
        if (drag?.block !== block) return
        event.preventDefault()
        if (drag.over !== segment.id) setDrag({ ...drag, over: segment.id })
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault()
        if (drag?.block === block && drag.id !== drag.over) handlers.onReorder?.(drag.id, drag.over)
        setDrag(null)
      },
      onDragEnd: () => setDrag(null),
    }
  }
  const dropAt = (block: number, id: string) => {
    if (drag?.block !== block || drag.over !== id || drag.id === id) return undefined
    return order(block, drag.id) < order(block, id) ? 'below' : 'above'
  }
  /* Leave takes precedence over the activities it overlaps, in any block of the day (Day Details) */
  const all = blocks.flat()
  const covers = leaveCover(all)
  const coverOf = (segment: PanelSegment) => covers[all.indexOf(segment)]
  const rowLeave = (segment: PanelSegment): RowLeave | undefined => {
    const cover = coverOf(segment)
    if (isLeave(segment)) {
      const codes = [...new Set(cover.covers.map((index) => all[index].code).filter(Boolean))]
      return codes.length ? { kind: 'replaces', codes } : undefined
    }
    if (!cover.leave || mixedTimes) return undefined
    return cover.remaining.length ? { kind: 'cut', leave: cover.leave, remaining: cover.remaining, taken: cover.taken } : { kind: 'on-leave', leave: cover.leave }
  }
  return (
    <div className={classes.segmentList} role="list" aria-label="Segments">
      {blocks.map((all, block) => {
        /* An all-day leave sits apart, above the activities it takes precedence over, which keep their own root */
        const dayLeave = isAllDayLeave(all[0]) ? all[0] : null
        const segments = activities(all)
        return (
        <Fragment key={all[0].id}>
          {dayLeave && (
            <div className={classes.dayLeave} role="listitem" aria-label={`All-day ${leaveName(dayLeave.code)}`}>
              <SegmentRow
                segment={dayLeave}
                root
                dayLeave
                total={null}
                leave={rowLeave(dayLeave)}
                selected={dayLeave.id === selectedId}
                onSelect={() => onSelect(dayLeave.id)}
                handlers={handlers}
                readOnly={!!blockInfo[block]?.readOnly}
              />
              {segments.length > 0 && <div className={classes.dayLeaveDivider}><span>Activities on leave</span></div>}
            </div>
          )}
          {segments.length > 0 && (
          <div className={classes.blockGroup} role="listitem" aria-label={`Assignment ${blockTotal(segments, coverOf)}`}>
            {segments.map((segment, index) => (
              <SegmentRow
                key={segment.id}
                segment={segment}
                root={index === 0}
                total={index === 0 && segments.length > 1 && !segments.some((item) => mixedTimes?.has(item.id)) ? blockTotal(segments, coverOf) : null}
                leave={rowLeave(segment)}
                mixed={!!mixedTimes?.has(segment.id)}
                selected={segment.id === selectedId}
                onSelect={() => onSelect(segment.id)}
                handlers={handlers}
                blockMenu={index === 0 && blockActions ? { ...blockActions, block } : undefined}
                hasChildren={index === 0 && segments.length > 1}
                childIds={index === 0 ? segments.slice(1).filter((item) => !isLeave(item)).map((item) => item.id) : []}
                tag={index === 0 ? blockInfo[block]?.tag : undefined}
                warning={index === 0 ? blockInfo[block]?.warning : undefined}
                offset={index === 0 ? blockInfo[block]?.offset : undefined}
                readOnly={!!blockInfo[block]?.readOnly}
                dragging={drag?.id === segment.id}
                drop={dropAt(block, segment.id)}
                dragProps={dragProps(block, segment, index === 0)}
              />
            ))}
          </div>
          )}
          {note?.block === block && (
            <div className={classes.note} role="status">
              <Text size="sm" span>{note.text}</Text>
              {note.onUndo && <>{' '}<Anchor component="button" type="button" size="sm" fw={600} onClick={note.onUndo}>Undo</Anchor></>}
            </div>
          )}
        </Fragment>
        )
      })}
    </div>
  )
}

/** Scheduled times (only what's left when leave takes part of them, as on Day Details), struck through next to actual ones */
function Times({ segment, remaining }: { segment: PanelSegment; remaining?: Span[] }) {
  const { start, end } = segmentHours(segment)
  const scheduled = remaining ? spansLabel(remaining) : formatSpan(start, end)
  const actual = segment.details?.actual
  if (!actual) return <span className={classes.time}>{scheduled}</span>
  return (
    <span className={classes.time}>
      <s className={classes.scheduled}>{scheduled}</s> {formatActual(actual)}
    </span>
  )
}

function SegmentRow({ segment, root, dayLeave = false, hasChildren = false, childIds = [], total, leave, selected, onSelect, handlers, blockMenu, tag, warning, offset = 0, readOnly, mixed = false, dragging = false, drop, dragProps }: {
  segment: PanelSegment
  /** What the day's leave does to it, or what a leave takes precedence over */
  leave?: RowLeave
  /** An all-day leave, shown apart above the day's activities */
  dayLeave?: boolean
  /** A root with segments below it: it can't be deleted until they are */
  hasChildren?: boolean
  /** On a root: the working segments below it, which Cancel and Restore change along with it */
  childIds?: string[]
  /** Being dragged to another place in its block */
  dragging?: boolean
  /** Where a dragged segment would land: above or below this one */
  drop?: 'above' | 'below'
  /** Makes the row draggable (a child in a block with other children) */
  dragProps?: object
  root: boolean
  /** Times differ across the selected cells */
  mixed?: boolean
  /** The block's total, on a root row with indented segments */
  total: string | null
  selected: boolean
  onSelect: () => void
  handlers: SegmentHandlers
  blockMenu?: BlockActions & { block: number }
  tag?: string
  warning?: string
  /** On a root: the assignment shows in the next (1) or previous (-1) day's cell */
  offset?: number
  readOnly: boolean
}) {
  const [moving, setMoving] = useState(false)
  /** This segment's reminder, described: a bell after its times */
  const reminder = segment.reminder ? describeReminder(segment.reminder) : undefined
  /** Cancel or Restore: a root takes the segments below it along */
  const setCancelled = (cancelled: boolean) => {
    if (handlers.onCancel) handlers.onCancel([segment.id, ...childIds], cancelled)
    else handlers.onPatch(segment.id, { cancelled })
  }
  const { start, end } = segmentHours(segment)
  const name = segment.code ? shiftCodeMap[segment.code]?.label ?? segment.code : 'No activity'
  const span = mixed ? 'mixed times' : formatSpan(start, end)
  const cut = leave?.kind === 'cut' ? leave : null
  const leaveTag = !leave ? null
    : leave.kind === 'on-leave' ? `${leaveName(leave.leave)} from: ${segment.code}`
      : leave.kind === 'cut' ? `${leaveName(leave.leave)} ${spansLabel(leave.taken)}`
        : `Replaces ${leave.codes.join(', ')}`
  const shownOn = offset && blockMenu ? `Shown on ${formatHeader(blockMenu.day + offset)}` : null
  const leaveLabel = !leave ? ''
    : leave.kind === 'on-leave' ? `, on ${leaveName(leave.leave)}`
      : leave.kind === 'cut' ? `, cut back to ${spansLabel(leave.remaining)} by ${leaveName(leave.leave)}`
        : `, replaces ${leave.codes.join(', ')}`

  const action = (label: string, icon: ReactNode, onClick = () => handlers.onPreview(label)) => (
    <Tooltip label={label}>
      <ActionIcon variant="subtle" color="gray" size={28} aria-label={label} onClick={onClick}>{icon}</ActionIcon>
    </Tooltip>
  )

  const menu = (
    <Menu position="bottom-end">
      <Menu.Target>
        <Tooltip label="More actions">
          <ActionIcon variant="subtle" color="gray" size={28} aria-label={`More actions for ${segment.code || name} ${span}`}><Ellipsis size={16} /></ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        {blockMenu && (
          <>
            <Menu.Item leftSection={<CalendarArrowUp size={16} aria-hidden="true" />} onClick={() => setMoving(true)}>Move to another day…</Menu.Item>
            {blockMenu.onShowOn && (offset ? (
              <Menu.Item leftSection={<CalendarCheck size={16} aria-hidden="true" />} onClick={() => blockMenu.onShowOn?.(blockMenu.block, 0)}>
                Show on its own day
                <Text size="xs" c="dimmed">{formatHeader(blockMenu.day)}</Text>
              </Menu.Item>
            ) : (
              <>
                <Menu.Item leftSection={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => blockMenu.onShowOn?.(blockMenu.block, -1)}>
                  Show on previous day
                  <Text size="xs" c="dimmed">{formatHeader(blockMenu.day - 1)} · stays on {formatHeader(blockMenu.day)}</Text>
                </Menu.Item>
                <Menu.Item leftSection={<ArrowRight size={16} aria-hidden="true" />} onClick={() => blockMenu.onShowOn?.(blockMenu.block, 1)}>
                  Show on next day
                  <Text size="xs" c="dimmed">{formatHeader(blockMenu.day + 1)} · stays on {formatHeader(blockMenu.day)}</Text>
                </Menu.Item>
              </>
            ))}
            <Menu.Divider />
          </>
        )}
        {handlers.onReminder && !isLeave(segment) && (
          <Menu.Item leftSection={reminder ? <Bell size={16} aria-hidden="true" /> : <BellPlus size={16} aria-hidden="true" />} onClick={() => handlers.onReminder?.(segment.id)}>
            {reminder ? 'Edit reminder…' : 'Add reminder…'}
          </Menu.Item>
        )}
        {!isLeave(segment) && (segment.cancelled
          ? <Menu.Item leftSection={<RotateCcw size={16} aria-hidden="true" />} onClick={() => setCancelled(false)}>Restore segment</Menu.Item>
          : <Menu.Item leftSection={<Ban size={16} aria-hidden="true" />} onClick={() => setCancelled(true)}>Cancel segment</Menu.Item>)}
        {handlers.onDelete && (
          <Menu.Item color="red" leftSection={<Trash2 size={16} aria-hidden="true" />} onClick={() => handlers.onDelete?.(segment.id)} disabled={hasChildren}>
            Delete segment
            {hasChildren && <Text size="xs" c="dimmed">Delete the segments below it first</Text>}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  )

  return (
    <div
      className={classes.row}
      data-root={root || undefined}
      data-selected={selected || undefined}
      data-cancelled={segment.cancelled || undefined}
      data-on-leave={leave?.kind === 'on-leave' || undefined}
      data-day-leave={dayLeave || undefined}
      data-draggable={dragProps && 'draggable' in dragProps ? true : undefined}
      data-dragging={dragging || undefined}
      data-drop={drop}
      {...dragProps}
    >
      <UnstyledButton
        className={classes.rowMain}
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${name}, ${span}${segment.cancelled ? ', cancelled' : ''}${leaveLabel}${total ? `. Assignment ${total}` : ''}${tag ? `. ${tag}` : ''}${shownOn ? `. ${shownOn}` : ''}${warning ? `. Warning: ${warning}` : ''}${reminder ? `. Reminder: ${reminder}` : ''}`}
      >
        {!root && <CornerDownRight size={14} className={classes.indentMark} aria-hidden="true" />}
        {segment.code
          ? <span className={classes.code} style={leave?.kind === 'on-leave' ? codeFill(leave.leave) : codeFill(segment.code, segment.overtime)}>{segment.code}</span>
          : <span className={classes.code} data-empty aria-hidden="true">—</span>}
        <span className={classes.rowText}>
          <span className={classes.timeLine}>
            {mixed ? <span className={classes.time}>Mixed</span> : <Times segment={segment} remaining={cut?.remaining} />}
            {reminder && (
              <Tooltip label={`Reminder: ${reminder}`}>
                <span className={classes.reminderMark}><Bell size={12} strokeWidth={2} aria-hidden="true" /></span>
              </Tooltip>
            )}
          </span>
          {total && <span className={classes.total}>{total}</span>}
          {leaveTag && <span className={classes.rowTag} data-leave><TreePalm size={12} strokeWidth={2} aria-hidden="true" />{leaveTag}</span>}
          {tag && <span className={classes.rowTag}>{readOnly ? <Lock size={12} strokeWidth={2} aria-hidden="true" /> : <ArrowUpRight size={12} strokeWidth={2} aria-hidden="true" />}{tag}</span>}
          {shownOn && <span className={classes.rowTag}>{offset > 0 ? <ArrowRight size={12} strokeWidth={2} aria-hidden="true" /> : <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" />}{shownOn}</span>}
        </span>
        {warning && <TriangleAlert size={14} strokeWidth={2} className={classes.rowWarn} aria-hidden="true" />}
        {!mixed && <span className={classes.duration}>{formatDuration(cut ? spanHours(cut.remaining) : end - start)}</span>}
      </UnstyledButton>
      {selected && !readOnly && !isLeave(segment) && (
        <>
          {action('Post as live', <Radio size={16} />)}
          {action('Find an employee', <UserSearch size={16} />, handlers.onFind)}
        </>
      )}
      {readOnly ? null : blockMenu ? (
        <Popover opened={moving} onChange={setMoving} position="bottom-end" trapFocus>
          <Popover.Target><div>{menu}</div></Popover.Target>
          <Popover.Dropdown>
            <Text size="sm" fw={600} mb={6}>Move this assignment to</Text>
            <DatePicker
              defaultDate={toIso(blockMenu.day)}
              value={toIso(blockMenu.day)}
              onChange={(value) => { setMoving(false); if (value) blockMenu.onMove(blockMenu.block, fromIso(value)) }}
            />
          </Popover.Dropdown>
        </Popover>
      ) : menu}
    </div>
  )
}

/**
 * Below the list: Add segment, and Move up / Move down for the selected segment among its block's children (the root
 * stays first). The arrows show when the selected segment's block has two or more children.
 */
export function SegmentActions({ blocks, selectedId, onAdd, onReorder, readOnly = false }: {
  blocks: PanelSegment[][]
  selectedId: string | null
  onAdd: () => void
  /** Moves segment `id` to where `targetId` is */
  onReorder: (id: string, targetId: string) => void
  /** The selected segment can't be moved (a locked assignment) */
  readOnly?: boolean
}) {
  const block = activities(blocks.find((segments) => segments.some((segment) => segment.id === selectedId)) ?? [])
  const index = block.findIndex((segment) => segment.id === selectedId)
  const name = block[index] ? `${block[index].code || 'segment'} ${formatSpan(segmentHours(block[index]).start, segmentHours(block[index]).end)}` : ''
  const arrow = (label: string, icon: ReactNode, target: PanelSegment | undefined) => (
    <Tooltip label={label}>
      <ActionIcon
        variant="subtle"
        color="gray"
        size="sm"
        className={classes.reorderButton}
        aria-label={`${label}: ${name}`}
        disabled={readOnly || index < 1 || !target || target === block[0]}
        onClick={() => target && selectedId && onReorder(selectedId, target.id)}
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  )
  return (
    <Group gap={4} justify="space-between" wrap="nowrap">
      <Button variant="subtle" size="xs" leftSection={<Plus size={14} aria-hidden="true" />} onClick={onAdd}>
        Add segment
      </Button>
      {block.length > 2 && (
        <Group gap={2} wrap="nowrap">
          {arrow('Move up', <ArrowUp size={14} aria-hidden="true" />, block[index - 1])}
          {arrow('Move down', <ArrowDown size={14} aria-hidden="true" />, block[index + 1])}
        </Group>
      )}
    </Group>
  )
}
