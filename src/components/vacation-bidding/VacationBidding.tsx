import { useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import {
  ActionIcon, Anchor, Badge, Button, Collapse, Group, Modal, ScrollArea, Select, Stack, Table, Text, Textarea, TextInput, Tooltip, UnstyledButton, VisuallyHidden,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import {
  ArrowDown, ArrowUp, Calendar, CalendarDays, ChevronDown, CircleCheck, Clock, GripVertical, Inbox, MousePointer2, OctagonAlert, Plus, Search, SquarePen, StickyNote, Trash2, TriangleAlert, Users,
} from 'lucide-react'
import RequestStatusBadge from '../../pages/components/RequestStatusBadge'
import { RangePicker } from '../date-picker/DatePickers'
import { PickerMenu } from '../schedule/ScheduleChrome'
import { formatWeekday, weekdayIndex } from '../schedule/data'
import { bidStatesFor, leaveTypeLabel, leaveTypes, ordinal, type BidKind, type BidMode, type LeaveTypeKey } from '../../tokens/bidding'
import {
  FULL_DAY, calendarDayLabel, coversDay, formatRangeShort, formatSpan, isDecided, isFull, plural, requestDayCount, requestForShift, requestTimes, requestWeeks, shiftSignUpsFor, signUpsFor, timeBanks,
  type Bid, type BidRequest, type OfferedShift,
} from './data'
import { alertLevels, bidAlerts, signUpAlerts, type AlertLevel, type BidAlert, type DayAlert } from './alerts'
import type { BidStatusFilter, VacationBiddingState } from './useVacationBidding'
import { ShiftSignUpsModal, TeamBidsModal, ViewSignUpsModal } from './TeamBids'
import classes from './VacationBidding.module.css'

const kindOf = (bid: Bid): BidKind => bid.kind ?? 'vacation'
const badgeFor = (bid: Bid) => bidStatesFor(kindOf(bid)).find((item) => item.key === bid.state)!.badge
/** The window has closed: closed, missed or taken down */
const isOver = (bid: Bid) => bid.state === 'closed' || bid.state === 'missed' || bid.state === 'taken-down'
const remainingLabel = (bid: Bid) => (isOver(bid) ? 'Window closed' : `${bid.remaining} remaining`)
const requestName = (request: BidRequest) => request.title ?? leaveTypeLabel(request.type)

/** What the count in the bid list says, by state */
const pickedLabels: Record<BidKind, Partial<Record<Bid['state'], string>>> = {
  vacation: { 'your-turn': 'Selected', open: 'Requests', pending: 'Signed up for', approved: 'Approved', closed: 'Approved' },
  shift: { 'your-turn': 'Selected', open: 'Selected', pending: 'Signed up for', approved: 'Approved', closed: 'Approved' },
}

/* ------------------------------------------------------------------ */
/* Tabs and filters                                                    */
/* ------------------------------------------------------------------ */

const signUpTabs = ['Posts', 'Shift Bids', 'Vacation Bids'] as const

/** Posts, Shift Bids and Vacation Bids. `active` is the current tab (Vacation Bids by default). */
export function SignUpTabs({ active: current = 'Vacation Bids', onOther }: { active?: 'Shift Bids' | 'Vacation Bids'; onOther: (tab: string) => void }) {
  return (
    <div className={classes.tabs} role="tablist" aria-label="Sign-up type">
      {signUpTabs.map((tab) => {
        const active = tab === current
        return (
          <UnstyledButton key={tab} role="tab" aria-selected={active} data-active={active || undefined} className={classes.tab} onClick={() => !active && onOther(tab)}>
            {tab}
          </UnstyledButton>
        )
      })}
    </div>
  )
}

const longDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const formatLong = (day: number) => longDate.format(new Date(day * 86_400_000))

/** The status filter lists the states of the current mode */
const statusOptions = (mode: BidMode): { key: BidStatusFilter; label: string }[] => [
  { key: 'all', label: 'All Statuses' },
  ...(mode === 'turn-based'
    ? [{ key: 'your-turn', label: 'Your Turn' }, { key: 'queued', label: 'Queued' }, { key: 'pending', label: 'Pending' }, { key: 'approved', label: 'Approved' }, { key: 'skipped', label: 'Skipped' }, { key: 'withdrawn', label: 'Withdrawn' }] as const
    : [{ key: 'open', label: 'Open' }, { key: 'pending', label: 'Pending' }] as const),
  { key: 'closed', label: 'Closed' }, { key: 'missed', label: 'Missed' }, { key: 'taken-down', label: 'Taken Down' },
]

/** Search, date range, round and status. Search and status filter the demo; the others are preview only. */
export function BidFilters({ state }: { state: VacationBiddingState }) {
  const [round, setRound] = useState('live')
  return (
    <>
      <TextInput
        value={state.search}
        onChange={(event) => state.setSearch(event.currentTarget.value)}
        placeholder="Search bids…"
        aria-label="Search bids"
        leftSection={<Search size={16} aria-hidden="true" />}
        w={240}
      />
      <RangePicker
        value={state.dateRange}
        onChange={(value) => { state.setDateRange(value); state.setHint('The date range is not filtered in this demo.') }}
        target={
          <Button variant="default" fw={400} leftSection={<CalendarDays size={18} aria-hidden="true" />} aria-label={`Date range: ${formatLong(state.dateRange[0])} – ${formatLong(state.dateRange[1])}. Pick a start and end day`}>
            <span className="tabular">{formatLong(state.dateRange[0])} – {formatLong(state.dateRange[1])}</span>
          </Button>
        }
      />
      <PickerMenu label="Bid round" value={round} onChange={(value) => { setRound(value); state.setHint('Upcoming and closed bids are not part of this demo.') }}
        options={[{ key: 'live', label: 'Live' }, { key: 'upcoming', label: 'Upcoming' }, { key: 'closed', label: 'Closed' }]} />
      <PickerMenu label="Status" value={state.status} onChange={state.setStatus} options={statusOptions(state.mode)} />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Bid list                                                            */
/* ------------------------------------------------------------------ */

export const LiveBadge = () => <Badge variant="dot" color="intime" size="md" className={classes.live}>Live</Badge>

/** One bid in the list: title, period, time left and how many requests you picked. */
export function BidListItem({ bid, active, onOpen }: { bid: Bid; active?: boolean; onOpen: (id: string) => void }) {
  const decided = isDecided(bid)
  const labels = pickedLabels[kindOf(bid)]
  /** A closed bid that waits for the scheduler still counts what you signed up for */
  const label = bid.state === 'closed' && !decided ? labels.pending : labels[bid.state]
  const picked = decided ? bid.requests.filter((request) => request.outcome === 'approved').length : bid.requests.length
  return (
    <UnstyledButton className={classes.bidItem} data-active={active || undefined} aria-current={active ? 'true' : undefined} onClick={() => onOpen(bid.id)}>
      <Stack gap={6} className={classes.bidMain}>
        <Text fw={600} className={classes.bidTitle}>{bid.title}</Text>
        <Stack gap={2}>
          <Text size="sm" className="tabular">{formatSpan(...bid.period)}</Text>
          <Text size="sm" className={`${classes.remaining} tabular`} data-over={isOver(bid) || undefined}>{remainingLabel(bid)}</Text>
        </Stack>
        {label && (picked > 0 || decided) && (
          <Group gap={6} wrap="nowrap" className={classes.picked}>
            <CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            <Text size="sm" className="tabular">{label}: {picked}</Text>
          </Group>
        )}
      </Stack>
      <Stack gap={8} align="flex-end" className={classes.bidSide}>
        {!isOver(bid) && <LiveBadge />}
        <RequestStatusBadge stateKey={badgeFor(bid)} size="sm" />
      </Stack>
    </UnstyledButton>
  )
}

export function BidList({ state }: { state: VacationBiddingState }) {
  const label = statusOptions(state.mode).find((option) => option.key === state.status)?.label ?? 'All Statuses'
  return (
    <nav className={classes.listPane} aria-label={state.kind === 'shift' ? 'Shift bids' : 'Vacation bids'}>
      <Text size="sm" fw={600} c="dimmed" tt="uppercase" lts="0.06em" className={classes.eyebrow}>{label}</Text>
      {state.items.length ? (
        <Stack gap={6}>
          {state.items.map((bid) => <BidListItem key={bid.id} bid={bid} active={bid.id === state.active?.id} onOpen={(id) => state.leave({ kind: 'bid', id })} />)}
        </Stack>
      ) : (
        <Stack align="center" gap={6} py={48} ta="center">
          <Inbox size={28} strokeWidth={1.5} aria-hidden="true" className={classes.dimIcon} />
          <Text fw={600}>No bids</Text>
          <Text size="sm" c="dimmed">Nothing matches the search and filters.</Text>
        </Stack>
      )}
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

/** The rank number in a tinted square. */
export function RankBadge({ rank, label }: { rank: number; label?: string }) {
  return <span className={`${classes.rank} tabular`} aria-label={label}>{rank}</span>
}

const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** Runs of consecutive covered days in one week, as [first, last] pairs. */
function weekRuns(request: Pick<BidRequest, 'start' | 'end' | 'days'>, week: number[]) {
  const runs: [number, number][] = []
  for (const day of week) {
    if (!coversDay(request, day)) continue
    const last = runs[runs.length - 1]
    if (last && last[1] === day - 1) last[1] = day
    else runs.push([day, day])
  }
  return runs
}

/**
 * The weeks around a request, with the requested days marked. Dashed, because they are not approved yet.
 * A shift with `days` marks only those days, one bar per run of days in a row.
 */
export function RequestCalendar({ request }: { request: Pick<BidRequest, 'start' | 'end' | 'startTime' | 'endTime' | 'days'> }) {
  const weeks = requestWeeks(request)
  const times = requestTimes(request)
  return (
    <div className={classes.calendar} role="img" aria-label={`${request.days ? 'Shift' : 'Requested'} days: ${formatSpan(request.start, request.end)}, ${plural(requestDayCount(request), 'day')}${times ? `, ${times}` : ''}`}>
      <div className={classes.calHead} aria-hidden="true">
        {weekdayNames.map((name) => <span key={name}><span className={classes.calLong}>{name}</span><span className={classes.calShort}>{name.slice(0, 3)}</span></span>)}
      </div>
      {weeks.map((week, row) => {
        return (
          <div key={week[0]} className={classes.calWeek} aria-hidden="true">
            {week.map((day, index) => (
              <span key={day} className={`${classes.calDay} tabular`} style={{ gridColumn: index + 1 }}>
                {calendarDayLabel(day, row === 0 && index === 0)}
              </span>
            ))}
            {weekRuns(request, week).map(([from, to]) => (
              <span key={from} className={classes.calBar} style={{ gridColumn: `${weekdayIndex(from) + 1} / ${weekdayIndex(to) + 2}` }}>{times ?? 'Leave'}</span>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/**
 * Up, down, edit, delete and open. While locked (submitted) only delete and open show; once read-only, the request's status and open.
 * `withdrawable` (a submitted bid, either mode) shows Withdraw in place of Delete.
 */
function RowActions({ name, rank, count, editable, ranking, deletable, withdrawable, status, expanded, deleteDisabled, onMove, onEdit, onDelete, onToggle }: {
  name: string
  rank: number
  count: number
  editable: boolean
  ranking: boolean
  deletable: boolean
  withdrawable?: boolean
  /** Badge for a read-only request: Awarded, Denied, or Pending while a scheduler decides */
  status?: string
  expanded: boolean
  deleteDisabled?: string
  onMove: (to: number) => void
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  return (
    <Group gap={8} wrap="nowrap" className={classes.rowActions}>
      {ranking && (
        <>
          <Tooltip label="Move up"><ActionIcon variant="default" size={36} aria-label={`Move ${name} up`} disabled={rank === 1} onClick={() => onMove(rank - 2)}><ArrowUp size={18} /></ActionIcon></Tooltip>
          <Tooltip label="Move down"><ActionIcon variant="default" size={36} aria-label={`Move ${name} down`} disabled={rank === count} onClick={() => onMove(rank)}><ArrowDown size={18} /></ActionIcon></Tooltip>
        </>
      )}
      {editable && <Tooltip label="Edit"><ActionIcon variant="default" size={36} aria-label={`Edit ${name}`} onClick={onEdit}><SquarePen size={18} /></ActionIcon></Tooltip>}
      {withdrawable ? (
        <Button variant="light" color="red" size="sm" aria-label={`Withdraw from ${name}`} onClick={onDelete}>Withdraw</Button>
      ) : deletable && (
        <Tooltip label={deleteDisabled ?? 'Delete'}>
          <ActionIcon variant="default" size={36} aria-label={`Delete ${name}`} disabled={!!deleteDisabled} onClick={onDelete}><Trash2 size={18} /></ActionIcon>
        </Tooltip>
      )}
      {status && <RequestStatusBadge stateKey={status} size="sm" />}
      <Tooltip label={expanded ? 'Hide details' : 'Show details'}>
        <ActionIcon variant="subtle" color="gray" size={36} aria-label={`${expanded ? 'Hide' : 'Show'} details for ${name}`} aria-expanded={expanded} onClick={onToggle}>
          <ChevronDown size={20} className={classes.chevron} data-open={expanded || undefined} />
        </ActionIcon>
      </Tooltip>
    </Group>
  )
}

/**
 * The ranked requests. `ranking` adds drag handles and arrows (your turn, or any time an all-at-once bid is live);
 * `editable` adds the pencil and note Edit link (your turn only).
 */
export function RequestList({ state, ranking, editable, deletable = true, withdrawable = false, readOnly = false, onEdit, onDelete }: {
  state: VacationBiddingState
  ranking: boolean
  editable: boolean
  /** Shows Delete: before submitting, and all at once until the bid closes */
  deletable?: boolean
  /** Submitted (Pending, either mode): each row has Withdraw instead of Delete (calls onDelete) */
  withdrawable?: boolean
  /** Can't be changed anymore (approved or closed): each row shows its status instead of Delete */
  readOnly?: boolean
  onEdit: (request: BidRequest) => void
  onDelete: (request: BidRequest) => void
}) {
  const [expanded, setExpanded] = useState<string[]>([])
  const [armed, setArmed] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null)
  const requests = state.requests
  const toggle = (id: string) => setExpanded((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))

  const onHandleKey = (event: KeyboardEvent, index: number) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      state.reorder(index, index + (event.key === 'ArrowUp' ? -1 : 1))
    }
  }
  const dragProps = (index: number, id: string) => ranking ? {
    draggable: armed === id,
    onDragStart: (event: DragEvent) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id); setDrag({ from: index, over: index }) },
    onDragOver: (event: DragEvent) => { if (!drag) return; event.preventDefault(); if (drag.over !== index) setDrag({ ...drag, over: index }) },
    onDrop: (event: DragEvent) => { event.preventDefault(); if (drag) state.reorder(drag.from, drag.over) },
    onDragEnd: () => { setDrag(null); setArmed(null) },
  } : {}

  return (
    <div className={classes.requests}>
      <div className={classes.columns} aria-hidden="true">
        <span />
        <span>Ranking</span>
        <span>Shift</span>
      </div>
      <ol className={classes.rows} aria-label="Your requests, in ranked order">
        {requests.map((request, index) => {
          const name = requestName(request)
          const open = expanded.includes(request.id)
          return (
            <li
              key={request.id}
              className={classes.row}
              data-dragging={drag?.from === index || undefined}
              data-drop={drag && drag.over === index && drag.from !== index ? (drag.from < index ? 'below' : 'above') : undefined}
              {...dragProps(index, request.id)}
            >
              <div className={classes.rowMain}>
                {ranking ? (
                  <Tooltip label="Drag, or use the arrow keys" openDelay={400}>
                    <button
                      type="button"
                      className={classes.handle}
                      aria-label={`Reorder ${name}, rank ${index + 1} of ${requests.length}. Use the up and down arrow keys`}
                      aria-keyshortcuts="ArrowUp ArrowDown"
                      onPointerDown={() => setArmed(request.id)}
                      onPointerUp={() => setArmed(null)}
                      onKeyDown={(event) => onHandleKey(event, index)}
                    >
                      <GripVertical size={18} aria-hidden="true" />
                    </button>
                  </Tooltip>
                ) : <span />}
                <RankBadge rank={index + 1} label={`Rank ${index + 1}`} />
                <div className={classes.shift}>
                  <Text fw={600}>{name}</Text>
                  {request.note && (
                    <Tooltip label="Has a note"><span className={classes.noteIcon} role="img" aria-label="Has a note"><StickyNote size={18} strokeWidth={1.75} /></span></Tooltip>
                  )}
                  <Text className="tabular">{formatSpan(request.start, request.end)}</Text>
                  {requestTimes(request) && <Text c="dimmed" className="tabular">{requestTimes(request)}</Text>}
                </div>
                <RowActions
                  name={name}
                  rank={index + 1}
                  count={requests.length}
                  editable={editable}
                  ranking={ranking}
                  deletable={deletable && !readOnly}
                  withdrawable={withdrawable && !readOnly}
                  status={readOnly ? request.outcome ?? 'pending' : undefined}
                  expanded={open}
                  onMove={(to) => state.reorder(index, to)}
                  onEdit={() => onEdit(request)}
                  onDelete={() => onDelete(request)}
                  onToggle={() => toggle(request.id)}
                />
              </div>
              <Collapse expanded={open} transitionDuration={220} transitionTimingFunction="cubic-bezier(0.2, 0, 0, 1)">
                <div className={classes.rowDetails}>
                  {request.note ? (
                    <Group gap={10} wrap="nowrap" align="flex-start">
                      <StickyNote size={18} strokeWidth={1.75} aria-hidden="true" className={classes.dimIcon} />
                      <Text fs="italic">“{request.note}”{editable && <> <Anchor component="button" type="button" onClick={() => onEdit(request)} className={classes.inlineLink}>Edit</Anchor></>}</Text>
                    </Group>
                  ) : editable && (
                    <Button variant="subtle" size="compact-sm" leftSection={<Plus size={16} />} onClick={() => onEdit(request)} className={classes.addNote}>Add note</Button>
                  )}
                  <RequestCalendar request={request} />
                </div>
              </Collapse>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add or edit a request                                               */
/* ------------------------------------------------------------------ */

const toIso = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10)
const fromIso = (value: string) => Date.parse(`${value.slice(0, 10)}T00:00:00Z`) / 86_400_000
let requestCount = 0
const newRequestId = () => `request-${++requestCount}`
const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(value)

function RequestForm({ bid, request, onClose, onSave }: { bid: Bid; request?: BidRequest; onClose: () => void; onSave: (request: BidRequest) => void }) {
  const [dates, setDates] = useState<[string | null, string | null]>(request ? [toIso(request.start), toIso(request.end)] : [null, null])
  const [startTime, setStartTime] = useState(request?.startTime ?? FULL_DAY.start)
  const [endTime, setEndTime] = useState(request?.endTime ?? FULL_DAY.end)
  const [type, setType] = useState<LeaveTypeKey>(request?.type ?? 'vacation')
  const [note, setNote] = useState(request?.note ?? '')
  const [noteOpen, setNoteOpen] = useState(!!request?.note)
  const [errors, setErrors] = useState<{ dates?: string; startTime?: string; endTime?: string }>({})
  const span = dates[0] ? { start: fromIso(dates[0]), end: fromIso(dates[1] ?? dates[0]) } : null

  const submit = () => {
    const next = {
      dates: span ? undefined : 'Pick the days you want off.',
      startTime: validTime(startTime) ? undefined : 'Use HH:MM, e.g. 07:00.',
      endTime: !validTime(endTime) ? 'Use HH:MM, e.g. 19:00.'
        : span && span.start === span.end && endTime <= startTime ? 'End after the start time.' : undefined,
    }
    setErrors(next)
    if (!span || next.startTime || next.endTime) return
    onSave({ id: request?.id ?? newRequestId(), type, ...span, startTime, endTime, note: note.trim() || undefined })
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); submit() }}>
      <Stack gap="lg">
        <DatePickerInput
          type="range"
          label="Date Range"
          withAsterisk
          placeholder="Pick the first and last day"
          value={dates}
          onChange={(value) => { setDates(value); setErrors((current) => ({ ...current, dates: undefined })) }}
          minDate={toIso(bid.period[0])}
          maxDate={toIso(bid.period[1])}
          defaultDate={toIso(request?.start ?? bid.period[0])}
          allowSingleDateInRange
          numberOfColumns={2}
          valueFormatter={({ date }) => {
            const [first, last] = date as [string | null, string | null]
            return first ? formatRangeShort(fromIso(first), fromIso(last ?? first)) : ''
          }}
          rightSection={<Calendar size={18} aria-hidden="true" />}
          rightSectionPointerEvents="none"
          error={errors.dates}
          popoverProps={{ withinPortal: true }}
          data-autofocus
        />
        <Group grow align="flex-start" gap="lg">
          <TextInput label="Start Time" withAsterisk value={startTime} onChange={(event) => setStartTime(event.currentTarget.value)} placeholder="HH:MM" maxLength={5} inputMode="numeric" className="tabular" error={errors.startTime} />
          <TextInput label="End Time" withAsterisk value={endTime} onChange={(event) => setEndTime(event.currentTarget.value)} placeholder="HH:MM" maxLength={5} inputMode="numeric" className="tabular" error={errors.endTime} />
        </Group>
        <div className={classes.typeBox}>
          <Select
            label="Leave Type"
            withAsterisk
            data={leaveTypes.map((item) => ({ value: item.key, label: item.label }))}
            value={type}
            onChange={(value) => value && setType(value as LeaveTypeKey)}
            allowDeselect={false}
            rightSection={<ChevronDown size={18} aria-hidden="true" />}
            rightSectionPointerEvents="none"
          />
          <Text size="sm" fw={600} mt="lg" mb={6}>Time bank available hours as of start date</Text>
          <dl className={classes.banks}>
            {timeBanks.map((bank) => (
              <div key={bank.type}>
                <dt>{leaveTypeLabel(bank.type)}</dt>
                <dd className="tabular">{bank.hours.toFixed(1)}</dd>
              </div>
            ))}
          </dl>
        </div>
        {noteOpen ? (
          <Textarea label="Note" autosize minRows={2} maxLength={300} value={note} onChange={(event) => setNote(event.currentTarget.value)} placeholder="Anything the scheduler should know" autoFocus={!request?.note} />
        ) : (
          <Button variant="subtle" fw={600} leftSection={<Plus size={18} aria-hidden="true" />} onClick={() => setNoteOpen(true)} className={classes.addNoteLink}>Add a note</Button>
        )}
      </Stack>
      <Group justify="flex-end" gap="sm" mt="xl">
        <Button variant="default" onClick={onClose}>Cancel</Button>
        <Button type="submit">{request ? 'Save' : 'Add Request'}</Button>
      </Group>
    </form>
  )
}

/**
 * Add Leave Request (or edit). `alertsFor` checks a new request before it is added: when it gives alerts, the Alerts
 * dialog opens over the form. Proceed adds the request; Cancel goes back to the form.
 */
export function RequestFormModal({ opened, bid, request, alertsFor, onClose, onSave }: {
  opened: boolean
  bid: Bid
  request?: BidRequest
  alertsFor?: (request: BidRequest) => BidAlert[]
  onClose: () => void
  onSave: (request: BidRequest) => void
}) {
  const [checking, setChecking] = useState<{ request: BidRequest; alerts: BidAlert[] } | null>(null)
  const done = (saved: BidRequest) => { onSave(saved); setChecking(null); onClose() }
  return (
    <Modal.Stack>
      <Modal stackId="request-form" opened={opened} onClose={onClose} centered size={600} title={request ? 'Edit Leave Request' : 'Add Leave Request'} classNames={{ title: classes.modalTitle }}>
        <RequestForm
          key={`${request?.id ?? 'new'}-${String(opened)}`}
          bid={bid}
          request={request}
          onClose={onClose}
          onSave={(saved) => {
            const alerts = !request && alertsFor ? alertsFor(saved) : []
            if (alerts.length) setChecking({ request: saved, alerts })
            else done(saved)
          }}
        />
      </Modal>
      <AlertsDialog stackId="request-alerts" alerts={opened ? checking?.alerts ?? null : null} onClose={() => setChecking(null)} onProceed={() => checking && done(checking.request)} />
    </Modal.Stack>
  )
}

/* ------------------------------------------------------------------ */
/* Alerts                                                              */
/* ------------------------------------------------------------------ */

/** Error: a red octagon; warning: an amber triangle. Always next to the level or the message. */
function AlertIcon({ level, size = 22 }: { level: AlertLevel; size?: number }) {
  return level === 'error'
    ? <OctagonAlert size={size} strokeWidth={1.75} aria-hidden="true" className={classes.errorIcon} />
    : <TriangleAlert size={size} strokeWidth={1.75} aria-hidden="true" className={classes.warnIcon} />
}

/** Keeps the last value while a dialog closes, so its content doesn't vanish mid-transition */
function useLast<T>(value: T | null) {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) setLast(value)
  return value ?? last
}

/**
 * Turn-based: what adding a leave request or selecting a shift sets off, errors first. Alerts never block:
 * Proceed adds it anyway, Cancel goes back. Open while `alerts` is set.
 */
export function AlertsDialog({ alerts, stackId, onClose, onProceed }: { alerts: BidAlert[] | null; stackId?: string; onClose: () => void; onProceed: () => void }) {
  const shown = useLast(alerts) ?? []
  return (
    <Modal opened={!!alerts} stackId={stackId} onClose={onClose} centered size={480} title="Alerts" classNames={{ title: classes.modalTitle }}>
      <ul className={classes.alerts}>
        {shown.map((alert) => (
          <li key={alert.message} className={classes.alert}>
            <AlertIcon level={alert.level} />
            <Text inherit><VisuallyHidden>{alertLevels[alert.level]}: </VisuallyHidden>{alert.message}</Text>
          </li>
        ))}
      </ul>
      <Group justify="flex-end" gap="sm" mt="xl">
        <Button variant="default" onClick={onClose} data-autofocus>Cancel</Button>
        <Button variant="outline" className={classes.confirm} onClick={onProceed}>Proceed</Button>
      </Group>
    </Modal>
  )
}

/**
 * All at once: every alert signing up for a shift sets off, one row per day. Sign up saves the sign-up right away
 * (there is no Submit); Cancel leaves the bid as it was. Open while `shift` is set.
 */
export function SignUpAlertsModal({ shift, alerts, onClose, onSignUp }: { shift: OfferedShift | null; alerts: DayAlert[]; onClose: () => void; onSignUp: () => void }) {
  const shown = useLast(shift)
  const rows = useLast(shift ? alerts : null) ?? []
  return (
    <Modal opened={!!shift} onClose={onClose} centered size={800} title="Sign-Up Alerts" classNames={{ title: classes.modalTitle }}>
      {shown && (
        <Text className={classes.confirmText}>
          Signing up for <strong>{shown.title}</strong> ({formatSpan(shown.start, shown.end)}) gives {plural(rows.length, 'alert')}. They don’t stop you from signing up.
        </Text>
      )}
      <ScrollArea.Autosize mah={360} mt="lg" type="auto" offsetScrollbars className={classes.alertTableWrap}>
        <Table className={classes.alertTable} stickyHeader verticalSpacing={8} horizontalSpacing="sm">
          <Table.Thead>
            <Table.Tr><Table.Th w={170}>Date</Table.Th><Table.Th w={120}>Level</Table.Th><Table.Th w={150}>Name</Table.Th><Table.Th>Description</Table.Th></Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((alert, index) => (
              <Table.Tr key={`${alert.day}-${alert.name}-${index}`}>
                <Table.Td className="tabular">{formatWeekday(alert.day)} {formatSpan(alert.day, alert.day)}</Table.Td>
                <Table.Td>
                  <span className={classes.alertLevel} data-level={alert.level}><AlertIcon level={alert.level} size={18} />{alertLevels[alert.level]}</span>
                </Table.Td>
                <Table.Td>{alert.name}</Table.Td>
                <Table.Td>{alert.description}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea.Autosize>
      <Group justify="flex-end" gap="sm" mt="xl">
        <Button variant="default" onClick={onClose} data-autofocus>Cancel</Button>
        <Button variant="outline" className={classes.confirm} onClick={onSignUp}>Sign up</Button>
      </Group>
    </Modal>
  )
}


/* ------------------------------------------------------------------ */
/* Confirmations                                                       */
/* ------------------------------------------------------------------ */

/** Warning dialog: amber triangle, title, message, Cancel and Confirm (or a red Delete when `destructive`). */
export function ConfirmDialog({ opened, title, confirmLabel = 'Confirm', destructive, onClose, onConfirm, children }: {
  opened: boolean
  title: string
  confirmLabel?: string
  destructive?: boolean
  onClose: () => void
  onConfirm: () => void
  children: ReactNode
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={480}
      title={<span className={classes.confirmTitle}><TriangleAlert size={26} strokeWidth={1.75} aria-hidden="true" className={classes.warnIcon} />{title}</span>}
      classNames={{ title: classes.modalTitle }}
    >
      <Stack gap="md" className={classes.confirmText}>{children}</Stack>
      <Group justify="flex-end" gap="sm" mt="xl">
        <Button variant="default" onClick={onClose} data-autofocus>Cancel</Button>
        {destructive
          ? <Button color="red" onClick={onConfirm}>{confirmLabel}</Button>
          : <Button variant="outline" className={classes.confirm} onClick={onConfirm}>{confirmLabel}</Button>}
      </Group>
    </Modal>
  )
}

/** Turn-based, before submitting: after this, no requests can be added. All-at-once bids have no Submit. */
export function SubmitBidModal({ opened, kind = 'vacation', onClose, onConfirm }: { opened: boolean; kind?: BidKind; onClose: () => void; onConfirm: () => void }) {
  return (
    <ConfirmDialog opened={opened} title="Submit Bid" onClose={onClose} onConfirm={onConfirm}>
      {kind === 'shift' ? (
        <>
          <Text inherit>By clicking “Confirm” you will be submitting these shifts as part of your Shift Bid to a Scheduler.</Text>
          <Text inherit><strong>You won’t be able to change your shifts</strong> after submitting: no selecting or re-ranking, only withdrawing a shift. A scheduler then reviews your bid.</Text>
        </>
      ) : (
        <>
          <Text inherit>By clicking “Confirm” you will be submitting these leave requests as part of your Vacation Bid to a Scheduler.</Text>
          <Text inherit><strong>You won’t be able to change your requests</strong> after submitting: no adding or re-ranking, only withdrawing a request. A scheduler then reviews your bid.</Text>
        </>
      )}

      <Text inherit>Do you want to proceed with your submission?</Text>
    </ConfirmDialog>
  )
}

/** Leaving a bid during your turn throws away the requests that were not submitted. */
export function LeaveBidModal({ count, noun = 'request', opened, onClose, onConfirm }: { count: number; noun?: string; opened: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <ConfirmDialog opened={opened} title="Warning" onClose={onClose} onConfirm={onConfirm}>
      <Text inherit>You have an unsubmitted bid. If you choose to leave the page, your {count === 1 ? noun : plural(count, noun)} will be discarded. Proceed?</Text>
    </ConfirmDialog>
  )
}

/** Before skipping a turn: no leave in this bid, and the next employee's turn starts. */
export function SkipTurnModal({ count, kind = 'vacation', opened, onClose, onConfirm }: { count: number; kind?: BidKind; opened: boolean; onClose: () => void; onConfirm: () => void }) {
  const shifts = kind === 'shift'
  return (
    <ConfirmDialog opened={opened} title="Skip your turn?" confirmLabel="Skip turn" destructive onClose={onClose} onConfirm={onConfirm}>
      <Text inherit>{shifts ? 'You won’t select any shifts' : 'You won’t request any leave'} in this bid, and the next employee’s turn starts. <strong>This can’t be undone.</strong></Text>
      {count > 0 && <Text inherit>Your {count === 1 ? (shifts ? 'selected shift' : 'request') : plural(count, shifts ? 'selected shift' : 'request')} will be discarded.</Text>}
    </ConfirmDialog>
  )
}

/**
 * Asks before withdrawing one request or shift from a submitted bid. It is removed and the ones below move up. All at once, it can be
 * selected again until the bid closes. Turn-based, it can't be added back, and withdrawing the `last` one withdraws the bid: the turn is over.
 */
export function WithdrawSignUpModal({ request, mode = 'all-at-once', kind = 'vacation', last = false, onClose, onConfirm }: {
  request: BidRequest | null
  mode?: BidMode
  kind?: BidKind
  /** Turn-based: it is the only one left, so the whole bid is withdrawn */
  last?: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  const shown = useLast(request)
  const name = shown ? requestName(shown) : ''
  const shift = kind === 'shift' || mode === 'all-at-once'
  const noun = shift ? 'shift' : 'request'
  return (
    <ConfirmDialog opened={!!request} title={shift ? 'Withdraw from this shift?' : 'Withdraw this request?'} confirmLabel="Withdraw" destructive onClose={onClose} onConfirm={onConfirm}>
      {mode === 'all-at-once' ? (
        <>
          <Text inherit>You will no longer be signed up for <strong>{name}</strong>, and the shifts below it move up a rank.</Text>
          <Text inherit>You can select it again until the bid closes.</Text>
        </>
      ) : (
        <>
          <Text inherit>
            {last
              ? <><strong>{name}</strong> is the last {noun} in your bid, so your whole bid will be withdrawn.</>
              : <><strong>{name}</strong> will be removed from your bid, and the {noun}s below it move up a rank.</>}
          </Text>
          <Text inherit><strong>This can’t be undone.</strong> Your turn is over, so you can’t add {noun}s or start your bid again.</Text>
        </>
      )}
    </ConfirmDialog>
  )
}

/** Asks before deleting a request. */
export function DeleteRequestModal({ request, noun = 'request', onClose, onConfirm }: { request: BidRequest | null; noun?: string; onClose: () => void; onConfirm: () => void }) {
  return (
    <ConfirmDialog opened={!!request} title={`Delete this ${noun}?`} confirmLabel="Delete" destructive onClose={onClose} onConfirm={onConfirm}>
      <Text inherit>Please confirm that you want to delete this {noun}.<br />This action cannot be undone.</Text>
    </ConfirmDialog>
  )
}

/* ------------------------------------------------------------------ */
/* All at once: shifts on offer                                        */
/* ------------------------------------------------------------------ */

/** Shift bids: a shift's note. Add a note opens a field; once saved it reads as a quote with Edit. Saved on blur. */
function ShiftNote({ shiftId, state, readOnly }: { shiftId: string; state: VacationBiddingState; readOnly?: boolean }) {
  const note = state.shiftNotes[shiftId]
  const [editing, setEditing] = useState(false)
  if (readOnly && !note) return null
  if (!readOnly && (editing || note === '')) {
    return (
      <Textarea
        label="Note"
        autosize
        minRows={2}
        maxLength={300}
        value={note ?? ''}
        onChange={(event) => state.setShiftNote(shiftId, event.currentTarget.value)}
        onBlur={(event) => { setEditing(false); if (!event.currentTarget.value.trim()) state.clearShiftNote(shiftId) }}
        placeholder="Anything the scheduler should know"
        autoFocus
      />
    )
  }
  if (note === undefined) {
    return <Button variant="subtle" fw={600} leftSection={<Plus size={18} aria-hidden="true" />} onClick={() => state.setShiftNote(shiftId, '')} className={classes.addNoteLink}>Add a note</Button>
  }
  return (
    <Group gap={10} wrap="nowrap" align="flex-start">
      <StickyNote size={18} strokeWidth={1.75} aria-hidden="true" className={classes.dimIcon} />
      <Text fs="italic">“{note}”{!readOnly && <> <Anchor component="button" type="button" onClick={() => setEditing(true)} className={classes.inlineLink}>Edit</Anchor></>}</Text>
    </Group>
  )
}

/**
 * The shifts the agency offers. Select Shift adds one as your next choice; selected ones say which choice they are.
 * Select Shift first shows the alerts it sets off: the Alerts dialog (turn-based; Proceed adds it) or Sign-Up Alerts (all at once;
 * Sign up saves it right away, there is no Submit). `selectable` hides Select Shift once a turn-based bid is submitted. Places filled and Full show in turn-based
 * bids and once closed; an open all-at-once bid fills nothing until it closes. `readOnly` (a submitted turn-based or a closed, approved, skipped or withdrawn shift bid) also hides
 * Select Shift and note editing, so the shifts and their sign-ups stay visible. Shift bids add availability, places
 * filled and sign-ups, and hide Select Shift on full shifts.
 */
export function OfferedShifts({ state, selectable = true, readOnly = false }: { state: VacationBiddingState; selectable?: boolean; readOnly?: boolean }) {
  const [expanded, setExpanded] = useState<string[]>([])
  const [signUpsShift, setSignUpsShift] = useState<OfferedShift | null>(null)
  /** The shift whose alerts are open, before it is added */
  const [picking, setPicking] = useState<OfferedShift | null>(null)
  const ranks = new Map(state.requests.map((request, index) => [request.shiftId, index + 1]))
  const toggle = (id: string) => setExpanded((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
  const shiftBid = state.kind === 'shift'
  const bid = state.active
  return (
    <section className={`${classes.card} ${classes.offers}`} aria-label="Shifts on offer">
      <ul className={classes.offerList}>
        {state.offered.map((shift) => {
          const rank = ranks.get(shift.id)
          const open = expanded.includes(shift.id)
          const note = state.shiftNotes[shift.id]
          const times = requestTimes(shift)
          /* All at once: places only fill once the bid closes and a scheduler decides, so until then nothing is filled or Full */
          const showFilled = bid?.mode === 'turn-based' || (bid?.state === 'closed' && isDecided(bid))
          const full = showFilled && isFull(shift)
          const signUpCount = bid ? shiftSignUpsFor(bid, shift).length : 0
          const chevron = (
            <Tooltip label={open ? 'Hide details' : 'Show details'}>
              <ActionIcon variant="subtle" color="gray" size={36} aria-label={`${open ? 'Hide' : 'Show'} details for ${shift.title}`} aria-expanded={open} onClick={() => toggle(shift.id)}>
                <ChevronDown size={20} className={classes.chevron} data-open={open || undefined} />
              </ActionIcon>
            </Tooltip>
          )
          const action = (
            <div className={classes.offerAction}>
              {rank ? (
                <Text className={classes.choice}>{ordinal(rank)} Choice</Text>
              ) : selectable && !readOnly && !full && (
                <Button variant="subtle" fw={600} className={classes.teamBids} rightSection={<MousePointer2 size={18} aria-hidden="true" />} aria-label={`Select ${shift.title}`} onClick={() => setPicking(shift)}>
                  Select Shift
                </Button>
              )}
            </div>
          )
          return (
            <li key={shift.id} className={classes.offer}>
              {shiftBid ? (
                <div className={`${classes.offerMain} ${classes.shiftOfferMain}`}>
                  <div className={classes.offerBadge}><RequestStatusBadge stateKey={full ? 'full' : bid?.state === 'closed' ? 'closed' : 'available'} size="sm" /></div>
                  <div className={classes.offerName}>
                    <Text fw={600} className={classes.offerTitle}>{shift.title}</Text>
                    {note && (
                      <Tooltip label="Has a note"><span className={classes.noteIcon} role="img" aria-label="Has a note"><StickyNote size={18} strokeWidth={1.75} /></span></Tooltip>
                    )}
                  </div>
                  <div className={classes.offerMeta}>
                    <Text inherit className={`${classes.offerDates} tabular`}>{formatSpan(shift.start, shift.end)}</Text>
                    {showFilled ? <Text inherit className="tabular">{shift.filled ?? 0}/{shift.slots} Filled</Text> : <span />}
                  </div>
                  <Anchor component="button" type="button" className={`${classes.signUpsLink} tabular`} onClick={() => setSignUpsShift(shift)} aria-label={`${plural(signUpCount, 'sign-up')} for ${shift.title}. Show who`}>
                    {signUpCount} Sign-Ups
                  </Anchor>
                  {action}
                  {chevron}
                </div>
              ) : (
                <div className={classes.offerMain}>
                  <Text fw={600} className={classes.offerTitle}>{shift.title}</Text>
                  <Text className={`${classes.offerDates} tabular`}>{formatSpan(shift.start, shift.end)}{times && <Text span c="dimmed" inherit> · {times}</Text>}</Text>
                  {action}
                  {chevron}
                </div>
              )}
              <Collapse expanded={open} transitionDuration={220} transitionTimingFunction="cubic-bezier(0.2, 0, 0, 1)">
                <div className={classes.offerDetails}>
                  {shiftBid ? <ShiftNote shiftId={shift.id} state={state} readOnly={readOnly} /> : note === undefined ? (
                    <Button variant="subtle" fw={600} leftSection={<Plus size={18} aria-hidden="true" />} onClick={() => state.setShiftNote(shift.id, '')} className={classes.addNoteLink}>Add a note</Button>
                  ) : (
                    <Textarea label="Note" autosize minRows={2} maxLength={300} value={note} onChange={(event) => state.setShiftNote(shift.id, event.currentTarget.value)} placeholder="Anything the scheduler should know" autoFocus={note === ''} />
                  )}
                  <RequestCalendar request={shift} />
                </div>
              </Collapse>
            </li>
          )
        })}
      </ul>
      {bid && <ShiftSignUpsModal bid={bid} shift={signUpsShift} onClose={() => setSignUpsShift(null)} />}
      {bid?.mode === 'all-at-once' ? (
        <SignUpAlertsModal shift={picking} alerts={picking ? signUpAlerts(requestForShift(picking), state.requests, state.kind) : []} onClose={() => setPicking(null)} onSignUp={() => { if (picking) state.select(picking); setPicking(null) }} />
      ) : (
        <AlertsDialog alerts={picking ? bidAlerts(requestForShift(picking), state.requests, state.kind) : null} onClose={() => setPicking(null)} onProceed={() => { if (picking) state.select(picking); setPicking(null) }} />
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Open bid                                                            */
/* ------------------------------------------------------------------ */

function BidHeader({ bid }: { bid: Bid }) {
  return (
    <div className={classes.detailHead}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
        <h4 className={classes.detailTitle}>{bid.title}</h4>
        <RequestStatusBadge stateKey={badgeFor(bid)} />
      </Group>
      <Group gap={6} justify="flex-end" wrap="nowrap" className={classes.period}>
        <Text className="tabular">{formatSpan(...bid.period)}</Text>
        <Text c="dimmed" aria-hidden="true">·</Text>
        <Group gap={6} wrap="nowrap" className={classes.remaining} data-over={isOver(bid) || undefined}>
          <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
          <Text className="tabular" inherit>{remainingLabel(bid)}</Text>
        </Group>
      </Group>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={classes.card} aria-label={title}>
      <Text size="xl" fw={500} className={classes.cardTitle}>{title}</Text>
      {children}
    </section>
  )
}

/** Title, status, the card for your place in the bid, and the bar at the bottom. */
export function BidDetail({ state }: { state: VacationBiddingState }) {
  const [form, setForm] = useState<{ opened: boolean; request?: BidRequest }>({ opened: false })
  const [removing, setRemoving] = useState<BidRequest | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [skipping, setSkipping] = useState(false)
  const [teamOpen, setTeamOpen] = useState(false)
  const bid = state.active
  if (!bid) {
    return (
      <div className={classes.detailPane}>
        <Stack align="center" justify="center" gap={6} h="100%" ta="center" p="xl">
          <Text fw={600}>No bid open</Text>
          <Text size="sm" c="dimmed">Pick a bid on the left.</Text>
        </Stack>
      </div>
    )
  }

  const count = bid.requests.length
  const allAtOnce = bid.mode === 'all-at-once'
  /** Shift bids: shifts on offer in both modes, no own requests and no Team Bids (each shift lists its sign-ups) */
  const shiftBid = kindOf(bid) === 'shift'
  const offersShifts = allAtOnce || shiftBid
  const noun = state.noun
  const draft = bid.state === 'your-turn' || bid.state === 'open'
  const yourTurn = bid.state === 'your-turn'
  const pending = bid.state === 'pending'
  const approved = bid.state === 'approved'
  const skipped = bid.state === 'skipped'
  const withdrawn = bid.state === 'withdrawn'
  const closed = bid.state === 'closed'
  /** All at once, every change saves right away, so the ranking stays open until the bid closes */
  const ranking = draft || (allAtOnce && pending)
  const signUpCount = allAtOnce ? signUpsFor(bid).length : 0
  const teamBids = (
    <Button
      variant="subtle"
      color="intime"
      fw={600}
      className={classes.teamBids}
      rightSection={allAtOnce ? <Users size={18} aria-hidden="true" /> : <CalendarDays size={18} aria-hidden="true" />}
      aria-label={allAtOnce ? `View Team Bids, ${signUpCount} signed up` : undefined}
      onClick={() => setTeamOpen(true)}
    >
      {allAtOnce ? `View Team Bids (${signUpCount})` : 'View Team Bids'}
    </Button>
  )
  const approvedCount = bid.requests.filter((request) => request.outcome === 'approved').length
  const showList = draft || pending || approved || closed

  return (
    <div className={classes.detailPane}>
      <div className={classes.detailScroll}>
        <BidHeader bid={bid} />
        <Card title={allAtOnce ? 'All-at-once Bid Submission' : 'Turn-Based Bid Submission'}>
          {bid.state === 'queued' && (
            <Text className={classes.lead}>
              You are currently in the queue. There {bid.ahead === 1 ? 'is' : 'are'} <RankBadge rank={bid.ahead} /> {bid.ahead === 1 ? 'employee' : 'employees'} ahead of you.<br />
              You will be notified once it is your turn.
            </Text>
          )}
          {draft && (shiftBid ? (
            <Text className={classes.lead}>
              {allAtOnce
                ? <>Select the shifts you want from the list below and set their priority. Each shift is saved as soon as you select it, and you can make changes until the bid closes.</>
                : <>Select the shifts you want from the list below, set their priority, and click <strong>Submit</strong> once you’re ready. You can make changes until you submit.</>}
            </Text>
          ) : (
            <>
              <Text className={classes.lead}>
                {allAtOnce
                  ? <>Select your shifts and set their priority. Each shift is saved as soon as you select it, and you can make changes until the bid closes.</>
                  : <>Add your leave requests, set their priority, and click <strong>Submit</strong> once you’re ready. You can make changes until you submit.</>}
              </Text>
              <Group justify="flex-end" gap="sm" mt="lg">
                {teamBids}
                {yourTurn && <Button variant={count ? 'default' : 'filled'} leftSection={<Plus size={18} aria-hidden="true" />} onClick={() => setForm({ opened: true })}>Add Request</Button>}
              </Group>
            </>
          ))}
          {pending && (
            <>
              <Text className={classes.lead}>
                {allAtOnce ? (
                  <>You’re signed up for <RankBadge rank={count} /> {count === 1 ? 'shift' : 'shifts'} in ranked order. Every change is saved.<br />Until the bid closes, you can select more shifts, withdraw from them and change their ranking.</>
                ) : (
                  <>Your selection is locked in. You picked <RankBadge rank={count} /> {count === 1 ? 'shift' : 'shifts'} in ranked order.<br />A scheduler is reviewing your bid. Once it’s approved, the next employee’s turn starts. Until then you can withdraw a {noun}, but not add one.</>
                )}
              </Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {approved && (
            <>
              <Text className={classes.lead}>
                A scheduler approved your bid. <RankBadge rank={approvedCount} /> of {plural(count, noun)} {approvedCount === 1 ? 'was' : 'were'} approved.<br />
                Your turn is over and the next employee is bidding now, so your {noun}s can’t be changed anymore.
              </Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {skipped && (
            <>
              <Text className={classes.lead}>
                You skipped your turn, so you didn’t {shiftBid ? 'select any shifts' : 'request any leave'} in this bid.<br />
                The next employee is bidding now. This can’t be undone.
              </Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {withdrawn && (
            <>
              <Text className={classes.lead}>
                You withdrew {shiftBid ? 'from all your shifts' : 'all your requests'}, so you won’t get any {shiftBid ? 'shifts' : 'leave'} in this bid.<br />
                Your turn is over, so you can’t {shiftBid ? 'select shifts' : 'add requests'} anymore.
              </Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {closed && (
            <>
              <Text className={classes.lead}>
                {isDecided(bid) ? (
                  <>Bidding is closed. <RankBadge rank={approvedCount} /> of {plural(count, noun)} {approvedCount === 1 ? 'was' : 'were'} approved.<br />The agency approves {shiftBid ? 'shifts' : 'leave'} by its own rules, usually seniority.</>
                ) : (
                  <>Bidding is closed, so your bid can’t be changed anymore.<br />A scheduler is now approving or rejecting the bids. Your {plural(count, noun)} {count === 1 ? 'stays' : 'stay'} pending until then.</>
                )}
              </Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {bid.state === 'missed' && (
            <>
              <Text className={classes.lead}>{allAtOnce ? 'The bid closed before you signed up for a shift, so nothing was sent.' : 'The bid closed before you submitted, so nothing was sent.'}</Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {bid.state === 'taken-down' && (
            <>
              <Text className={classes.lead}>A scheduler took this bid down. Your {noun}s are canceled.</Text>
              {!shiftBid && <Group justify="flex-end" mt="lg">{teamBids}</Group>}
            </>
          )}
          {showList && (count ? (
            <>
              <RequestList
                state={state}
                ranking={ranking}
                editable={yourTurn && !shiftBid}
                deletable={ranking && !allAtOnce}
                withdrawable={pending}
                readOnly={approved || closed}
                onEdit={(request) => setForm({ opened: true, request })}
                onDelete={setRemoving}
              />
              {ranking && count > 1 && <Text size="sm" className={classes.tip}>Tip: Drag and drop, or use the arrow buttons, to set your preferred priority.</Text>}
            </>
          ) : (
            <div className={classes.empty}>
              {offersShifts ? (
                <>
                  <Text c="dimmed">Your selected shifts will appear here.</Text>
                  <Text c="dimmed">Once they are here, use drag and drop to reorder and set their priority.</Text>
                </>
              ) : (
                <>
                  <Text c="dimmed">No requests yet.</Text>
                  <Text c="dimmed">Click “+ Add Request” to get started.</Text>
                </>
              )}
            </div>
          ))}
        </Card>
        {offersShifts && (draft || pending) && <OfferedShifts state={state} selectable={draft || allAtOnce} readOnly={pending && !allAtOnce} />}
        {shiftBid && (closed || approved || skipped || withdrawn) && <OfferedShifts state={state} readOnly />}
      </div>
      {draft && !allAtOnce && (
        <div className={classes.footer}>
          {yourTurn && <Button variant="default" className={classes.withdraw} onClick={() => setSkipping(true)}>Skip turn</Button>}
          <Tooltip label={shiftBid ? 'Select a shift first' : 'Add a request first'} disabled={count > 0}>
            <Button
              data-disabled={!count || undefined}
              aria-disabled={!count || undefined}
              onClick={(event) => (count ? setSubmitting(true) : event.preventDefault())}
            >
              Submit
            </Button>
          </Tooltip>
        </div>
      )}
      {!shiftBid && (
        <RequestFormModal
          opened={form.opened}
          bid={bid}
          request={form.request}
          alertsFor={(request) => bidAlerts(request, bid.requests, 'vacation')}
          onClose={() => setForm((value) => ({ ...value, opened: false }))}
          onSave={state.save}
        />
      )}
      <WithdrawSignUpModal
        request={pending ? removing : null}
        mode={bid.mode}
        kind={kindOf(bid)}
        last={count === 1}
        onClose={() => setRemoving(null)}
        onConfirm={() => { if (removing) (allAtOnce ? state.remove : state.withdraw)(removing.id); setRemoving(null) }}
      />
      <DeleteRequestModal request={pending ? null : removing} noun={noun} onClose={() => setRemoving(null)} onConfirm={() => { if (removing) state.remove(removing.id); setRemoving(null) }} />
      {!shiftBid && (allAtOnce
        ? <ViewSignUpsModal bid={bid} opened={teamOpen} onClose={() => setTeamOpen(false)} />
        : <TeamBidsModal bid={bid} opened={teamOpen} onClose={() => setTeamOpen(false)} />)}
      <SubmitBidModal opened={submitting} kind={kindOf(bid)} onClose={() => setSubmitting(false)} onConfirm={() => { state.submit(); setSubmitting(false) }} />
      <SkipTurnModal count={count} kind={kindOf(bid)} opened={skipping} onClose={() => setSkipping(false)} onConfirm={() => { state.skip(); setSkipping(false) }} />
      <LeaveBidModal count={state.unsubmitted} noun={noun} opened={!!state.leaving} onClose={state.cancelLeave} onConfirm={state.confirmLeave} />
    </div>
  )
}

/** Desktop body below the filters: the bid list on the left, the open bid on the right. */
export default function VacationBiddingWorkspace({ state }: { state: VacationBiddingState }) {
  return (
    <div className={classes.workspace}>
      <BidList state={state} />
      <BidDetail state={state} />
    </div>
  )
}
