import { memo, useEffect, useRef, type CSSProperties } from 'react'
import { useElementSize, useMergedRef, useReducedMotion } from '@mantine/hooks'
import { UnstyledButton, VisuallyHidden } from '@mantine/core'
import { ChevronDown, Plus, TriangleAlert } from 'lucide-react'
import ShiftChip from '../../schedule/ShiftChip'
import { dayNumber, describeChip, formatFullDate, formatHeader, formatHours, formatWeekday, isPeriodStart } from '../../schedule/data'
import {
  ACTIVITY_LABELS_WIDTH, DAY_MAX_WIDTH, SHOW_TAG_LABELS, cellViewFor, fitColumns, type CellLayout, type CellView, type ViewDensity,
} from '../../../tokens/workforce'
import GridContextMenu, { type GridMenuActions } from '../GridContextMenu'
import StackedChip from '../StackedChip'
import { shortName } from '../data'
import { bellFits, cellMarks } from '../attachments'
import { WithAttachmentMark } from '../AttachmentMark'
import { HEADER_ROW } from '../model'
import type { GridSelection } from '../useGridSelection'
import { activityLabel, locationPath } from './activities'
import type { ActivityCell, ActivityModel, ActivityRow } from './model'
import { ShownElsewhereMark } from '../ShownElsewhereMark'
import { shownElsewhereLabel } from '../shownElsewhere'
import workforce from '../Workforce.module.css'
import classes from './ActivityGrid.module.css'

export interface ActivityGridProps {
  model: ActivityModel
  selection: GridSelection
  view: ViewDensity
  today: number
  /** Collapses or opens a group: its `ActivityGroup.id` */
  onToggleGroup: (id: string) => void
  contextMenu?: GridMenuActions
  /** Find in schedule: this person's cells flash. Set it again (after null) to flash again. */
  found?: string | null
}

/**
 * What a cell shows: the person and the activity's code (dropped first when there's no room). Times that aren't the
 * activity's set ones go on a second line. Detailed: name, then code and times, always.
 */
function CellText({ cell, cells, layout }: { cell: ActivityCell; cells: CellView; layout: CellLayout }) {
  const { start, end } = cell.span
  if (cells === 'detailed') {
    return (
      <span className={classes.text} data-lines="2">
        <span className={classes.name}>{shortName(cell.member)}</span>
        <span className={classes.meta}>
          <span className={classes.code}>{cell.code}</span>
          <span className={`${classes.long} tabular`}>{formatHours(start, end)}</span>
          <span className={`${classes.short} tabular`}>{formatHours(start, end, true)}</span>
        </span>
      </span>
    )
  }
  // Other times than its group's (no demand that day, or extra segments): they get a line of their own, before the code
  if (cell.custom) {
    return (
      <span className={classes.text} data-lines="2">
        <span className={classes.name}>{shortName(cell.member)}</span>
        <span className={classes.meta}>
          {layout === 'comfortable' && <span className={classes.code}>{cell.code}</span>}
          <span className="tabular">{formatHours(start, end, true)}</span>
        </span>
      </span>
    )
  }
  return (
    <span className={classes.text}>
      <span className={classes.name}>{shortName(cell.member)}</span>
      {layout === 'comfortable' && <span className={classes.code}>{cell.code}</span>}
    </span>
  )
}

interface CellState {
  row: string
  day: number
  selected: boolean
  active: boolean
  edges: string
  tabStop: boolean
  layout: CellLayout
  boundary: boolean
  stopEscape: boolean
  cells: CellView
}

const SlotCell = memo(function SlotCell({ cell, needed, closed, same, found, location, ...state }: CellState & {
  cell: ActivityCell | null
  /** An empty place the location needs filled */
  needed: boolean
  /** Empty, and the location is closed for the activity that day: disabled */
  closed: boolean
  /** Holds the selected cell's person */
  same: boolean
  found: boolean
  location: string
}) {
  const { attached, reminder, bell, corner } = cellMarks(cell?.chip, null, bellFits(state.cells, state.layout))
  const where = `${location}, ${formatHeader(state.day)}`
  const label = cell
    ? `${shortName(cell.member)}, ${where}: ${describeChip(cell.shown)}${shownElsewhereLabel(cell.chip, state.day)}${cell.warning ? `. Warning: ${cell.warning}` : ''}${attached ? `. Attached: ${attached}` : ''}${reminder ? `. Reminders: ${reminder}` : ''}`
    : `${where}: ${closed ? 'closed, no one works here' : needed ? 'empty, needed' : 'empty, not needed'}`
  const chip = cell && (
    state.cells === 'stacked'
      ? <StackedChip chip={cell.shown} />
      : (
        <ShiftChip
          chip={cell.shown}
          density={state.layout}
          interactive={false}
          tagLabels={SHOW_TAG_LABELS}
          reminder={bell}
          content={state.layout === 'mini' ? undefined : <CellText cell={cell} cells={state.cells} layout={state.layout} />}
        />
      )
  )
  return (
    <div
      role="gridcell"
      className={`${workforce.cell} ${classes.cell}`}
      data-mantine-stop-propagation={state.stopEscape ? 'true' : undefined}
      data-row={state.row}
      data-day={state.day}
      tabIndex={state.tabStop ? 0 : -1}
      aria-selected={closed ? undefined : state.selected}
      aria-disabled={closed || undefined}
      data-selectable={closed ? undefined : ''}
      data-closed={closed || undefined}
      data-active={state.active || undefined}
      data-edges={state.selected ? state.edges : undefined}
      data-density={state.layout}
      data-boundary={state.boundary || undefined}
      data-needed={(!cell && needed) || undefined}
      data-same={same || undefined}
      data-found={found || undefined}
      aria-label={label}
    >
      {cell?.warning && <TriangleAlert size={16} strokeWidth={2} className={workforce.warnMark} aria-hidden="true" />}
      <ShownElsewhereMark chip={cell?.chip} />
      {chip ? (
        <span className={classes.chipWrap}><WithAttachmentMark attached={corner}>{chip}</WithAttachmentMark></span>
      ) : closed ? null : (
        <span className={classes.place} data-needed={needed || undefined}>
          <Plus size={18} strokeWidth={1.75} className={workforce.add} aria-hidden="true" />
        </span>
      )}
    </div>
  )
})

/**
 * Activity View's grid: for the picked kind of work, each activity at its set times (then at any other times someone
 * works it) as a collapsible group,
 * its locations, and a line per person or needed place. Empty cells are places to assign someone to. Selecting works
 * as in Work Scheduling (see `useGridSelection`); the selected person's other cells get a dashed outline.
 */
export default function ActivityGrid({ model, selection, view, today, onToggleGroup, contextMenu, found = null }: ActivityGridProps) {
  const { days } = model
  const { ref: sizeRef, width } = useElementSize<HTMLDivElement>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useMergedRef(sizeRef, scrollRef)
  const single = days.length === 1
  const { layout } = fitColumns(single ? Math.min(width, DAY_MAX_WIDTH) : width, days.length, { wide: ACTIVITY_LABELS_WIDTH, narrow: ACTIVITY_LABELS_WIDTH })
  const compact = layout !== 'comfortable'
  const mini = layout === 'mini'
  const cells = cellViewFor(view, layout)
  const active = selection.active
  const activeCell = active?.day != null ? model.cellAt(active.row, active.day) : null
  const activeDay = active && model.byKey.get(active.row)?.kind === 'slot' ? active.day : null
  const person = activeCell?.member.id ?? null
  const reduceMotion = useReducedMotion()
  const esc = selection.escapeProps
  const stopEscape = 'data-mantine-stop-propagation' in esc

  // Find in schedule: bring the person's first cell into view
  useEffect(() => {
    const scroller = scrollRef.current
    const first = found && scroller?.querySelector<HTMLElement>('[data-found]')
    if (!scroller || !first) return
    const offset = first.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    scroller.scrollTo({ top: scroller.scrollTop + offset - (scroller.clientHeight - first.offsetHeight) / 2, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [found, reduceMotion])

  const style = { gridTemplateColumns: `var(--workforce-activity-width) var(--workforce-location-width) repeat(${days.length}, minmax(0, 1fr))` } as CSSProperties

  const renderRow = (row: ActivityRow) => {
    switch (row.kind) {
      case 'group': {
        const time = formatHours(row.start, row.end)
        return (
          <div role="row" className={workforce.row} key={row.key}>
            <div role="rowheader" className={classes.group} style={{ gridColumn: `span ${days.length + 2}` }}>
              <UnstyledButton
                className={classes.toggle}
                data-row={row.key}
                data-day="label"
                {...esc}
                tabIndex={selection.isTabStop(row.key, null) ? 0 : -1}
                aria-expanded={row.expanded}
                aria-describedby={`${row.key}-meta`}
                onClick={() => onToggleGroup(row.id)}
              >
                <ChevronDown size={16} strokeWidth={2} className={workforce.chevron} data-collapsed={!row.expanded || undefined} aria-hidden="true" />
                <span className={`${classes.groupTime} tabular`}>{time}</span>
                <span className={classes.groupName}>{activityLabel(row.code)}</span>
                <span className={classes.groupCode}>{row.code}</span>
              </UnstyledButton>
              {/* The counts sit at the row's right end, over the days */}
              <span id={`${row.key}-meta`} className={classes.groupMeta}>
                {row.locations} {row.locations === 1 ? 'location' : 'locations'} · {row.assignments} {row.assignments === 1 ? 'assignment' : 'assignments'} · <span className="tabular">{row.hours.toFixed(1)}h</span> scheduled
              </span>
            </div>
          </div>
        )
      }

      case 'total':
        return (
          <div role="row" className={workforce.row} key={row.key}>
            <div role="rowheader" className={classes.totalLabel} style={{ gridColumn: 'span 2' }}>
              Total hours / demand<VisuallyHidden>, {activityLabel(row.code)}</VisuallyHidden>
            </div>
            {row.hours.map((hours, index) => {
              const demand = row.demand[index]
              return (
                <div
                  role="gridcell"
                  className={`${classes.total} tabular`}
                  data-boundary={(index > 0 && isPeriodStart(days[index])) || undefined}
                  data-short={(demand > 0 && hours < demand) || undefined}
                  aria-label={demand > 0 ? `${formatFullDate(days[index])}: ${hours.toFixed(1)} of ${demand} hours` : `${formatFullDate(days[index])}: ${hours.toFixed(1)} hours, no demand`}
                  key={days[index]}
                >
                  {hours.toFixed(mini ? 0 : 1)}
                  {demand > 0 ? <span className={classes.demand}>{mini ? '/' : ' / '}{demand}</span> : null}
                </div>
              )
            })}
          </div>
        )

      case 'slot': {
        const last = row.line === row.lines - 1
        const rowSelected = selection.isRowSelected(row.key)
        const rowActive = active?.row === row.key && activeDay !== null
        const place = locationPath(row.location)
        return (
          <div role="row" className={workforce.row} key={row.key}>
            <div className={classes.activity} data-last={last || undefined} aria-hidden={!row.first || undefined}>
              {row.first && <span className={classes.activityName}>{activityLabel(row.code)}</span>}
            </div>
            <div
              role="rowheader"
              className={classes.location}
              data-row-header=""
              data-last={last || undefined}
              data-selected={rowSelected || undefined}
              data-active={rowActive || undefined}
              data-row={row.key}
              data-day="label"
              {...esc}
              tabIndex={selection.isTabStop(row.key, null) ? 0 : -1}
            >
              {row.line === 0
                ? <span className={classes.locationName}>{place}</span>
                : <VisuallyHidden>{place}, line {row.line + 1}</VisuallyHidden>}
            </div>
            {row.cells.map((cell, index) => {
              const day = days[index]
              const selected = selection.isSelected(row.key, day)
              return (
                <SlotCell
                  key={day}
                  cell={cell}
                  needed={row.needed[index]}
                  closed={!cell && row.closed[index]}
                  same={!!cell && cell.member.id === person && !(active?.row === row.key && active.day === day)}
                  found={!!cell && cell.member.id === found}
                  location={place}
                  row={row.key}
                  day={day}
                  selected={selected}
                  active={active?.row === row.key && active.day === day}
                  edges={selected ? selection.edges(row.key, day) : ''}
                  tabStop={selection.isTabStop(row.key, day)}
                  layout={layout}
                  boundary={index > 0 && isPeriodStart(day)}
                  stopEscape={stopEscape}
                  cells={cells}
                />
              )
            })}
          </div>
        )
      }
    }
  }

  const grid = (
    <div
      {...selection.gridProps}
      className={workforce.grid}
      style={style}
      role="grid"
      aria-multiselectable="true"
      aria-label="Activity schedule"
      aria-colcount={days.length + 2}
      data-view={view}
      data-dragging={selection.dragging || undefined}
    >
      <div role="row" className={workforce.row}>
        <div role="columnheader" className={`${workforce.corner} ${classes.corner}`} style={{ gridColumn: 'span 2' }} data-row={HEADER_ROW} data-day="label" {...esc} tabIndex={selection.isTabStop(HEADER_ROW, null) ? 0 : -1}>
          <span className={classes.cornerActivity}>Activity</span>
          <span>Location</span>
        </div>
        {days.map((day) => (
          <div
            role="columnheader"
            key={day}
            className={workforce.dayHeader}
            data-today={day === today || undefined}
            data-active={day === activeDay || undefined}
            data-selected={selection.isColumnSelected(day) || undefined}
            data-row={HEADER_ROW}
            data-day={day}
            {...esc}
            tabIndex={selection.isTabStop(HEADER_ROW, day) ? 0 : -1}
            data-density={layout}
            aria-label={`${formatFullDate(day)}${day === today ? ', today' : ''}`}
          >
            <span aria-hidden="true" className="tabular">
              {single ? (
                <><span className={workforce.weekday}>{formatFullDate(day).split(', ')[0]}</span>, {formatFullDate(day).split(', ').slice(1).join(', ')}</>
              ) : mini ? (
                <span className={workforce.stackedDate}><span className={workforce.weekday}>{formatWeekday(day).slice(0, 2)}</span>{dayNumber(day)}</span>
              ) : compact ? (
                <><span className={workforce.weekday}>{formatWeekday(day).slice(0, 2)}</span> {dayNumber(day)}</>
              ) : (
                <><span className={workforce.weekday}>{formatWeekday(day)}</span> {formatHeader(day).split(', ')[1]}</>
              )}
            </span>
          </div>
        ))}
      </div>
      {model.rows.length === 0 && (
        <div className={classes.empty} style={{ gridColumn: `span ${days.length + 2}` }}>Nothing scheduled for this activity in this range.</div>
      )}
      {model.rows.map(renderRow)}
    </div>
  )

  return (
    <div
      ref={scrollerRef}
      className={workforce.scroller}
      data-layout={layout}
      data-single-day={single || undefined}
      data-cells={cells === 'codes' ? undefined : cells}
    >
      {contextMenu ? <GridContextMenu {...contextMenu}>{grid}</GridContextMenu> : grid}
      <VisuallyHidden role="status">{selection.selected.size > 1 ? `${selection.selected.size} cells selected` : ''}</VisuallyHidden>
    </div>
  )
}
