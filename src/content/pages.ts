import { lazy } from 'react'
import {
  Accessibility, BookOpen, Box, CalendarCheck, CalendarClock, CalendarDays, CalendarRange, Clock, Code, Download, Eye, FileClock, FileText, FormInput, Keyboard, Layers,
  LayoutGrid, ListCheck, MessageSquareWarning, MousePointerClick, Palette, PanelLeft, Shapes, Sparkles, Table, Tag, TreePalm, Type, Users, MapPin, Grid3x3, UserRound, Activity, ScanEye,
} from 'lucide-react'
import type { PageDef, PageGroup } from './types'
import { PREVIEW_GROUPS, SITE, isHiddenSection } from './flags'

export const pageGroups: PageGroup[] = ['Getting started', 'Foundations', 'Components', 'MVP', 'Q2', 'Resources']

/** Sections in page order. A third item `'group'` marks a group heading; the sections after it belong to it. */
const s = (...items: ([string, string] | [string, string, 'group'])[]) =>
  items.filter(([id]) => !isHiddenSection(id)).map(([id, title, group]) => (group ? { id, title, group: true } : { id, title }))

/** Single registry that drives the sidebar, search, TOC, overview cards and prev/next links. */
export const pages: PageDef[] = [
  {
    path: '/', title: 'Overview', group: 'Getting started', icon: BookOpen, status: 'confirmed', updated: '2026-12-03',
    description: 'What this guide is and what changed recently.',
    keywords: ['home', 'intro', 'start'],
    sections: s(['purpose', 'Purpose'], ['recent-changes', 'Recent changes']),
    component: lazy(() => import('../pages/Overview')),
  },
  {
    path: '/brief', title: 'The Brief', group: 'Getting started', icon: FileText, status: 'draft', updated: '2026-12-03',
    description: 'What InTime’s new web app is, who it’s for, what this guide covers and how it’s built. Start here if you’re new to the project.',
    keywords: ['brief', 'onboarding', 'new team member', 'newweb', 'new web app', 'project', 'introduction', 'roles', 'stack', 'getting started', 'where to start'],
    sections: s(['what-this-is', 'What this is'], ['who-its-for', 'Who the app is for'], ['what-it-covers', 'What the guide covers'], ['how-its-built', 'How it’s built'], ['design-and-code', 'How design and code stay in sync'], ['where-things-stand', 'Where things stand'], ['where-to-start', 'Where to start']),
    component: lazy(() => import('../pages/Brief')),
  },
  // Foundations
  {
    path: '/foundations/colors', title: 'Colors', group: 'Foundations', icon: Palette, status: 'confirmed', updated: '2026-11-24',
    description: 'Color helps to express hierarchy, establish brand identity, give meaning, and indicate element states.',
    keywords: ['palette', 'hex', 'shift cell', 'soft', 'base', 'deep', 'activity', 'overtime', 'pending', 'theme', 'dark', 'light', 'color-blind', 'surface', 'background', 'text', 'border', 'cta', 'success', 'warning', 'error', 'info', 'contrast'],
    sections: s(['themes', 'Themes'], ['main-ui', 'Main UI colors'], ['signalling', 'Signalling colors'], ['in-context', 'Signalling colors with example'], ['text', 'Text'], ['borders', 'Borders'], ['grays', 'Gray scale & neutrals'], ['primitives', 'Primitive palettes'], ['all-tokens', 'All color tokens'], ['cell-colors', 'Shift cell colors']),
    component: lazy(() => import('../pages/foundations/Colors')),
  },
  {
    path: '/foundations/typography', title: 'Typography', group: 'Foundations', icon: Type, status: 'confirmed', updated: '2026-11-12',
    description: 'Roboto and Cousine, the heading and body type scales, and rules for times and numbers.',
    keywords: ['font', 'roboto', 'cousine', 'mono', 'heading', 'body', 'text', 'type scale', 'numbers', 'time format'],
    sections: s(['families', 'Font families'], ['heading-scale', 'Heading type scale'], ['body-scale', 'Body type scale'], ['numerals', 'Numbers & time'], ['usage', 'Usage in code']),
    component: lazy(() => import('../pages/foundations/Typography')),
  },
  {
    path: '/foundations/icons', title: 'Icons', group: 'Foundations', icon: Shapes, status: 'confirmed', updated: '2026-11-12',
    description: 'Curated Lucide icon set, sizes, stroke and accessibility rules.',
    keywords: ['lucide', 'svg', 'glyph', 'symbol'],
    sections: s(['library', 'Icon library'], ['sizing', 'Size & stroke'], ['accessibility', 'Accessibility'], ['usage', 'Usage in code']),
    component: lazy(() => import('../pages/foundations/Icons')),
  },
  {
    path: '/foundations/spacing-layout', title: 'Spacing & Layout', group: 'Foundations', icon: LayoutGrid, status: 'confirmed', updated: '2026-11-12',
    description: 'Spacing scale, breakpoints, grid and app shell dimensions.',
    keywords: ['padding', 'margin', 'gap', 'grid', 'breakpoint', 'responsive', 'container'],
    sections: s(['spacing', 'Spacing scale'], ['breakpoints', 'Breakpoints'], ['layout', 'App shell dimensions'], ['grid', 'Grid & containers']),
    component: lazy(() => import('../pages/foundations/SpacingLayout')),
  },
  {
    path: '/foundations/radius-elevation', title: 'Radius & Elevation', group: 'Foundations', icon: Layers, status: 'confirmed', updated: '2026-11-12',
    description: 'Corner radii, shadows on dark surfaces and z-index layers.',
    keywords: ['border radius', 'shadow', 'depth', 'z-index', 'layer'],
    sections: s(['radius', 'Radius'], ['elevation', 'Elevation'], ['z-index', 'Z-index layers']),
    component: lazy(() => import('../pages/foundations/RadiusElevation')),
  },
  {
    path: '/foundations/motion', title: 'Motion', group: 'Foundations', icon: Sparkles, status: 'confirmed', updated: '2026-11-12',
    description: 'Durations, easing curves and reduced-motion behavior.',
    keywords: ['animation', 'transition', 'easing', 'duration', 'reduced motion'],
    sections: s(['durations', 'Durations'], ['easing', 'Easing'], ['reduced-motion', 'Reduced motion']),
    component: lazy(() => import('../pages/foundations/Motion')),
  },
  // Components
  {
    path: '/components/buttons', title: 'Buttons', group: 'Components', icon: MousePointerClick, status: 'confirmed', updated: '2026-11-26',
    description: 'Button variants, sizes, icon buttons and states.',
    keywords: ['cta', 'action', 'action icon', 'destructive', 'loading'],
    sections: s(['variants', 'Variants'], ['sizes', 'Sizes'], ['icon-buttons', 'Icon buttons'], ['states', 'States'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/Buttons')),
  },
  {
    path: '/components/forms', title: 'Forms', group: 'Components', icon: FormInput, status: 'confirmed', updated: '2026-11-12',
    description: 'Inputs, selection controls, date & time fields and validation.',
    keywords: ['input', 'select', 'checkbox', 'radio', 'switch', 'validation', 'date', 'time', 'field'],
    sections: s(['text-inputs', 'Text inputs'], ['selection', 'Selection controls'], ['date-time', 'Date & time'], ['validation', 'Validation'], ['layout', 'Form layout'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/Forms')),
  },
  {
    path: '/components/data-tables', title: 'Data Tables', group: 'Components', icon: Table, status: 'draft', updated: '2026-11-12', hidden: true,
    description: 'Roster tables, density, sorting and row states.',
    keywords: ['table', 'roster', 'grid', 'list', 'sort', 'personnel'],
    sections: s(['roster', 'Roster table'], ['density', 'Density'], ['row-states', 'Row states'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/DataTables')),
  },
  {
    path: '/components/shift-cells', title: 'Calendar & Shift Cells', group: 'Components', icon: CalendarRange, status: 'draft', updated: '2026-11-12', hidden: true,
    description: 'Shift blocks and calendar day cells used across schedule views.',
    keywords: ['calendar', 'shift', 'block', 'event', 'day cell', 'assignment'],
    sections: s(['shift-block', 'Shift block'], ['day-cell', 'Day cell'], ['variants', 'Variants'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/ShiftCells')),
  },
  {
    path: '/components/status-badges', title: 'Status Badges', group: 'Components', icon: Tag, status: 'confirmed', updated: '2026-11-18',
    description: 'Request and sign-up status badges and counters.',
    keywords: ['badge', 'tag', 'chip', 'pill', 'overtime', 'on duty', 'leave', 'sick', 'conflict', 'open shift'],
    sections: s(['shift-states', 'Status badges'], ['outline-dot', 'Outline & dot badges'], ['counts', 'Counts & indicators'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/StatusBadges')),
  },
  {
    path: '/components/feedback', title: 'Feedback', group: 'Components', icon: MessageSquareWarning, status: 'confirmed', updated: '2026-11-18',
    description: 'Alerts, notifications, confirmation modals and tooltips.',
    keywords: ['alert', 'toast', 'notification', 'modal', 'dialog', 'confirm', 'tooltip'],
    sections: s(['alerts', 'Alerts'], ['notifications', 'Notifications'], ['modals', 'Modals & confirmation'], ['tooltips', 'Tooltips'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/components/Feedback')),
  },
  // MVP
  {
    path: '/patterns/navigation', title: 'Navigation', group: 'MVP', icon: PanelLeft, status: 'confirmed', updated: '2026-11-13',
    description: 'The main navigation: four role-based variants, a collapsed rail, and pinned or overlay behavior.',
    keywords: ['sidebar', 'menu', 'nav', 'rail', 'collapse', 'pin', 'overlay', 'role', 'acting as', 'switcher', 'permissions', 'tooltip', 'badge'],
    sections: s(['variants', 'Variants'], ['switchers', 'Role and unit switchers'], ['collapsed', 'Collapsed rail'], ['pinning', 'Pinned and overlay'], ['component', 'Using the component'], ['tokens', 'CSS variables'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/Navigation')),
  },
  {
    path: '/patterns/team-view', title: 'Team View', group: 'MVP', icon: Users, status: 'confirmed', updated: '2026-11-24',
    description: 'The team schedule by unit: members down the side, days across, with coverage under each team. One to four weeks on desktop, a day or a week on mobile.',
    keywords: ['schedule', 'roster', 'grid', 'unit', 'week', 'month', 'two weeks', 'three weeks', 'day view', 'mobile', 'coverage', 'bodies', 'hours', 'time of day', 'overtime', 'OT', 'out of unit', 'OU', 'sick', 'PTO', 'leave', 'cancelled', 'shift code', 'co-worker search', 'drawer', 'bottom sheet', 'employee details', 'profile', 'contact', 'required', 'scheduled', 'hourly', 'extra row', 'overflow', 'additional assignment', 'outside block', 'block', 'expired', 'expiry', 'inactive', 'terminated', 'contract end', 'left agency', 'hatch', 'stripes', 'pattern', 'diagonal', 'split', 'copy css'],
    sections: s(['desktop', 'Desktop'], ['ranges', 'Date ranges'], ['cells', 'Shift cells'], ['extra-rows', 'Extra rows'], ['expired', 'Inactive employees'], ['coverage', 'Coverage'], ['coverage-drawer', 'Coverage drawer'], ['details', 'Employee details'], ['mobile', 'Mobile'], ['component', 'Using the components'], ['tokens', 'CSS variables'], ['patterns', 'Cell patterns'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/TeamView')),
  },
  {
    path: '/patterns/location-view', title: 'Location View', group: 'MVP', icon: MapPin, status: 'confirmed', updated: '2026-11-20',
    description: 'The schedule by location: posts down the side with one line per position, people in the cells, and coverage above each location.',
    keywords: ['location', 'site', 'post', 'position', 'open position', 'breadcrumb', 'paid duty', 'event', 'coverage alert', 'shortfall', 'notification', 'toast', 'day view', 'mobile', 'schedule'],
    sections: s(['desktop', 'Desktop'], ['posts', 'Posts and positions'], ['locations', 'Location headers'], ['coverage', 'Coverage'], ['coverage-drawer', 'Coverage drawer'], ['mobile', 'Mobile'], ['coverage-alert', 'Coverage alert'], ['component', 'Using the components'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/LocationView')),
  },
  {
    path: '/patterns/workforce-scheduling', title: 'Work Scheduling', group: 'Q2', icon: Grid3x3, status: 'confirmed', updated: '2026-12-08',
    description: 'The scheduler’s grid: open shifts, watches with their staffing, and people’s shifts. Select cells like in a spreadsheet and edit them in a panel beside the grid.',
    keywords: ['work scheduling', 'workforce scheduling', 'workforce', 'scheduling', 'scheduler', 'grid', 'select', 'multi-select', 'range', 'drag', 'spreadsheet', 'excel', 'bulk edit', 'several cells', 'assign to all', 'change fields', 'delete all', 'assign', 'assign mode', 'copy shift', 'fill open shift', 'fill', 'auto fill', 'find list', 'candidates', 'copy', 'paste', 'clipboard', 'reassign', 'move assignment', 'show on next day', 'show on previous day', 'display offset', 'offset', 'shown on another day', 'warning', 'hours cap', 'overtime cap', 'minimum rest', 'qualification', 'certification', 'double booked', 'open shift', 'live shift', 'watch', 'day', 'swing', 'night', 'staffing', 'supervisors', 'details panel', 'editing', 'new activity', 'segment', 'assignment', 'autosave', 'undo', 'typing times', 'time entry', '24-hour', 'time format', 'actual times', 'punch', 'punch in', 'punch out', 'clock in', 'clock out', 'late punch', 'early punch', 'punch acceptance interval', 'threshold', 'bank time', 'leave', 'partial leave', 'sick', 'all day', 'out of unit', 'out of branch', 'another precinct', 'read-only', 'locked', 'court date', 'employee search', 'attachments', 'tags', 'assets', 'vehicle', 'radio', 'body camera', 'tasks', 'note', 'density', 'detailed', 'compact', 'stacked', 'day view', 'responsive', 'screen size', 'resolution', 'mini', 'column width', 'fit to width', 'horizontal scroll'],
    sections: s(
      ['desktop', 'Desktop'],
      ['the-grid', 'The grid', 'group'], ['selection', 'Selecting cells'], ['rows', 'Groups and staffing'], ['views', 'Views and densities'], ['sizing', 'Sizing for screens'],
      ['the-panel', 'The details panel', 'group'], ['panel', 'What it shows'], ['assignments', 'Assignments and segments'], ['editing', 'Editing and saving'], ['times', 'Typing times'], ['punch', 'Punch times'], ['leave', 'Adding leave'], ['assigning', 'Assigning a shift'], ['copy-fill', 'Copy, paste and fill'], ['bulk', 'Editing several cells'], ['warnings', 'Warnings'], ['elsewhere', 'Out of unit, out of branch and locked'], ['attachments', 'Attachments'],
      ['reference', 'Reference', 'group'], ['component', 'Using the components'], ['tokens', 'CSS variables'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference'],
    ),
    component: lazy(() => import('../pages/patterns/WorkforceScheduling')),
  },
  {
    path: '/patterns/employee-view', title: 'Employee View', group: 'Q2', icon: UserRound, status: 'confirmed', updated: '2026-12-03',
    description: 'One person’s schedule as a calendar, a week per row, with their weekly hours. Edits work as in Work Scheduling.',
    keywords: ['employee view', 'employees', 'one person', 'person’s schedule', 'individual schedule', 'calendar', 'month', 'months', 'load more', 'load earlier', 'infinite scroll', 'weekly hours', 'hours cap', 'employee picker', 'approvals', 'requests', 'pending requests', 'approval count', 'their requests', 'view menu', 'density', 'compact', 'detailed', 'stacked', 'legend'],
    sections: s(['desktop', 'Desktop'], ['reading', 'Reading the calendar'], ['months', 'Moving through months'], ['editing', 'Selecting and editing'], ['requests', 'Requests for this person'], ['component', 'Using the components'], ['guidelines', 'Guidelines']),
    component: lazy(() => import('../pages/patterns/EmployeeView')),
  },
  {
    path: '/patterns/activity-view', title: 'Activity View', group: 'Q2', icon: Activity, status: 'confirmed', updated: '2026-12-08',
    description: 'Who works each activity, by location and day. Fill an empty place by picking someone in the panel; edits work as in Work Scheduling.',
    keywords: ['activity view', 'activities', 'activity', 'location', 'locations', 'post', 'posts', 'places', 'slots', 'empty place', 'staffing target', 'needed', 'understaffed', 'assign employee', 'fill a place', 'patrol', 'supervision', 'special event', 'training', 'field training', 'fto', 'court', 'on call', 'admin', 'same person', 'highlight', 'total hours', 'demand', 'other times'],
    sections: s(['desktop', 'Desktop'], ['reading', 'Reading the grid'], ['assigning', 'Assigning someone'], ['component', 'Using the components'], ['tokens', 'CSS variables'], ['guidelines', 'Guidelines']),
    component: lazy(() => import('../pages/patterns/ActivityView')),
  },
  {
    path: '/patterns/calendar', title: 'Calendar', group: 'MVP', icon: CalendarDays, status: 'confirmed', updated: '2026-12-07',
    description: 'An employee’s own calendar in month, week, day and agenda views, with event details, sign-ups and adding tasks.',
    keywords: ['calendar', 'month', 'week', 'day', 'agenda', 'event', 'task', 'reminder', 'leave', 'vacation', 'pending', 'overtime', 'holiday', 'sign-ups', 'all-day', 'current time', 'legend', 'add task', 'mobile'],
    sections: s(['desktop', 'Desktop'], ['views', 'Views'], ['events', 'Event types'], ['details', 'Event details'], ['add-task', 'Adding a task'], ['mobile', 'Mobile'], ['component', 'Using the components'], ['tokens', 'CSS variables'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/Calendar')),
  },
  {
    path: '/patterns/day-details', title: 'Day Details', group: 'MVP', icon: CalendarClock, status: 'confirmed', updated: '2026-11-13',
    description: 'One person’s day on a timeline, opened from a shift cell, and how leave takes precedence over the activities it overlaps.',
    keywords: ['day view', 'day details', 'modal', 'timeline', 'leave', 'vacation', 'overlap', 'overlapping activity', 'precedence', 'all-day leave', 'on leave', 'replaces', 'shift cell', 'mobile', 'full screen'],
    sections: s(['back-to-back', 'Back-to-back activities'], ['partial-leave', 'Leave on one activity'], ['all-day-leave', 'All-day leave'], ['rules', 'Precedence rules'], ['component', 'Using the component'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/DayDetails')),
  },
  {
    path: '/patterns/approvals', title: 'Approvals', group: 'MVP', icon: ListCheck, status: 'confirmed', updated: '2026-11-23',
    description: 'How schedulers approve timesheets, leave, trades and activity: a list, the open request and a resizable action panel, with multi-select and a phone layout.',
    keywords: ['approvals', 'approve', 'reject', 'clear status', 'timesheet', 'unsubmitted', 'submit', 'leave', 'trade', 'activity', 'hold over', 'overtime', 'multi-select', 'bulk', 'select all', 'required approvals', 'approval level', 'scheduler note', 'alerts', 'prevent', 'warnings', 'payout', 'comp time', 'visibility', 'sort', 'splitter', 'resize', 'panel', 'bottom sheet', 'mobile'],
    sections: s(['desktop', 'Desktop'], ['types', 'Request types'], ['statuses', 'Statuses and actions'], ['required-approvals', 'Required approvals'], ['visibility', 'Visibility and sort'], ['mobile', 'Mobile'], ['component', 'Using the components'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/Approvals')),
  },
  {
    path: '/patterns/vacation-bidding', title: 'Vacation Bidding', group: 'MVP', icon: TreePalm, status: 'confirmed', updated: '2026-12-07',
    description: 'How employees bid for time off: wait for their turn, add leave requests, rank them and submit.',
    keywords: ['vacation', 'bid', 'bidding', 'vacation bid', 'turn-based', 'turn', 'your turn', 'queue', 'queued', 'pending', 'sign-ups', 'sign ups', 'leave', 'time off', 'request', 'rank', 'ranking', 'priority', 'drag and drop', 'reorder', 'submit', 'banked ot', 'comp time', 'seniority', 'all at once', 'team bids', 'approved', 'rejected', 'missed', 'team calendar', 'open', 'select shift', 'choice', 'closed', 'expired', 'taken down', 'denied', 'awarded', 'approve', 'skip', 'skipped', 'skip turn', 'withdraw', 'withdrawn', 'scheduler', 'lock', 'locked', 'edit window'],
    sections: s(['desktop', 'Vacation bidding'], ['modes', 'Bid modes'], ['states', 'Your place in the bid'], ['ranking', 'Ranking requests'], ['add-request', 'Adding a request'], ['all-at-once', 'Shifts on offer'], ['alerts', 'Alerts'], ['team-bids', 'Team Bids'], ['component', 'Using the components'], ['tokens', 'CSS variables'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/VacationBidding')),
  },
  {
    path: '/patterns/shift-bidding', title: 'Shift Bidding', group: 'MVP', icon: CalendarCheck, status: 'confirmed', updated: '2026-12-07',
    description: 'How employees bid for shifts: wait for their turn, select shifts on offer, rank them and submit.',
    keywords: ['shift bid', 'shift bids', 'shift bidding', 'bid', 'bidding', 'turn-based', 'your turn', 'queue', 'queued', 'pending', 'sign-ups', 'sign ups', 'select shift', 'choice', 'rank', 'ranking', 'priority', 'drag and drop', 'submit', 'seniority', 'all at once', 'available', 'full', 'filled', 'places', 'missed', 'approved', 'rejected', 'declined', 'taken down', 'coverage', 'approved', 'approve', 'skip', 'skipped', 'skip turn', 'withdraw', 'withdrawn', 'scheduler', 'locked'],
    sections: s(['desktop', 'Shift bidding'], ['differences', 'Shift and vacation bids'], ['modes', 'Bid modes'], ['states', 'Your place in the bid'], ['selecting', 'Selecting shifts'], ['alerts', 'Alerts'], ['ranking', 'Ranking shifts'], ['sign-ups', 'Sign-ups'], ['component', 'Using the components'], ['guidelines', 'Guidelines'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/ShiftBidding')),
  },
  {
    path: '/patterns/keyboard-shortcuts', title: 'Keyboard Shortcuts', group: 'MVP', icon: Keyboard, status: 'confirmed', updated: '2026-11-23',
    description: 'How power users discover, change and turn off keyboard shortcuts, from a quick panel and a modal in Preferences.',
    keywords: ['keyboard', 'shortcut', 'shortcuts', 'hotkey', 'keybinding', 'remap', 'rebind', 'key', 'kbd', 'preferences', 'settings', 'power user', 'wcag 2.1.4', 'character key', 'aria-keyshortcuts', 'cheat sheet', 'quick reference', 'panel', 'help', 'touch', 'ctrl', 'cmd', 'command'],
    sections: s(['modal', 'Shortcuts modal and panel'], ['changing', 'Changing a shortcut'], ['allowed-keys', 'Allowed keys'], ['entry-points', 'Where to find it'], ['revealing', 'Showing shortcuts'], ['defaults', 'Default shortcuts'], ['component', 'Using the components'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/KeyboardShortcuts')),
  },
  {
    path: '/patterns/schedule-views', title: 'Schedule Views', group: 'MVP', icon: Clock, status: 'draft', updated: '2026-11-12', hidden: true,
    description: 'Day, week and month schedule layouts and shift swap requests.',
    keywords: ['day view', 'week view', 'month view', 'calendar', 'swap', 'trade', 'roster'],
    sections: s(['day', 'Day view'], ['week', 'Week view'], ['month', 'Month view'], ['swap-request', 'Shift swap request'], ['figma', 'Figma reference']),
    component: lazy(() => import('../pages/patterns/ScheduleViews')),
  },
  // Hidden for now (2026-12-01): out of the nav, search and prev/next; the URL still works. Bring it back later by removing `hidden: true`.
  {
    path: '/patterns/states', title: 'Empty & Loading States', group: 'MVP', icon: Box, status: 'confirmed', updated: '2026-11-12', hidden: true,
    description: 'Empty, loading, error and no-permission states.',
    keywords: ['empty', 'skeleton', 'loader', 'error', 'permission', 'zero state'],
    sections: s(['empty', 'Empty'], ['loading', 'Loading'], ['error', 'Error'], ['permission', 'No permission']),
    component: lazy(() => import('../pages/patterns/States')),
  },
  // Resources
  {
    path: '/resources/accessibility', title: 'Accessibility', group: 'Resources', icon: Accessibility, status: 'confirmed', updated: '2026-11-12',
    description: 'Contrast, focus, keyboard and field-use requirements.',
    keywords: ['a11y', 'wcag', 'contrast', 'focus', 'keyboard', 'screen reader', 'touch target'],
    sections: s(['contrast', 'Contrast'], ['focus', 'Focus states'], ['keyboard', 'Keyboard'], ['color-independence', 'Beyond color'], ['touch-targets', 'Touch targets']),
    component: lazy(() => import('../pages/resources/AccessibilityPage')),
  },
  {
    path: '/resources/color-vision', title: 'Color Vision', group: 'Resources', icon: Eye, status: 'confirmed', updated: '2026-11-16',
    description: 'How Team View, Location View and Calendar work for people who are color blind.',
    keywords: ['color blind', 'colour blind', 'cvd', 'deuteranopia', 'protanopia', 'patterns', 'agency colors', 'wcag 1.4.1'],
    sections: s(['approach', 'Approach'], ['settings', 'Settings'], ['agency-colors', 'Agency colors'], ['cues', 'Cues beyond color'], ['team-view', 'Team View'], ['calendar', 'Calendar'], ['simulation', 'Side by side'], ['developers', 'For developers'], ['guidelines', 'Guidelines']),
    component: lazy(() => import('../pages/resources/ColorVision')),
  },
  {
    path: '/resources/tokens', title: 'Tokens & Code', group: 'Resources', icon: Code, status: 'draft', updated: '2026-11-12', hidden: true,
    description: 'Theme export, CSS variables and naming conventions.',
    keywords: ['theme', 'css variables', 'export', 'mantine', 'developer', 'naming'],
    sections: s(['theme', 'Mantine theme'], ['css-variables', 'CSS variables'], ['naming', 'Naming conventions']),
    component: lazy(() => import('../pages/resources/TokensCode')),
  },
  {
    path: '/resources/theme-export', title: 'Theme Export', group: 'Resources', icon: Download, status: 'confirmed', updated: '2026-11-17',
    description: 'Copy or download the six InTime themes as a Mantine theme and CSS variables.',
    keywords: ['export', 'download', 'mantine', 'css', 'theme.ts', 'dusk', 'miami vice', 'terra', 'candy', 'dark', 'light', 'data-intime-theme', 'developer'],
    sections: s(['files', 'Files'], ['themes', 'Themes'], ['css', 'Theme CSS'], ['theme-ts', 'Mantine theme'], ['switching', 'Switching themes'], ['mapping', 'Mantine mapping']),
    component: lazy(() => import('../pages/resources/ThemeExport')),
  },
  {
    path: '/resources/x-ray-mode', title: 'X-ray Mode', group: 'Resources', icon: ScanEye, status: 'draft', updated: '2026-12-08',
    description: 'See which Mantine component or Lucide icon each part of a demo is, with its props, size and spacing.',
    keywords: ['xray', 'x-ray', 'inspect', 'inspector', 'developer', 'mantine', 'lucide', 'icons', 'props', 'measure', 'distance', 'dimensions', 'box model', 'padding', 'styles api'],
    sections: s(['try', 'Try it'], ['inspect', 'Inspect a component'], ['measure', 'Measure'], ['census', 'Find every use'], ['keys', 'Keys'], ['good-to-know', 'Good to know']),
    component: lazy(() => import('../pages/resources/XRayModePage')),
  },
  {
    path: '/resources/changelog', title: 'Changelog', group: 'Resources', icon: FileClock, status: 'confirmed', updated: '2026-11-13',
    description: 'History of guide updates and how to submit Figma frames.',
    keywords: ['history', 'updates', 'release', 'figma frames', 'submit'],
    sections: s(['entries', 'Updates'], ['submitting-frames', 'Submitting Figma frames']),
    component: lazy(() => import('../pages/resources/Changelog')),
  },
]

/** Whether a page belongs to this build's site: the preview holds the Q2 pages, the main site everything else. */
export const inSite = (page: Pick<PageDef, 'group'>) => PREVIEW_GROUPS.includes(page.group) === (SITE === 'preview')

/** Pages shown in navigation, search and links. Other pages' routes still work. */
export const navPages = pages.filter((page) => !page.hidden && inSite(page))

/** Sidebar groups that have pages on this site. */
export const navGroups = pageGroups.filter((group) => navPages.some((page) => page.group === group))

export const findPage = (path: string) => pages.find((page) => page.path === path)

