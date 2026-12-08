import { memo, useMemo } from 'react'
import { Button, Tooltip, VisuallyHidden } from '@mantine/core'
import { ChevronDown, ChevronUp, Plus, TriangleAlert } from 'lucide-react'
import ShiftChip from '../../schedule/ShiftChip'
import { HolidayLabel } from '../../calendar/CalendarViews'
import { mockHolidays } from '../../calendar/events'
import { dayNumber, describeChip, formatHeader, formatMonthDay, type Chip } from '../../schedule/data'
import { withTimes } from './withTimes'
import { SHOW_TAG_LABELS, cellViewFor, type CellView, type ViewDensity } from '../../../tokens/workforce'
import GridContextMenu, { type GridMenuActions } from '../GridContextMenu'
import { WithAttachmentMark } from '../AttachmentMark'
import { ShownElsewhereMark } from '../ShownElsewhereMark'
import { shownElsewhereLabel } from '../shownElsewhere'
import DetailedChip from '../DetailedChip'
import StackedChip from '../StackedChip'
import DayNoteChip from '../DayNoteChip'
import { bellFits, cellMarks, type Attachments } from '../attachments'
import { rankLabels, shortName, type WorkforceMember } from '../data'
import type { GridModel } from '../model'
import { WEEKLY_HOURS_CAP, workedHours } from '../warnings'
import { monthDays, monthName, monthTitle, monthWeeks, yearOf } from './months'
import type { MonthWindow } from './useMonthWindow'
import type { CalendarSelection } from './useCalendarSelection'
import wf from '../Workforce.module.css'
import classes from './EmployeeCalendar.module.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const holidays = new Map(mockHolidays.map((holiday) => [holiday.day, holiday]))
const hoursText = (hours: number) => `${Math.round(hours * 10) / 10}h`

interface SlotProps {
  row: string
  day: number
  chip: Chip | null
  /** Tasks or a note on a day with no assignment */
  held: Attachments | null
  warning: string | null
  /** Compact: codes and times; Detailed: names and times; Stacked: bars */
  cells: CellView
  selected: boolean
  /** The slot the keyboard and the panel work on, inside a larger selection */
  active: boolean
  tabStop: boolean
  stopEscape: boolean
}

/** One block of a day, or a day's empty space (a + on hover). Memoised: a drag step re-renders only the slots that changed. */
const Slot = memo(function Slot({ row, day, chip, held, warning, cells, selected, active, tabStop, stopEscape }: SlotProps) {
  const { attached, reminder, bell, corner } = cellMarks(chip, held, bellFits(cells))
  return (
    <div
      role="button"
      className={classes.slot}
      data-row={row}
      data-day={day}
      data-empty={(!chip && !held) || undefined}
      data-selected={selected || undefined}
      data-active={active || undefined}
      aria-pressed={selected}
      tabIndex={tabStop ? 0 : -1}
      data-mantine-stop-propagation={stopEscape ? 'true' : undefined}
      aria-label={`${formatHeader(day)}: ${chip ? describeChip(chip) : 'no activity'}${shownElsewhereLabel(chip, day)}${warning ? `. Warning: ${warning}` : ''}${attached ? `. Attached: ${attached}` : ''}${reminder ? `. Reminders: ${reminder}` : ''}`}
    >
      {warning && <TriangleAlert size={16} strokeWidth={2} className={wf.warnMark} aria-hidden="true" />}
      <ShownElsewhereMark chip={chip} />
      {chip ? (
        <WithAttachmentMark attached={corner}>
          {cells === 'detailed' ? <DetailedChip chip={chip} />
            : cells === 'stacked' ? <StackedChip chip={chip} />
              : <ShiftChip chip={withTimes(chip)} interactive={false} tagLabels={SHOW_TAG_LABELS} reminder={bell} />}
        </WithAttachmentMark>
      ) : held ? (
        <DayNoteChip held={held} cells={cells} density="comfortable" />
      ) : (
        <Plus size={16} strokeWidth={1.75} className={classes.add} aria-hidden="true" />
      )}
    </div>
  )
})

/** A week's hours. Over the weekly cap: a warning badge with the cap in its tooltip. */
function WeekHours({ hours }: { hours: number }) {
  const over = hours > WEEKLY_HOURS_CAP
  const text = hoursText(hours)
  return (
    <div role="gridcell" className={classes.hours}>
      {over ? (
        <Tooltip label={`${text} of ${WEEKLY_HOURS_CAP}h weekly cap`}>
          <span className={`${classes.over} tabular`} tabIndex={0} aria-label={`${text}, over the ${WEEKLY_HOURS_CAP}h weekly cap`}>
            <TriangleAlert size={12} strokeWidth={2.25} aria-hidden="true" />{text}
          </span>
        </Tooltip>
      ) : (
        <span className="tabular" aria-label={`${text} this week`}>{hours ? text : '–'}</span>
      )}
    </div>
  )
}

export interface EmployeeCalendarProps {
  window: MonthWindow
  member: WorkforceMember
  /** The person's model (`buildGridModel` with just them): their lines and warnings per day, for the slots and the panel */
  model: GridModel
  selection: CalendarSelection
  today: number
  contextMenu?: GridMenuActions
  /** Copy mode is on: slots show a copy cursor and a dashed outline on hover */
  assigning?: boolean
  /** The View menu's density, as in Work Scheduling: Compact (codes and times), Detailed or Stacked */
  view?: ViewDensity
}

/**
 * Employee View: one person's schedule as a calendar. Weeks (Monday to Sunday) are rows, each day lists its blocks,
 * and a week's hours sit on the right. Months load as you scroll; their label sticks to the top while they're on screen.
 */
export default function EmployeeCalendar({ window: win, member, model, selection, today, contextMenu, assigning = false, view = 'compact' }: EmployeeCalendarProps) {
  // Days are always wide here, so every density gets its full cells
  const cells = cellViewFor(view, 'comfortable')
  const lines = useMemo(() => model.rows.flatMap((row) => (row.kind === 'member' ? [row] : [])), [model])
  const dayIndex = useMemo(() => new Map(model.days.map((day, index) => [day, index])), [model.days])
  const stopEscape = 'data-mantine-stop-propagation' in selection.escapeProps
  const active = selection.active
  const multiple = selection.selected.size > 1

  // The month on top: how many days the person works and their hours
  const topMonth = win.visible.first
  const summary = useMemo(() => {
    const worked = monthDays(topMonth).map((day) => workedHours(member.chips(day)))
    return { days: worked.filter(Boolean).length, of: worked.length, hours: worked.reduce((sum, hours) => sum + hours, 0) }
  }, [member, topMonth])

  const dayCell = (day: number) => {
    const at = dayIndex.get(day)
    const holiday = holidays.get(day)
    const slots = at === undefined ? [] : lines.filter((row) => row.line === 0 || row.cells[at] !== null)
    return (
      <div role="gridcell" key={day} className={classes.day} aria-label={`${formatHeader(day)}${day === today ? ', today' : ''}`}>
        <div className={classes.dayHead}>
          <span className={`${classes.date} tabular`} data-today={day === today || undefined} data-first={dayNumber(day) === 1 || undefined} aria-hidden="true">
            {dayNumber(day) === 1 ? formatMonthDay(day) : dayNumber(day)}
          </span>
          {holiday && <HolidayLabel holiday={holiday} />}
        </div>
        <div className={classes.slots}>
          {at !== undefined && slots.map((row) => (
            <Slot
              key={row.key}
              row={row.key}
              day={day}
              chip={row.shown[at]}
              held={row.held[at]}
              warning={row.warnings[at]}
              cells={cells}
              selected={selection.isSelected(row.key, day)}
              active={multiple && active?.row === row.key && active.day === day}
              tabStop={selection.isTabStop(row.key, day)}
              stopEscape={stopEscape}
            />
          ))}
        </div>
      </div>
    )
  }

  const grid = (
    <div
      {...selection.gridProps}
      className={classes.grid}
      role="grid"
      aria-multiselectable="true"
      aria-label={`${shortName(member)}’s schedule`}
      data-dragging={selection.dragging || undefined}
    >
      <div role="row" className={classes.header} data-calendar-header="">
        <div className={classes.corner} aria-hidden="true" />
        {WEEKDAYS.map((weekday) => <div role="columnheader" key={weekday} className={classes.weekday}>{weekday}</div>)}
        <div role="columnheader" className={`${classes.weekday} ${classes.hoursHead}`}>Hours</div>
      </div>
      {win.months.map((month) => (
        <section key={month} role="rowgroup" aria-label={monthTitle(month)} className={classes.month} data-month={month}>
          <div className={classes.monthColumn} aria-hidden="true">
            <div className={classes.monthLabel}>
              <span className={classes.monthName}>{monthName(month)}</span>
              <span className={classes.monthYear}>{yearOf(month)}</span>
            </div>
          </div>
          <div className={classes.weeks}>
            {monthWeeks(month).map((monday) => {
              const days = Array.from({ length: 7 }, (_, index) => monday + index)
              return (
                <div role="row" key={monday} className={classes.week} data-week={monday}>
                  {days.map(dayCell)}
                  <WeekHours hours={days.reduce((sum, day) => sum + workedHours(member.chips(day)), 0)} />
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )

  return (
    <div className={classes.root}>
      <div className={classes.summary}>
        <strong>{shortName(member)}</strong>
        <span>{rankLabels[member.rank]}</span>
        <span className="tabular">{monthName(topMonth)}: {summary.days} of {summary.of} days scheduled · {hoursText(summary.hours)}</span>
      </div>
      <div
        {...win.scrollerProps}
        className={`${classes.scroller} ${wf.oneLine}`}
        data-assigning={assigning || undefined}
        data-cells={cells}
      >
        {win.canLoadEarlier && (
          <div className={classes.load}>
            <Button variant="default" size="xs" fw={400} leftSection={<ChevronUp size={14} aria-hidden="true" />} onClick={win.loadEarlier}>Load earlier</Button>
          </div>
        )}
        {contextMenu ? <GridContextMenu {...contextMenu}>{grid}</GridContextMenu> : grid}
        {win.canLoadLater && (
          <div className={classes.load}>
            <Button variant="default" size="xs" fw={400} leftSection={<ChevronDown size={14} aria-hidden="true" />} onClick={win.loadLater}>Load more</Button>
          </div>
        )}
        <VisuallyHidden role="status">{selection.selected.size > 1 ? `${selection.selected.size} selected` : ''}</VisuallyHidden>
      </div>
    </div>
  )
}
