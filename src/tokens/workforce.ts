import type { TokenStatus } from './types'
import type { ScheduleRange } from './schedule'

/* ------------------------------------------------------------------ */
/* Views: five date ranges, each with three densities (later)          */
/* ------------------------------------------------------------------ */

export type WorkforceRange = ScheduleRange | 'day'

export interface WorkforceRangeDef {
  key: WorkforceRange
  label: string
  /** Not built yet: the grid shows an empty state */
  placeholder?: boolean
  status: TokenStatus
}

/** Every range fits the width: day columns share the space, and the cell layout follows the column width (see `cellLayouts`). One day is at most `--workforce-day-max-width` wide, centered. */
export const workforceRanges: WorkforceRangeDef[] = [
  { key: 'day', label: '1 Day', status: 'draft' },
  { key: 'week', label: '1 Week', status: 'confirmed' },
  { key: '2weeks', label: '2 Weeks', status: 'confirmed' },
  { key: '3weeks', label: '3 Weeks', status: 'confirmed' },
  { key: 'month', label: '1 Month', status: 'confirmed' },
]

/* ------------------------------------------------------------------ */
/* Cell layouts: picked from the measured day column width              */
/* ------------------------------------------------------------------ */

export type CellLayout = 'comfortable' | 'compact' | 'mini'

/** OT and OU tags show their text ("OT", "OU") next to the icon. Off for now (user, 2026-11-27): icons only. */
export const SHOW_TAG_LABELS = false

/** The panel's Branch field on cells that hold an assignment (one cell or several). Off for now (user, 2026-12-01): only blank cells and open shifts show it. */
export const SHOW_ASSIGNMENT_BRANCH = false

/** The demo bar's Overnight overlap switch. Hidden for now; overnight overlap stays on. */
export const SHOW_OVERNIGHT_SWITCH = false

export const cellLayouts: { key: CellLayout; label: string; minWidth: number; shows: string; status: TokenStatus }[] = [
  { key: 'comfortable', label: 'Full', minWidth: 96, shows: 'Full codes, dividers between assignments, OT (clock) and OU (arrow) icons. Usually one week.', status: 'confirmed' },
  { key: 'compact', label: 'Compact', minWidth: 48, shows: 'Up to two codes stacked, OU as an icon. Usually two or three weeks.', status: 'confirmed' },
  { key: 'mini', label: 'Mini', minWidth: 0, shows: 'Shorter 32px cells with no codes: the fill, out-of-unit stripes and arrow, a clock for overtime (color alone isn’t enough) and a bar for cancelled. Codes are in the tooltip and the panel. Usually one month.', status: 'confirmed' },
]

/** Day column width in px below which the name column switches to `--workforce-label-width-narrow` */
export const NARROW_LABEL_BELOW = 48

export const cellLayoutFor = (columnWidth: number): CellLayout =>
  cellLayouts.find((layout) => columnWidth >= layout.minWidth)?.key ?? 'mini'

/* ------------------------------------------------------------------ */
/* Details panel placement                                              */
/* ------------------------------------------------------------------ */

export type PanelPlacement = 'docked' | 'drawer'

export const panelPlacements: { key: PanelPlacement; label: string; description: string; status: TokenStatus }[] = [
  { key: 'docked', label: 'Docked', description: 'Beside the grid, which gets narrower. The default.', status: 'draft' },
  { key: 'drawer', label: 'Drawer', description: 'Over the right edge of the grid, which keeps its full width.', status: 'draft' },
]

/** How much each cell shows. Detailed only applies where its text fits (the Full cell layout); narrower days show Compact cells. Stacked fits any width. */
export type ViewDensity = 'detailed' | 'compact' | 'stacked'

/** Target screen width for the desktop design: a 14-inch MacBook Pro at its default 1512 × 982. The demo's Target resolution button opens at this width. */
export const TARGET_WIDTH = 1512

export const DEFAULT_VIEW_DENSITY: ViewDensity = 'compact'

export const viewDensities: { key: ViewDensity; label: string; description: string; available: boolean; status: TokenStatus }[] = [
  { key: 'detailed', label: 'Detailed', description: 'Activity names and times, with overtime split out. Needs wide days, usually one week.', available: true, status: 'confirmed' },
  { key: 'compact', label: 'Compact', description: 'Shift codes only, so any range reads at a glance. The default.', available: true, status: 'confirmed' },
  { key: 'stacked', label: 'Stacked', description: 'Colored bars without text, one per assignment, with overtime split out. Fits the most people on screen, at any range.', available: true, status: 'confirmed' },
]

/** How the header arranges its buttons, switched in the demo bar to compare with the header before the View menu. */
export type HeaderLayout = 'current' | 'old'

export const DEFAULT_HEADER_LAYOUT: HeaderLayout = 'current'

export const headerLayouts: { key: HeaderLayout; label: string; description: string; status: TokenStatus }[] = [
  { key: 'current', label: 'Current', description: 'Current header: Sort, Collapse all, Density and Legend are in the View menu. Approvals and Posts show only their icon and count.', status: 'confirmed' },
  { key: 'old', label: 'Old', description: 'Old header: ten buttons, with the view settings as icons in the title row and labels on every status button.', status: 'review' },
]

/* ------------------------------------------------------------------ */
/* Legend: what each kind of cell means (the title row's Legend button) */
/* ------------------------------------------------------------------ */

export type LegendKey = 'scheduled' | 'several' | 'overtime' | 'partialOvertime' | 'leave' | 'partialLeave' | 'outOfUnit' | 'outOfBranch' | 'locked' | 'warning' | 'attachments' | 'dayNote' | 'open' | 'live'

/** Only cells the grid shows today. The legend draws each with the real cell for the current view density. */
export const legendItems: { key: LegendKey; label: string; meaning: string; status: TokenStatus }[] = [
  { key: 'scheduled', label: 'Scheduled shift', meaning: 'Colored by kind. Shows the shift code, or the activity and times in Detailed.', status: 'draft' },
  { key: 'several', label: 'Two or more assignments', meaning: 'Share one cell. A separate assignment on the same day goes on an extra line.', status: 'draft' },
  { key: 'overtime', label: 'Overtime', meaning: 'Red, with a clock where there is room.', status: 'draft' },
  { key: 'partialOvertime', label: 'Runs into overtime', meaning: 'A regular segment and a touching overtime one. Split diagonally in Compact; Detailed and Stacked show the overtime part on its own. A cell that is all overtime is solid red.', status: 'draft' },
  { key: 'leave', label: 'Leave', meaning: 'Sick, PTO or vacation.', status: 'draft' },
  { key: 'partialLeave', label: 'Partial leave', meaning: 'Leave for part of a shift, in the same cell. Split diagonally in Compact.', status: 'draft' },
  { key: 'outOfUnit', label: 'Out of unit', meaning: 'Working for another unit in this precinct: striped, with an arrow where there is room. You can still change it. When that unit is a watch here, the person also has a row in it, with a striped name.', status: 'draft' },
  { key: 'outOfBranch', label: 'Out of branch', meaning: 'Working at another precinct: muted, with an arrow. You can still change it, but it doesn’t count towards staffing.', status: 'draft' },
  { key: 'locked', label: 'Locked', meaning: 'Set outside scheduling, such as a court date: muted, with a lock. You can’t change it here.', status: 'draft' },
  { key: 'warning', label: 'Warning', meaning: 'Over the weekly hours cap, too little rest, not certified, or double booked. Select the cell to see it in the panel. It never blocks a change.', status: 'draft' },
  { key: 'attachments', label: 'Attachments', meaning: 'A folded corner, bottom right: the assignment has tags, assets, tasks or a note. Select the cell to see them in the panel’s Attachments tab.', status: 'draft' },
  { key: 'dayNote', label: 'Task or note, no assignment', meaning: 'A day without an assignment that holds a task or a note: muted, with the first task or the note instead of a code. It doesn’t count towards staffing.', status: 'draft' },
  { key: 'open', label: 'Open shift', meaning: 'Nobody holds it yet: dashed outline, no fill.', status: 'draft' },
  { key: 'live', label: 'Live shift', meaning: 'Posted to employees, who can sign up.', status: 'draft' },
]

/** Legend rows Activity View leaves out: it has no days without an assignment, no open or live shifts and no locked assignments. */
export const ACTIVITY_LEGEND_OMIT: LegendKey[] = ['locked', 'dayNote', 'open', 'live']

/** Legend rows Employee View leaves out: it shows one person, so no open or live shifts. */
export const EMPLOYEE_LEGEND_OMIT: LegendKey[] = ['open', 'live']

/** What the grid's member and open-shift cells show: codes (Team View's cells), names and times, or bars. */
export type CellView = 'codes' | 'detailed' | 'stacked'

/** Detailed only when the days are wide enough (Full layout); Stacked at any width; Compact always shows codes. */
export const cellViewFor = (view: ViewDensity, layout: CellLayout): CellView =>
  view === 'stacked' ? 'stacked' : view === 'detailed' && layout === 'comfortable' ? 'detailed' : 'codes'

/* ------------------------------------------------------------------ */
/* CSS variables                                                       */
/* ------------------------------------------------------------------ */

export interface WorkforceToken {
  name: `--workforce-${string}`
  value: string
  kind: 'size' | 'color'
  usage: string
  status: TokenStatus
}

const t = (name: WorkforceToken['name'], value: string, kind: WorkforceToken['kind'], usage: string): WorkforceToken =>
  ({ name, value, kind, usage, status: 'confirmed' })

/** Workforce Scheduling grid and panel. All aliases of theme tokens, so they follow the dark and light schemes. */
export const workforceTokens: WorkforceToken[] = [
  t('--workforce-label-width', '232px', 'size', 'Width of the pinned name column.'),
  t('--workforce-label-width-narrow', '168px', 'size', 'Name column when day columns would be narrower than 48px, e.g. a month. Rank badges and supervisor icons hide if they don’t fit.'),
  t('--workforce-mini-chip-height', '32px', 'size', 'Shift cell height in the Mini layout (very narrow days, e.g. a month), so more people fit.'),
  t('--workforce-mini-row-height', '44px', 'size', 'Row height in the Mini layout: the cell plus 6px above and below.'),
  t('--workforce-detailed-chip-height', '44px', 'size', 'Shift cell height in the Detailed view: a name over its times, or two one-line assignments.'),
  t('--workforce-detailed-row-height', '56px', 'size', 'Row height in the Detailed view: the cell plus 6px above and below.'),
  t('--workforce-stacked-chip-height', '16px', 'size', 'Height of each assignment bar in the Stacked view. More assignments make the row taller.'),
  t('--workforce-stacked-row-height', '28px', 'size', 'Row height in the Stacked view with one assignment: the bar plus 6px above and below.'),
  t('--workforce-day-max-width', '800px', 'size', 'Widest the grid gets for one day, names included. It is centered, as in the calendar’s day view.'),
  t('--workforce-header-height', '56px', 'size', 'Height of the date row, which stays pinned while the grid scrolls.'),
  t('--workforce-panel-width', '380px', 'size', 'Default width of the details panel on the right. Drag its left edge to resize it; double-click the edge to reset.'),
  t('--workforce-panel-min-width', '380px', 'size', 'Narrowest the details panel can be dragged: its default width, since the times row doesn’t fit in less.'),
  t('--workforce-panel-max-width', '720px', 'size', 'Widest the details panel can be dragged.'),
  t('--workforce-selected-bg', 'var(--background-primary-light)', 'color', 'Background of a selected cell, around its shift.'),
  t('--workforce-selected-border', 'var(--text-primary-default)', 'color', 'Thick outline around a selected range of cells.'),
  t('--workforce-active-outline', 'var(--background-primary-filled)', 'color', 'Inner outline of the active cell within a larger range, the one the panel and the keyboard work on.'),
  t('--workforce-header-active-bg', 'var(--background-primary-light)', 'color', 'Name and date headers of the active cell.'),
  t('--workforce-header-active-text', 'var(--text-primary-default)', 'color', 'Text and underline of the active cell’s headers.'),
  t('--workforce-add-icon', 'var(--text-dimmed)', 'color', 'Plus shown on an empty cell on hover.'),
  t('--workforce-attachment-size', '10px', 'size', 'Folded corner that marks a cell with attachments (tags, assets, tasks or a note).'),
  t('--workforce-attachment-size-mini', '9px', 'size', 'The attachments corner in the Mini layout (e.g. a month).'),
  t('--workforce-attachment-color', 'var(--text-default)', 'color', 'The attachments corner. High contrast on every shift color, and unlike the warning’s amber.'),
  t('--workforce-open-border', 'var(--border-default)', 'color', 'Dashed outline of an open or live shift, and of an empty place an activity needs filled (Activity View).'),
  t('--workforce-activity-width', '136px', 'size', 'Activity View: width of the Activity column.'),
  t('--workforce-location-width', '196px', 'size', 'Activity View: width of the Location column.'),
  t('--workforce-same-person-border', 'var(--text-primary-default)', 'color', 'Activity View: dashed outline around the selected person’s other assignments in the range.'),
]

export const workforceCssVariables: Record<string, string> = Object.fromEntries(workforceTokens.map((token) => [token.name, token.value]))

/* ------------------------------------------------------------------ */
/* Fitting the days to the width                                        */
/* ------------------------------------------------------------------ */

const tokenPx = (name: string) => parseFloat(workforceTokens.find((token) => token.name === name)!.value)
export const LABEL_WIDTH = tokenPx('--workforce-label-width')
export const LABEL_WIDTH_NARROW = tokenPx('--workforce-label-width-narrow')
export const PANEL_WIDTH = tokenPx('--workforce-panel-width')
export const PANEL_MIN_WIDTH = tokenPx('--workforce-panel-min-width')
export const PANEL_MAX_WIDTH = tokenPx('--workforce-panel-max-width')
export const DAY_MAX_WIDTH = tokenPx('--workforce-day-max-width')
/** Activity View's two label columns (Activity and Location) together */
export const ACTIVITY_LABELS_WIDTH = tokenPx('--workforce-activity-width') + tokenPx('--workforce-location-width')

/**
 * Days always share the full width. From the grid's measured width (the scroll area, without a vertical scrollbar):
 * day columns with the wide name column; if they'd be narrower than NARROW_LABEL_BELOW, the narrow name column instead;
 * then the cell layout from the resulting column width. Deterministic, so it can't flip back and forth.
 */
export function fitColumns(width: number, dayCount: number, labels = { wide: LABEL_WIDTH, narrow: LABEL_WIDTH_NARROW }) {
  const days = Math.max(1, dayCount)
  const wide = (width - labels.wide) / days
  const narrowLabel = width > 0 && wide < NARROW_LABEL_BELOW
  const column = narrowLabel ? (width - labels.narrow) / days : wide
  return { narrowLabel, column, layout: width > 0 ? cellLayoutFor(column) : 'comfortable' as CellLayout }
}
