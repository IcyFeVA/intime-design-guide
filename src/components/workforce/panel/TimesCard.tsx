import { useRef, useState } from 'react'
import { ActionIcon, Button, Group, SimpleGrid, Stack, Text, Tooltip } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { CircleAlert, CircleCheck, Plus, X } from 'lucide-react'
import { formatDuration, formatHour } from '../../schedule/data'
import type { SegmentDetails } from '../data'
import { endValue, fromIso, longSpanWarning, normalizeEnd, parseTime, timeValue, toIso } from './format'
import { TimeField } from './TimeField'
import { checkPunch, punchMessage, type PunchCheck, type PunchWindow } from './punch'
import classes from '../WorkforcePanel.module.css'

/**
 * The selected segment's times: the scheduled day (moves its whole assignment), start, end and hours, and the
 * actual times once set. Each time saves when focus leaves its field (or on Enter). Without a `day` (a new
 * assignment for several days) there's no date field. With a `punch` window, the actual times are punches: each is
 * checked against the scheduled time and marked accepted (green) or outside the window (red).
 */
export function TimesCard({ start: savedStart, end: savedEnd, day, onTimes, onMoveDay, actual, onActual, punch, warnLong = true, readOnly = false }: {
  start: number
  end: number
  /** Missing: no Scheduled date field (several days) */
  day?: number
  /** Save new times. Returns an error to show, or null when saved. */
  onTimes: (start: number, end: number) => string | null
  /** Missing: the day can't change here */
  onMoveDay?: (day: number) => void
  actual: SegmentDetails['actual']
  /** Missing: no actual times (e.g. leave) */
  onActual?: (actual: SegmentDetails['actual']) => void
  /** The agency's punch acceptance window. Set for staff who punch in and out: their actual times are checked against it. */
  punch?: PunchWindow
  /** Warn about spans over 16h. Off for leave, which can last all day. */
  warnLong?: boolean
  readOnly?: boolean
}) {
  const [start, setStart] = useState(timeValue(savedStart))
  const [end, setEnd] = useState(endValue(savedStart, savedEnd))
  const [error, setError] = useState<string | null>(null)
  // The card stays mounted while saving (so focus can move on to End); new saved times (a save or Undo) refill the fields
  const savedKey = `${savedStart}|${savedEnd}`
  const [synced, setSynced] = useState(savedKey)
  if (synced !== savedKey) {
    setSynced(savedKey)
    setStart(timeValue(savedStart))
    setEnd(endValue(savedStart, savedEnd))
    setError(null)
  }

  const from = parseTime(start)
  const to = parseTime(end)
  const draft = from !== null && to !== null && from !== to ? { start: from, end: normalizeEnd(from, to) } : null
  const warning = warnLong && draft && longSpanWarning(draft.start, draft.end)

  const commit = () => {
    if (from === null || to === null) return setError('Type times like 0800, 830 or 17:30')
    if (from === to) return setError(`Starts and ends at ${formatHour(from)}`)
    if (!draft || (draft.start === savedStart && draft.end === savedEnd)) return setError(null)
    setError(onTimes(draft.start, draft.end))
  }

  return (
    <div className={classes.times}>
      <SimpleGrid
        cols={day === undefined ? 3 : 4}
        spacing={8}
        onBlur={(event) => { if ((event.target as HTMLElement).tagName === 'INPUT') commit() }}
        onKeyDown={(event) => { if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') commit() }}
      >
        {day !== undefined && (
          <DatePickerInput
            label="Scheduled"
            value={toIso(day)}
            onChange={(value) => value && onMoveDay?.(fromIso(value))}
            valueFormat="MMM D"
            size="sm"
            readOnly={readOnly || !onMoveDay}
          />
        )}
        <TimeField label="Start" value={start} onChange={setStart} error={!!error} readOnly={readOnly} />
        <TimeField label="End" value={end} onChange={setEnd} error={!!error} readOnly={readOnly} />
        <div className={classes.hoursValue}><Hours span={draft} /></div>
      </SimpleGrid>
      {error && <Text size="xs" mt={6} c="var(--text-error-default)" role="alert">{error}. Not saved.</Text>}
      {!error && warning && <Text size="xs" mt={6} c="var(--text-warning-default)">{warning}</Text>}
      {!onActual ? null : actual
        ? <ActualTimes key={`${actual.start}:${actual.end}:${actual.day}`} actual={actual} day={day} scheduled={{ start: savedStart, end: savedEnd }} punch={punch} onChange={onActual} readOnly={readOnly} />
        : !readOnly && (
          <Button variant="subtle" size="xs" mt={6} leftSection={<Plus size={14} aria-hidden="true" />} className={classes.linkButton} onClick={() => onActual({ start: savedStart, end: savedEnd })}>
            Actual
          </Button>
        )}
    </div>
  )
}

/**
 * Actual times: the date (the scheduled day unless changed), start, end and the hours they add up to. Without a `day`
 * (a new assignment for several days) there's no date field: each day's actual times are on that day. With a `punch`
 * window, start and end are checked separately against the scheduled times, as typed.
 */
function ActualTimes({ actual, day, scheduled, punch, onChange, readOnly }: {
  actual: NonNullable<SegmentDetails['actual']>
  day?: number
  scheduled: { start: number; end: number }
  punch?: PunchWindow
  onChange: (actual: SegmentDetails['actual']) => void
  readOnly: boolean
}) {
  const [start, setStart] = useState(timeValue(actual.start))
  const [end, setEnd] = useState(endValue(actual.start, actual.end))
  const from = parseTime(start)
  const to = parseTime(end)
  const draft = from !== null && to !== null && from !== to ? { start: from, end: normalizeEnd(from, to) } : null
  // The date picker's calendar takes focus; saving then would remount this row and close it. Picking a date saves the times too.
  const pickingDate = useRef(false)
  const commit = () => {
    if (pickingDate.current) return
    if (draft && (draft.start !== actual.start || draft.end !== actual.end)) onChange({ ...draft, day: actual.day })
  }
  // An actual date after the scheduled one moves both punches by whole days
  const dayOffset = day !== undefined && actual.day !== undefined ? actual.day - day : 0
  const punchIn = punch && from !== null ? checkPunch(scheduled.start, from, punch.start, dayOffset) : null
  const punchOut = punch && draft ? checkPunch(scheduled.end, draft.end, punch.end, dayOffset) : null
  const row = (
    <SimpleGrid
      cols={day === undefined ? 3 : 4}
      spacing={8}
      mt={10}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) commit() }}
      onKeyDown={(event) => { if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') commit() }}
    >
      {day !== undefined && (
        <DatePickerInput
          label="Actual"
          aria-label="Actual date"
          value={toIso(actual.day ?? day)}
          onChange={(value) => {
            if (!value) return
            const next = fromIso(value)
            // Kept only when it differs, so the actual date follows the scheduled one until it's changed
            const times = draft ?? actual
            onChange({ start: times.start, end: times.end, ...(next === day ? {} : { day: next }) })
          }}
          valueFormat="MMM D"
          size="sm"
          readOnly={readOnly}
          popoverProps={{ onOpen: () => { pickingDate.current = true }, onClose: () => { pickingDate.current = false } }}
        />
      )}
      <TimeField label={day === undefined ? 'Actual start' : 'Start'} aria-label="Actual start" value={start} onChange={setStart} readOnly={readOnly} {...punchProps(punchIn)} />
      <TimeField label={day === undefined ? 'Actual end' : 'End'} aria-label="Actual end" value={end} onChange={setEnd} readOnly={readOnly} {...punchProps(punchOut)} />
      <div className={classes.hoursValue}>
        <Hours span={draft} />
        {!readOnly && (
          <Tooltip label="Remove actual times">
            <ActionIcon variant="subtle" color="gray" size={28} aria-label="Remove actual times" onClick={() => onChange(null)}><X size={16} /></ActionIcon>
          </Tooltip>
        )}
      </div>
    </SimpleGrid>
  )
  if (!punch) return row
  return (
    <>
      {row}
      <Stack gap={4} mt={8}>
        {punchIn && <PunchNote check={punchIn} message={punchMessage('in', punchIn, punch.start)} />}
        {punchOut && <PunchNote check={punchOut} message={punchMessage('out', punchOut, punch.end)} />}
      </Stack>
    </>
  )
}

/** Marks a punched time's field: green when accepted, red when outside the window */
const punchProps = (check: PunchCheck | null) => (check ? { 'data-punch': check.accepted ? 'accepted' : 'outside' } : {})

/** One punch, said in words with an icon, so the color isn't the only sign */
function PunchNote({ check, message }: { check: PunchCheck; message: string }) {
  const Icon = check.accepted ? CircleCheck : CircleAlert
  return (
    <Group gap={6} wrap="nowrap" align="flex-start" c={check.accepted ? 'var(--text-success-default)' : 'var(--text-error-default)'}>
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
      <Text size="xs" c="inherit">{message}</Text>
    </Group>
  )
}

/** Hours a start/end pair adds up to: a value, not a field. "+1" when it ends the next day. */
export function Hours({ span }: { span: { start: number; end: number } | null }) {
  return (
    <Text size="sm" c="var(--text-info)" className="tabular">
      {span ? formatDuration(span.end - span.start) : '–'}
      {span && span.end > 24 && <Text span size="xs" c="dimmed"> +1</Text>}
    </Text>
  )
}
