import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, SegmentedControl, Splitter, Switch, Text, Tooltip, Transition } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import { CalendarClock } from 'lucide-react'
import { DesktopDemoFrame, FramePage } from '../schedule/ScheduleChrome'
import { ApprovalFilters, ApprovalTabs } from '../approvals/Approvals'
import ApprovalsWorkspace from '../approvals/ApprovalsWorkspace'
import { useApprovals } from '../approvals/useApprovals'
import { openCount } from '../approvals/data'
import { approvalKinds } from '../../tokens/approvals'
import { CoverageDrawer, type CoverageSelection } from '../schedule/ScheduleDetails'
import { SortModal, type SortField } from '../sort/SortModal'
import type { SortDirection } from '../schedule/FilterSheet'
import { MOCK_TODAY, formatHeader, rangeDays, segmentHours, type Chip } from '../schedule/data'
import {
  DEFAULT_HEADER_LAYOUT, DEFAULT_VIEW_DENSITY, SHOW_OVERNIGHT_SWITCH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, PANEL_WIDTH, TARGET_WIDTH, headerLayouts, workforceRanges, type HeaderLayout, type ViewDensity,
  type WorkforceRange,
} from '../../tokens/workforce'
import {
  applyEdits, dayKey, findUnit, findWatch, openShifts, shortName, stillNeeded, watches, type OpenShift, type Watch, type WatchId, type WorkforceMember,
  type WorkforceSegment, type WorkforceSort,
} from './data'
import { HEADER_ROW, assignDay, blockAt, buildGridModel, memberRowKey, panelContent, type AssignSource } from './model'
import { useGridSelection, type CellRef, type GridActivation, type GridContextTarget } from './useGridSelection'
import { useScheduleEdits } from './useScheduleEdits'
import WorkforceGrid from './WorkforceGrid'
import WorkforcePanel from './WorkforcePanel'
import { WorkforceToolbar, WorkforceViewActions } from './WorkforceChrome'
import EmployeeCalendar from './employee/EmployeeCalendar'
import { EmployeeToolbar } from './employee/EmployeeChrome'
import { useMonthWindow } from './employee/useMonthWindow'
import { useCalendarSelection } from './employee/useCalendarSelection'
import { monthOf } from './employee/months'
import { employeeRequests, fullName } from './employee/requests'
import { AssignBar } from './AssignBar'
import { chipSpanLabel } from './panel/format'
import type { PanelPeople } from './panel/people'
import { FillModal } from './FillModal'
import { describeShift, fillOpenShift } from './fill'
import { copyCells, pasteCells, type ScheduleClipboard } from './clipboard'
import classes from './WorkforceDemo.module.css'

const sortFields: SortField<WorkforceSort>[] = [
  { key: 'watch', label: 'Watch order' },
  { key: 'name', label: 'Name' },
  { key: 'rank', label: 'Rank' },
  { key: 'rankEffective', label: 'Rank, then effective date', description: 'Same rank: by the date the rank took effect' },
  { key: 'rankPrecedence', label: 'Rank, then precedence' },
  { key: 'precedence', label: 'Precedence' },
  { key: 'precedenceRank', label: 'Precedence, then rank' },
]

const ALL_WATCHES: ReadonlySet<WatchId> = new Set(watches.map((watch) => watch.id))

const panelSlide = {
  // `none` once in, so the panel's dialogs (e.g. the task form) are placed in the demo frame, not in the panel
  in: { opacity: 1, transform: 'none' },
  out: { opacity: 0, transform: 'translateX(16px)' },
  transitionProperty: 'opacity, transform',
}

/** Which view the demo shows: the grid (Work Scheduling) or one person's calendar (Employee View) */
export type WorkforceView = 'schedule' | 'employees'
/** Who Employee View opens on */
const DEFAULT_EMPLOYEE = 'anderson'

const DEFAULT_STATUS = '“Today” is Friday, June 5, 2026 in this demo. Click, Shift-click, Ctrl/⌘-click or drag to select cells. Changes in the panel save as you go; Undo reverts them and Reset demo restores the schedule.'
const EMPLOYEES_STATUS = 'One person’s schedule, a week per row. Months load as you scroll, up to 6 months each way; then Load earlier or Load more. Select and edit as on Work Scheduling.'
const APPROVALS_STATUS = 'Preview only. Approvals opens on top of the schedule, so going back is instant and keeps your place.'
const OVERNIGHT_ON = 'Overnight overlap on. Shifts that end the next morning stay on their start day, and a tip points into the next day. Examples in the Night watch: D. Murphy Tue and Wed (22:00–08:00), A. Rossi Thu (23:00–07:00).'
const OVERNIGHT_OFF = 'Overnight overlap off. The same shifts show as plain cells on their start day, as today.'
const DEFAULT_STAFFING: ReadonlySet<WatchId> = new Set(['swing'])
/** How long Find in schedule highlights a row (the CSS flash is a bit shorter) */
const FOUND_MS = 2600

/** A cell to select once the grid has the change: the person, the day, and which of their cells on it (by line, or the first cell that matches) */
interface Reveal {
  member: string
  day: number
  line?: number
  match?: (chip: Chip) => boolean
}

/**
 * The Workforce Scheduling desktop demo: toolbar, grid, details panel, coverage drawer and employee details.
 * `view="employees"` shows one person's calendar instead of the grid (the Employee View page).
 */
export default function WorkforceDemo({ view: demoView = 'schedule' }: { view?: WorkforceView }) {
  const reduceMotion = useReducedMotion()
  const [range, setRange] = useState<WorkforceRange>('week')
  const [anchor, setAnchor] = useState(MOCK_TODAY)
  const [view, setView] = useState<ViewDensity>(DEFAULT_VIEW_DENSITY)
  const [sort, setSort] = useState<WorkforceSort>('watch')
  const [direction, setDirection] = useState<SortDirection>('asc')
  const [sortOpen, setSortOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<ReadonlySet<WatchId>>(new Set())
  const [staffingCollapsed, setStaffingCollapsed] = useState(DEFAULT_STAFFING)
  const [panelOpen, setPanelOpen] = useState(false)
  // The panel keeps its space while it slides out, then its pane closes to 0
  const [panelShown, setPanelShown] = useState(false)
  const [panelWidth, setPanelWidth] = useState(PANEL_WIDTH)
  if (panelOpen && !panelShown) setPanelShown(true)
  const splitterRoot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    splitterRoot.current?.querySelector('[role="separator"]')?.setAttribute('aria-label', 'Resize the details panel')
  }, [])
  const [focusTick, setFocusTick] = useState(0)
  const [hint, setHint] = useState<string | null>(null)
  const [coverage, setCoverage] = useState<CoverageSelection | null>(null)
  const [approvalsOpen, setApprovalsOpen] = useState(false)
  const [menuTarget, setMenuTarget] = useState<GridContextTarget | null>(null)
  const [assign, setAssign] = useState<AssignSource | null>(null)
  const [overnight, setOvernight] = useState(true)
  const [header, setHeader] = useState<HeaderLayout>(DEFAULT_HEADER_LAYOUT)
  const [found, setFound] = useState<string | null>(null)
  const [clipboard, setClipboard] = useState<ScheduleClipboard | null>(null)
  const [fillTarget, setFillTarget] = useState<{ id: string; day: number } | null>(null)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [employee, setEmployee] = useState(DEFAULT_EMPLOYEE)
  const months = useMonthWindow(monthOf(MOCK_TODAY))
  const onEmployees = demoView === 'employees'
  const schedule = useScheduleEdits()
  const edited = useMemo(() => applyEdits(schedule.edits), [schedule.edits])
  const editedMembers = useMemo(() => edited.flatMap((watch) => watch.members), [edited])
  const members = useMemo(() => new Map(editedMembers.map((member) => [member.id, member])), [editedMembers])
  // Employee View counts and lists only the picked person's requests
  const employeeName = fullName(members.get(employee)!)
  const approvals = useApprovals(onEmployees ? { kind: 'activity', initial: employeeRequests, employee: employeeName } : { kind: 'activity' })
  const approvalsButton = useRef<HTMLButtonElement>(null)
  const pendingApprovals = approvalKinds.reduce((sum, item) => sum + openCount(approvals.scoped, item.key), 0)
  const closeApprovals = () => {
    setApprovalsOpen(false)
    // The schedule is inert while Approvals is open: wait for it to come back before focusing
    requestAnimationFrame(() => approvalsButton.current?.focus())
  }

  const rangeDef = workforceRanges.find((item) => item.key === range)!
  const placeholder = !!rangeDef.placeholder
  const days = useMemo(() => (placeholder ? [] : rangeDays(range, anchor)), [placeholder, range, anchor])
  const stepperDays = useMemo(() => rangeDays(range, anchor), [range, anchor])

  const model = useMemo(
    () => buildGridModel({ watches: edited, days, collapsed, staffingCollapsed, sort, direction, filter: 'all', openEdits: schedule.edits.open }),
    [edited, days, collapsed, staffingCollapsed, sort, direction, schedule.edits.open],
  )

  // Employees: the same model, built for one person over the loaded months (their lines, warnings and the panel's items)
  const employeeWatch = edited.find((item) => item.members.some((member) => member.id === employee))!
  const employeeMember = employeeWatch.members.find((member) => member.id === employee)!
  const employeeModel = useMemo(
    () => buildGridModel({
      watches: [{ ...employeeWatch, members: [employeeMember] }], days: months.days, collapsed: new Set(), staffingCollapsed: ALL_WATCHES,
      sort: 'watch', direction: 'asc', filter: 'all', openEdits: schedule.edits.open,
    }),
    [employeeWatch, employeeMember, months.days, schedule.edits.open],
  )
  /** The calendar's slots in date order: each day's blocks, or its empty space */
  const employeeSlots = useMemo(() => {
    const lines = employeeModel.rows.flatMap((row) => (row.kind === 'member' ? [row] : []))
    return employeeModel.days.flatMap((day, index) => lines.filter((row) => row.line === 0 || row.cells[index] !== null).map((row) => ({ row: row.key, day })))
  }, [employeeModel])
  const activeModel = onEmployees ? employeeModel : model

  /** Copy mode (the panel's Copy to other cells): give every clicked person-day a copy of the source. One save, so one Undo reverts a whole drag. */
  const assignCells = (source: AssignSource, cells: CellRef[]) => {
    const byDay = new Map<string, { member: WorkforceMember; day: number; lines: number[] }>()
    for (const cell of cells) {
      const row = activeModel.byKey.get(cell.row)
      if (row?.kind !== 'member') continue
      const key = dayKey(row.member.id, cell.day)
      const entry = byDay.get(key) ?? { member: row.member, day: cell.day, lines: [] }
      entry.lines.push(blockAt(row, activeModel.days.indexOf(cell.day)) ?? row.line)
      byDay.set(key, entry)
    }
    if (!byDay.size) return

    const shift = source.openShift ? openShifts(source.openShift.day, schedule.edits.open).find((item) => item.id === source.openShift!.id) : undefined
    let places = shift ? stillNeeded(shift) : Infinity
    const saved: [string, Chip[]][] = []
    const names: string[] = []
    const skipped: string[] = []
    for (const [key, { member, day, lines }] of byDay) {
      const who = `${shortName(member)}, ${formatHeader(day)}`
      if (shift && day !== shift.day) { skipped.push(`${who} (the shift is on ${formatHeader(shift.day)})`); continue }
      if (places <= 0) { skipped.push(`${who} (nobody else is needed)`); continue }
      const result = assignDay(member.chips(day), lines, source.chip)
      if (result.error) { skipped.push(`${who} (${result.error})`); continue }
      if (!result.changed) continue
      saved.push([key, result.chips])
      names.push(who)
      places -= 1
    }

    const what = `${[...new Set(source.chip.segments.map((segment) => segment.code))].join(' + ')} ${chipSpanLabel(source.chip)}`
    const parts: string[] = []
    if (saved.length) {
      parts.push(`Assigned ${what} to ${names.length <= 3 ? names.join("; ") : `${names.length} cells`}. Undo reverts it.`)
      schedule.commit({ days: saved, open: shift ? [[shift.id, { filled: (shift.filled ?? 0) + saved.length }]] : undefined })
    }
    if (skipped.length) parts.push(`Skipped ${skipped.join('; ')}.`)
    if (shift && places <= 0 && saved.length) {
      parts.push('The open shift is filled, so copying stopped.')
      setAssign(null)
    }
    if (parts.length) setHint(parts.join(' '))
  }

  const onActivate = (via: 'pointer' | 'keyboard', target: GridActivation) => {
    if (assign && target.kind === 'cells') assignCells(assign, target.cells)
    setPanelOpen(true)
    if (via === 'keyboard') setFocusTick((tick) => tick + 1)
  }

  const startAssign = (source: AssignSource | null) => {
    setAssign(source)
    setHint(null)
  }

  // Escape ends copy mode wherever focus is, before the grid or panel use it, unless it is closing a field, dropdown, menu or dialog
  const assigning = !!assign
  useEffect(() => {
    if (!assigning) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const target = event.target as HTMLElement
      if (target.closest?.('input, textarea, [aria-expanded="true"], [role="menu"], [role="dialog"], [role="listbox"]')) return
      event.preventDefault()
      event.stopPropagation()
      setAssign(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [assigning])

  const closeOnEscape = () => {
    if (!panelOpen) return false
    setPanelOpen(false)
    setFocusTick(0)
    return true
  }
  const selection = useGridSelection({
    rows: model.navRows,
    headerRow: HEADER_ROW,
    rowGroup: model.rowGroup,
    fallbackRow: model.fallbackRow,
    days: model.days,
    isSelectable: model.isSelectable,
    preferredDay: MOCK_TODAY,
    onActivate,
    onContextMenu: setMenuTarget,
    escapeHandled: panelOpen || !!assign,
    onEscape: closeOnEscape,
  })
  const calendarSelection = useCalendarSelection({
    slots: employeeSlots,
    preferredDay: MOCK_TODAY,
    fallbackRow: employeeModel.fallbackRow,
    onActivate,
    onContextMenu: setMenuTarget,
    escapeHandled: panelOpen || !!assign,
    onEscape: closeOnEscape,
  })
  /** The view's selection: what the panel, the context menu, copy and paste work on */
  const active = onEmployees ? calendarSelection : selection

  const content = useMemo(() => panelContent(activeModel, active.ordered), [activeModel, active.ordered])

  // The context menu's title: what it acts on, from the selection as it is now
  const menuTitle = (() => {
    if (menuTarget?.kind === 'columns') {
      const count = model.days.filter(selection.isColumnSelected).length
      return count > 1 ? `${count} days` : formatHeader(menuTarget.day)
    }
    if (menuTarget?.kind === 'rows') {
      const heads = model.rows.filter((row) => (row.kind === 'member' || row.kind === 'open') && row.line === 0 && selection.isRowSelected(row.key))
      if (heads.length > 1) return `${heads.length} rows`
      const row = model.byKey.get(menuTarget.row)
      return row?.kind === 'member' ? shortName(row.member) : 'Open shifts'
    }
    const count = active.selected.size
    return `${count} ${count === 1 ? 'cell' : 'cells'}`
  })()

  const closePanel = () => {
    setPanelOpen(false)
    setFocusTick(0)
    active.focusActive()
  }
  // Find in schedule: open the person's watch if it's collapsed, then scroll to their row and flash it
  useEffect(() => {
    if (!found) return
    const timer = window.setTimeout(() => setFound(null), FOUND_MS)
    return () => window.clearTimeout(timer)
  }, [found])
  /** Opens the person's watch if it's collapsed, then scrolls to their row and flashes it */
  const flashRow = (id: string) => {
    const member = members.get(id)
    if (!member) return
    if (collapsed.has(member.watch)) setCollapsed((set) => toggle(set, member.watch))
    setFound(null)
    // Next frame, so a second Find on the same person flashes the row again
    requestAnimationFrame(() => setFound(id))
  }

  /**
   * Select a cell that an edit just made: the grid shows the day and flashes the person's row; Employee View opens
   * their calendar on that week. The check below selects it once it's there.
   */
  const revealCell = (target: Reveal) => {
    if (onEmployees) {
      setEmployee(target.member)
      months.showDay(target.day)
    } else {
      if (!days.includes(target.day)) setAnchor(target.day)
      flashRow(target.member)
    }
    setReveal(target)
  }

  // Once the grid has the change (this render), select the revealed cell (the line that holds it) and move focus to the panel
  if (reveal && activeModel.days.includes(reveal.day)) {
    const index = activeModel.days.indexOf(reveal.day)
    const lines = activeModel.rows.filter((row) => row.kind === 'member' && !row.guest && row.member.id === reveal.member)
    const row = (reveal.line !== undefined ? lines.find((line) => line.kind === 'member' && line.line === reveal.line && (line.line === 0 || !!line.cells[index])) : undefined)
      ?? lines.find((line) => line.kind === 'member' && !!line.cells[index] && !!reveal.match?.(line.cells[index]!))
      ?? lines[0]
    setReveal(null)
    if (row) {
      active.select({ row: row.key, day: reveal.day })
      setPanelOpen(true)
      setFocusTick((tick) => tick + 1)
    }
  }

  /** Gives the open shift to these people. Once it's filled, the panel follows the first of them. */
  const fill = (shift: OpenShift, ids: string[]) => {
    const result = fillOpenShift(shift, ids.flatMap((id) => members.get(id) ?? []))
    const parts: string[] = []
    if (result.filled.length) {
      schedule.commit({ days: result.days, open: [[shift.id, { filled: result.filledCount }]] })
      parts.push(`Gave ${describeShift(shift)} to ${result.filled.map(shortName).join(', ')}. ${result.left ? `${result.left} more still needed.` : 'The shift is filled.'} Undo reverts it.`)
      if (!result.left) {
        revealCell({
          member: result.filled[0].id,
          day: shift.day,
          match: (chip) => chip.segments.some((segment) => segment.code === shift.code && segmentHours(segment).start === shift.start),
        })
      }
    }
    if (result.skipped.length) parts.push(`Skipped ${result.skipped.join('; ')}.`)
    setHint(parts.join(' '))
    setFillTarget(null)
  }
  const fillShift = fillTarget ? openShifts(fillTarget.day, schedule.edits.open).find((shift) => shift.id === fillTarget.id) ?? null : null

  const people: PanelPeople = {
    member: (id) => members.get(id),
    onFind: (id) => {
      const member = members.get(id)
      if (!member) return
      if (onEmployees) {
        setHint(`Find in schedule opens Work Scheduling on this day, with ${shortName(member)}’s row highlighted. The grid is on the Work Scheduling page.`)
        return
      }
      flashRow(id)
      setHint(`${shortName(member)} is in the ${findWatch(member.watch).title} watch. Their row is highlighted.`)
    },
    onViewSchedule: (id) => {
      const member = members.get(id)
      if (!member) return
      if (!onEmployees) {
        setHint(`View schedule opens ${shortName(member)} in Employee View, a week per row. That view has its own page under Work in Progress.`)
        return
      }
      const day = content.mode === 'single' && content.kind === 'day' && content.member.id === id ? content : null
      revealCell({ member: id, day: day?.day ?? MOCK_TODAY, line: day?.line ?? 0 })
      setHint(`${shortName(member)}’s schedule, a week per row.`)
    },
    onFill: fill,
    onFindFill: (shift) => setFillTarget({ id: shift.id, day: shift.day }),
    onMoved: (to, status) => {
      setHint(status)
      revealCell({ member: to.member, day: to.day, match: (chip) => chip.segments.some((segment: WorkforceSegment) => segment.id === to.segment) })
    },
    onSelectLine: (member, day, line) => active.select({ row: memberRowKey(member, line), day }),
  }

  /* Copy and paste (the context menu, Ctrl/⌘ C and V in the grid, and the bulk panel's Paste) */
  const copy = () => {
    const result = copyCells(activeModel, active.ordered)
    if (result.clipboard) setClipboard(result.clipboard)
    setHint(result.status)
  }
  const paste = clipboard ? () => {
    const result = pasteCells(activeModel, active.ordered, clipboard)
    if (result.days.length) schedule.commit({ days: result.days })
    setHint(result.status)
  } : undefined
  /** The first selected open shift: what Fill works on */
  const selectedOpenShift = (() => {
    for (const cell of active.ordered) {
      const row = activeModel.byKey.get(cell.row)
      const shift = row?.kind === 'open' ? row.cells[activeModel.days.indexOf(cell.day)] : null
      if (shift) return shift
    }
    return null
  })()

  const preview = (action: string) => setHint(`Preview only: “${action}” isn’t built in this demo yet.`)
  const toggle = (set: ReadonlySet<WatchId>, id: WatchId) => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const allCollapsed = collapsed.size === ALL_WATCHES.size
  const collapseAll = (collapse: boolean) => {
    setCollapsed(collapse ? ALL_WATCHES : new Set())
    setStaffingCollapsed(collapse ? ALL_WATCHES : new Set())
  }

  const reset = () => {
    setRange('week'); setAnchor(MOCK_TODAY); setView(DEFAULT_VIEW_DENSITY); setSort('watch'); setDirection('asc')
    setSortOpen(false); setCollapsed(new Set()); setStaffingCollapsed(DEFAULT_STAFFING); setPanelOpen(false); setPanelWidth(PANEL_WIDTH); setFocusTick(0); setHint(null)
    setCoverage(null); setMenuTarget(null); setAssign(null); setOvernight(true); setHeader(DEFAULT_HEADER_LAYOUT); setFound(null); selection.reset(); setApprovalsOpen(false); approvals.reset(); schedule.reset()
    setClipboard(null); setFillTarget(null); setReveal(null)
    setEmployee(DEFAULT_EMPLOYEE); months.reset(); calendarSelection.reset()
  }

  return (
    <DesktopDemoFrame
      title={onEmployees ? 'Employee View' : 'Work Scheduling'}
      status={approvalsOpen ? approvals.hint ?? APPROVALS_STATUS : hint ?? (onEmployees ? EMPLOYEES_STATUS : DEFAULT_STATUS)}
      onReset={reset}
      targetWidth={TARGET_WIDTH}
      controls={(
        <>
          {!onEmployees && (
            <div className={classes.proposal} data-plain>
              <Text size="xs" id="header-layout-label">Header</Text>
              <SegmentedControl
                size="xs"
                aria-labelledby="header-layout-label"
                value={header}
                onChange={(value) => {
                  const layout = value as HeaderLayout
                  setHeader(layout)
                  setHint(headerLayouts.find((item) => item.key === layout)!.description)
                }}
                data={headerLayouts.map(({ key, label }) => ({ value: key, label }))}
              />
            </div>
          )}
          {SHOW_OVERNIGHT_SWITCH && (
            <Tooltip label="Proposal: a shift that ends after midnight stays on its start day and points into the next day" multiline w={260}>
              <div className={classes.proposal}>
                <Badge size="xs" variant="filled" color="intime">Proposal</Badge>
                <Switch
                  size="xs"
                  label="Overnight overlap"
                  checked={overnight}
                  onChange={(event) => {
                    const on = event.currentTarget.checked
                    setOvernight(on)
                    setHint(on ? OVERNIGHT_ON : OVERNIGHT_OFF)
                  }}
                />
              </div>
            </Tooltip>
          )}
        </>
      )}
      overlayOpen={approvalsOpen}
      overlay={(
        <FramePage
          title={onEmployees ? `Approvals · ${employeeName}` : 'Approvals'}
          back={{ label: onEmployees ? 'Back to Employee View' : 'Back to Scheduling', onClick: closeApprovals, autoFocus: true }}
          tabs={<ApprovalTabs kind={approvals.kind} requests={approvals.scoped} onChange={approvals.setKind} />}
          toolbar={<ApprovalFilters state={approvals} />}
        >
          <ApprovalsWorkspace state={approvals} />
        </FramePage>
      )}
      actions={onEmployees ? (
        <WorkforceViewActions
          panelOpen={panelOpen}
          onTogglePanel={() => (panelOpen ? closePanel() : setPanelOpen(true))}
          onUndo={schedule.canUndo ? schedule.undo : undefined}
        />
      ) : (
        <WorkforceViewActions
          density={view}
          onDensity={setView}
          panelOpen={panelOpen}
          onTogglePanel={() => (panelOpen ? closePanel() : setPanelOpen(true))}
          onSort={() => setSortOpen(true)}
          allCollapsed={allCollapsed}
          onCollapseAll={collapseAll}
          onUndo={schedule.canUndo ? schedule.undo : undefined}
          layout={header}
        />
      )}
      toolbar={onEmployees ? (
        <EmployeeToolbar
          window={months}
          watches={edited}
          employee={employee}
          onEmployee={(id) => { setEmployee(id); calendarSelection.reset(); setHint(null) }}
          approvals={pendingApprovals}
          approvalsTooltip={`${pendingApprovals || 'No'} ${pendingApprovals === 1 ? 'request' : 'requests'} from ${employeeName} waiting for a decision`}
          onApprovals={() => { setApprovalsOpen(true); setHint(null) }}
          approvalsRef={approvalsButton}
          onPreview={preview}
        />
      ) : (
        <WorkforceToolbar
          range={range}
          onRange={setRange}
          days={stepperDays}
          anchor={anchor}
          onAnchorChange={setAnchor}
          team="patrol"
          onTeam={(key) => key !== 'patrol' && setHint(`Preview only: the demo has data for Patrol only, not ${findUnit(key)?.label}.`)}
          underAlerts={placeholder ? [] : model.underAlerts}
          approvals={pendingApprovals}
          onApprovals={() => { setApprovalsOpen(true); setHint(null) }}
          approvalsRef={approvalsButton}
          onPreview={preview}
          layout={header}
        />
      )}
    >
      <div
        className={classes.workspace}
        onKeyDown={(event) => {
          const key = event.key.toLowerCase()
          if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return
          const target = event.target as HTMLElement
          // Ctrl/⌘ C and V copy and paste cells while focus is in the grid
          if ((key === 'c' || key === 'v') && active.gridProps.ref.current?.contains(target) && !target.closest('input, textarea')) {
            event.preventDefault()
            if (key === 'c') copy()
            else if (paste) paste()
            else setHint('Nothing copied yet. Select cells and press Ctrl/⌘ C first.')
            return
          }
          // Ctrl/⌘+Z undoes the last saved change, except while typing, where it undoes the typing
          if (key !== 'z' || target.closest('input, textarea, [contenteditable="true"]') || !schedule.canUndo) return
          event.preventDefault()
          schedule.undo()
        }}
      >
        <Splitter
          ref={splitterRoot}
          className={classes.splitter}
          classNames={{ handle: classes.handle }}
          mod={{ panel: panelShown }}
          sizes={[1, `${panelShown ? panelWidth : 0}px`]}
          // Mantine keeps the drag handler from the first render, so this reads no state
          onSizeChange={(sizes) => {
            const width = parseFloat(String(sizes[1]))
            if (width > 0) setPanelWidth(width)
          }}
          // Double-clicking the edge restores the default width (Mantine's reset would split by ratio)
          resetOnDoubleClick={false}
          onDoubleClick={(event) => {
            if ((event.target as HTMLElement).closest('[role="separator"]')?.parentElement === splitterRoot.current) setPanelWidth(PANEL_WIDTH)
          }}
          withHandle={false}
          lineSize={0}
        >
          <Splitter.Pane defaultSize={1} className={classes.gridPane}>
            <div className={classes.gridArea}>
              {onEmployees ? (
                <EmployeeCalendar
                  window={months}
                  member={employeeMember}
                  model={employeeModel}
                  selection={calendarSelection}
                  today={MOCK_TODAY}
                  contextMenu={{ title: menuTitle, onPreview: preview, onCopy: copy, onPaste: paste }}
                  assigning={!!assign}
                />
              ) : placeholder ? (
                <div className={classes.placeholder}>
                  <CalendarClock size={32} strokeWidth={1.5} aria-hidden="true" />
                  <Text fw={600} c="var(--text-default)">Day view is coming</Text>
                  <Text size="sm" maw={420}>It will show each person’s shifts on an hour-by-hour timeline. Pick another range to keep scheduling.</Text>
                  <Button variant="default" size="sm" mt="xs" onClick={() => setRange('week')}>Show one week</Button>
                </div>
              ) : (
                <WorkforceGrid
                  model={model}
                  selection={selection}
                  view={view}
                  today={MOCK_TODAY}
                  onToggleGroup={(id) => setCollapsed((set) => toggle(set, id))}
                  onToggleStaffing={(id) => setStaffingCollapsed((set) => toggle(set, id))}
                  onCoverageClick={(watch: Watch, day: number) => setCoverage({ title: `${watch.title} watch`, day, coverage: watch.coverage(day) })}
                  contextMenu={{
                    title: menuTitle,
                    onPreview: preview,
                    onCopy: copy,
                    onPaste: paste,
                    onFill: selectedOpenShift ? () => setFillTarget({ id: selectedOpenShift.id, day: selectedOpenShift.day }) : undefined,
                  }}
                  assigning={!!assign}
                  overnight={overnight}
                  found={found}
                />
              )}
              {assign && (onEmployees || !placeholder) && <AssignBar source={assign} onDone={() => startAssign(null)} />}
            </div>
          </Splitter.Pane>
          <Splitter.Pane defaultSize={`${PANEL_WIDTH}px`} min={`${PANEL_MIN_WIDTH}px`} max={`${PANEL_MAX_WIDTH}px`} className={classes.panelPane}>
            <Transition mounted={panelOpen} transition={panelSlide} onExited={() => setPanelShown(false)} duration={reduceMotion ? 0 : 220} timingFunction="cubic-bezier(0.2, 0, 0, 1)">
              {(style) => (
                <WorkforcePanel
                  style={style}
                  content={content}
                  onEdit={schedule.commit}
                  onUndo={schedule.undo}
                  onStatus={setHint}
                  saves={schedule.saves}
                  copying={!!assign}
                  onCopy={startAssign}
                  onPaste={paste}
                  onClose={closePanel}
                  onPreview={preview}
                  people={people}
                  focusTick={focusTick}
                />
              )}
            </Transition>
          </Splitter.Pane>
        </Splitter>
        <CoverageDrawer selection={coverage} onClose={() => setCoverage(null)} contained />
        <FillModal shift={fillShift} people={editedMembers} onFill={fill} onClose={() => setFillTarget(null)} contained />
        <SortModal
          opened={sortOpen}
          value={{ field: sort, direction }}
          fields={sortFields}
          onClose={() => setSortOpen(false)}
          onApply={(value) => { setSort(value.field); setDirection(value.direction) }}
          contained
        />
      </div>
    </DesktopDemoFrame>
  )
}
