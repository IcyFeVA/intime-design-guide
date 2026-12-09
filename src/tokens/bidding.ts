import type { TokenStatus } from './types'

/* ------------------------------------------------------------------ */
/* Bid modes                                                           */
/* ------------------------------------------------------------------ */

/** How employees take part in a vacation bid. */
export type BidMode = 'turn-based' | 'all-at-once'

export const bidModes: { key: BidMode; label: string; meaning: string; edits: string; status: TokenStatus }[] = [
  {
    key: 'turn-based', label: 'Turn-based', status: 'confirmed',
    meaning: 'Employees bid one after another, usually by seniority. You wait in a queue, then rank your requests while it is your turn. Once a scheduler approves your bid, the next employee is notified and their turn starts.',
    edits: 'Only during your turn, until you submit. A submitted bid is locked while a scheduler reviews it; once it’s approved, the next turn starts. Nobody else can change their bid during your turn.',
  },
  {
    key: 'all-at-once', label: 'All at once', status: 'confirmed',
    meaning: 'Everyone bids during the same window, shown as a countdown. You sign up for shifts on offer and rank them; each sign-up is saved right away, so there is no Submit. Nothing is approved while the window is open; once it closes, a scheduler approves or rejects the bids by the agency’s rules, usually seniority.',
    edits: 'Any time while the window is open: add, remove and re-rank. Every change is saved as you make it. Changes end when the window closes or a scheduler takes the bid down.',
  },
]

/** What employees bid for: their own leave requests (vacation) or shifts the agency offers. */
export type BidKind = 'vacation' | 'shift'

/** Shift bids: shifts are always offered, in both modes. */
export const shiftBidModes: typeof bidModes = [
  {
    key: 'turn-based', label: 'Turn-based', status: 'confirmed',
    meaning: 'Employees bid one after another, usually by seniority. You wait in a queue; when it is your turn you select shifts from the ones still open, rank them and submit. Shifts that filled up before your turn can’t be selected. Once a scheduler approves your bid, the next employee is notified and their turn starts.',
    edits: 'Only during your turn, until you submit. A submitted bid is locked while a scheduler reviews it; once it’s approved, the next turn starts. Nobody else can change their bid during your turn.',
  },
  {
    key: 'all-at-once', label: 'All at once', status: 'confirmed',
    meaning: 'Everyone bids during the same window, shown as a countdown. You sign up for shifts and rank them; each sign-up is saved right away, so there is no Submit. Nothing is approved while the window is open; once it closes, a scheduler approves or rejects the bids by the agency’s rules, usually seniority.',
    edits: 'Any time while the window is open: add, remove and re-rank. Every change is saved as you make it. Changes end when the window closes or a scheduler takes the bid down.',
  },
]

/* ------------------------------------------------------------------ */
/* Your place in a bid                                                 */
/* ------------------------------------------------------------------ */

/** Where you are in a bid. Each maps to a request status badge (`requestStates` in status.ts). */
export type BidState = 'queued' | 'your-turn' | 'open' | 'pending' | 'approved' | 'skipped' | 'withdrawn' | 'closed' | 'missed' | 'taken-down'

export const bidStates: { key: BidState; badge: string; modes: BidMode[]; when: string; panel: string; list: string; status: TokenStatus }[] = [
  {
    key: 'queued', badge: 'queued', modes: ['turn-based'], when: 'Other employees bid before you',
    panel: 'How many employees are ahead of you, and that you will be notified when it is your turn. No requests yet.',
    list: 'Queued badge and the time left in the bid.', status: 'confirmed',
  },
  {
    key: 'your-turn', badge: 'your-turn', modes: ['turn-based'], when: 'It is your turn to bid',
    panel: 'Add Request and View Team Bids, your ranked requests, and Submit at the bottom. Submit is disabled until you add a request. Adding a request first shows its alerts (bank overdrawn, coverage); Proceed adds it.',
    list: 'Your Turn badge, the time left, and “Selected: N” once you add requests.', status: 'confirmed',
  },
  {
    key: 'open', badge: 'open', modes: ['all-at-once'], when: 'The bid window is open for everyone',
    panel: 'View Team Bids with the number signed up, an empty box for your shifts, and the shifts on offer with Select Shift. Select Shift shows the Sign-Up Alerts; Sign up saves it and the bid turns Pending. No Submit.',
    list: 'Open badge and the time left.', status: 'confirmed',
  },
  {
    key: 'pending', badge: 'pending', modes: ['turn-based', 'all-at-once'], when: 'Turn-based: you submitted your requests. All at once: you signed up for at least one shift',
    panel: 'Turn-based: waiting for a scheduler to approve. The requests are read-only (no Edit, Delete, adding or re-ranking); only Withdraw on each row, which removes that one (the ones below move up) and can’t be undone; withdrawing the last one makes the bid Withdrawn. All at once: until the window closes you can select more shifts, re-rank them and withdraw from them (Withdraw on each row), each change saved right away; withdrawing from the last one takes the bid back to Open. In both modes there is no bar at the bottom.',
    list: 'Pending badge and “Signed up for: N”.', status: 'confirmed',
  },
  {
    key: 'approved', badge: 'approved', modes: ['turn-based'], when: 'A scheduler approved your bid and the next turn started',
    panel: 'Each request with Approved. Read-only: no Edit, Delete or Withdraw. The bid stays Live while the other employees take their turns.',
    list: 'Approved badge, the time left and “Approved: N”.', status: 'draft',
  },
  {
    key: 'skipped', badge: 'skipped', modes: ['turn-based'], when: 'You chose Skip turn',
    panel: 'You requested no leave in this bid and the next employee’s turn started. Read-only; it can’t be undone.',
    list: 'Skipped badge and the time left.', status: 'draft',
  },
  {
    key: 'withdrawn', badge: 'withdrawn', modes: ['turn-based'], when: 'You submitted, then withdrew every request',
    panel: 'You withdrew all your requests. Your turn is over, so you can’t add any in this bid. Read-only, with no list, so it looks the same after a reload.',
    list: 'Withdrawn badge and the time left.', status: 'draft',
  },
  {
    key: 'closed', badge: 'closed', modes: ['turn-based', 'all-at-once'], when: 'The window closed after you submitted (all at once: signed up)',
    panel: 'Read-only. All at once: each request shows Pending until a scheduler decides, then how many were approved and each request with Approved or Rejected.',
    list: 'Closed badge, then “Approved: N” once decided.', status: 'confirmed',
  },
  {
    key: 'missed', badge: 'missed', modes: ['turn-based', 'all-at-once'], when: 'The window closed before you submitted (all at once: signed up for a shift; turn-based: or before your turn)',
    panel: 'Nothing was sent. Requests that weren’t submitted are dropped.',
    list: 'Missed badge.', status: 'confirmed',
  },
  {
    key: 'taken-down', badge: 'taken-down', modes: ['turn-based', 'all-at-once'], when: 'A scheduler withdrew the bid',
    panel: 'The bid was taken down and its requests are canceled.',
    list: 'Taken Down badge.', status: 'confirmed',
  },
]

/** Shift bids: the same states, worded for shifts. */
export const shiftBidStates: typeof bidStates = [
  {
    key: 'queued', badge: 'queued', modes: ['turn-based'], when: 'Other employees bid before you',
    panel: 'How many employees are ahead of you, and that you will be notified when it is your turn. The shifts on offer are hidden until then.',
    list: 'Queued badge and the time left in the bid.', status: 'confirmed',
  },
  {
    key: 'your-turn', badge: 'your-turn', modes: ['turn-based'], when: 'It is your turn to bid',
    panel: 'Your ranked shifts (or an empty box), the shifts on offer with Select Shift, and Submit at the bottom. Submit is disabled until you select a shift. Select Shift first shows its alerts (overtime, rest); Proceed adds it.',
    list: 'Your Turn badge, the time left, and “Selected: N” once you select shifts.', status: 'confirmed',
  },
  {
    key: 'open', badge: 'open', modes: ['all-at-once'], when: 'The bid window is open for everyone',
    panel: 'An empty box for your shifts, and the shifts on offer with Select Shift. Select Shift shows the Sign-Up Alerts; Sign up saves it and the bid turns Pending. No Submit.',
    list: 'Open badge and the time left.', status: 'confirmed',
  },
  {
    key: 'pending', badge: 'pending', modes: ['turn-based', 'all-at-once'], when: 'Turn-based: you submitted your shifts. All at once: you signed up for at least one shift',
    panel: 'Turn-based: waiting for a scheduler to approve. The shifts are read-only: no Edit, Delete, Select Shift or re-ranking; only Withdraw on each row, which removes that one (the ones below move up) and can’t be undone; withdrawing the last one makes the bid Withdrawn. All at once: until the window closes you can select more shifts, re-rank them and withdraw from them (Withdraw on each row), each change saved right away; withdrawing from the last one takes the bid back to Open. In both modes there is no bar at the bottom.',
    list: 'Pending badge and “Signed up for: N”.', status: 'confirmed',
  },
  {
    key: 'approved', badge: 'approved', modes: ['turn-based'], when: 'A scheduler approved your bid and the next turn started',
    panel: 'Each ranked shift with Approved. Read-only: no Edit, Delete, Select Shift or Withdraw. The bid stays Live while the other employees take their turns.',
    list: 'Approved badge, the time left and “Approved: N”.', status: 'draft',
  },
  {
    key: 'skipped', badge: 'skipped', modes: ['turn-based'], when: 'You chose Skip turn',
    panel: 'You selected no shifts in this bid and the next employee’s turn started. Read-only; it can’t be undone.',
    list: 'Skipped badge and the time left.', status: 'draft',
  },
  {
    key: 'withdrawn', badge: 'withdrawn', modes: ['turn-based'], when: 'You submitted, then withdrew from every shift',
    panel: 'You withdrew from all your shifts. Your turn is over, so you can’t select any in this bid. Read-only, with no ranked list, so it looks the same after a reload. The shifts on offer stay listed, read-only.',
    list: 'Withdrawn badge and the time left.', status: 'draft',
  },
  {
    key: 'closed', badge: 'closed', modes: ['turn-based', 'all-at-once'], when: 'The window closed after you submitted (all at once: signed up)',
    panel: 'Read-only. All at once: each ranked shift shows Pending until a scheduler decides, then how many were approved and each with Approved or Rejected. The shifts that were on offer stay listed, read-only, with their sign-ups.',
    list: 'Closed badge, then “Approved: N” once decided.', status: 'confirmed',
  },
  {
    key: 'missed', badge: 'missed', modes: ['turn-based', 'all-at-once'], when: 'The window closed before you submitted (all at once: signed up for a shift; turn-based: or before your turn)',
    panel: 'Nothing was sent. Shifts that weren’t submitted are dropped.',
    list: 'Missed badge.', status: 'confirmed',
  },
  {
    key: 'taken-down', badge: 'taken-down', modes: ['turn-based', 'all-at-once'], when: 'A scheduler withdrew the bid',
    panel: 'The bid was taken down and your shifts are canceled.',
    list: 'Taken Down badge.', status: 'confirmed',
  },
]

export const bidStatesFor = (kind: BidKind) => (kind === 'shift' ? shiftBidStates : bidStates)

/** Whether a shift on offer can still be selected. Full shifts can’t. */
export type ShiftAvailability = 'available' | 'full'

/* ------------------------------------------------------------------ */
/* Alerts                                                              */
/* ------------------------------------------------------------------ */

/** Which dialog shows the alerts a new request or sign-up sets off, by how many there are. */
export const alertDialogs: { count: string; dialog: string; shows: string; buttons: string; status: TokenStatus }[] = [
  {
    count: 'None', dialog: 'No dialog', status: 'draft',
    shows: 'The request or shift is added right away.', buttons: '',
  },
  {
    count: '1 to 3', dialog: 'Alerts (small)', status: 'draft',
    shows: 'One line per alert: its icon (red octagon for an error, amber triangle for a warning) and the message, e.g. “Vacation overdrawn (−59.5 hours).” Errors come first.',
    buttons: 'Cancel, Proceed',
  },
  {
    count: 'More than 3', dialog: 'Sign-Up Alerts (large)', status: 'draft',
    shows: 'A table with one row per alert: Date, Level (icon and Error or Warning), Name and Description. It scrolls when the list is long.',
    buttons: 'Cancel, Sign up',
  },
]

/** “1st”, “2nd”, “3rd”, “4th”… for choices. */
export function ordinal(value: number) {
  const tens = value % 100
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][value % 10] ?? 'th'
  return `${value}${suffix}`
}

/* ------------------------------------------------------------------ */
/* Leave types                                                         */
/* ------------------------------------------------------------------ */

export type LeaveTypeKey = 'vacation' | 'banked-ot' | 'comp-time' | 'holiday' | 'personal'

export const leaveTypes: { key: LeaveTypeKey; label: string; meaning: string }[] = [
  { key: 'vacation', label: 'Vacation', meaning: 'Paid vacation days from the yearly allowance.' },
  { key: 'banked-ot', label: 'Banked OT', meaning: 'Overtime hours saved as time off.' },
  { key: 'comp-time', label: 'Comp Time', meaning: 'Time off given back for extra hours worked.' },
  { key: 'holiday', label: 'Holiday Time', meaning: 'Statutory holidays worked and taken later.' },
  { key: 'personal', label: 'Personal Day', meaning: 'A single personal day.' },
]

/** Team Bids: leave other employees bid for. Approved is placed on the schedule; pending waits for a scheduler. */
export type TeamBidStatus = 'approved' | 'pending'
export const teamBidStatuses: { key: TeamBidStatus; label: string; meaning: string }[] = [
  { key: 'approved', label: 'Approved', meaning: 'A scheduler approved the leave. Solid green with a check icon.' },
  { key: 'pending', label: 'Pending', meaning: 'Submitted and waiting for a scheduler. Striped with a dashed outline and a dot.' },
]

export const leaveTypeLabel = (key: LeaveTypeKey) => leaveTypes.find((type) => type.key === key)!.label

/* ------------------------------------------------------------------ */
/* CSS variables                                                       */
/* ------------------------------------------------------------------ */

export interface BiddingToken {
  name: `--bidding-${string}`
  value: string
  kind: 'size' | 'color'
  usage: string
  status: TokenStatus
}

const t = (name: BiddingToken['name'], value: string, kind: BiddingToken['kind'], usage: string, status: TokenStatus = 'confirmed'): BiddingToken =>
  ({ name, value, kind, usage, status })

/** Vacation bidding. All aliases of theme tokens, so they follow the dark and light schemes. */
export const biddingTokens: BiddingToken[] = [
  t('--bidding-list-width', '400px', 'size', 'Width of the bid list on the left.'),
  t('--bidding-row-bg', 'var(--background-default)', 'color', 'Background of a request row.'),
  t('--bidding-row-dragging-border', 'var(--border-primary-default)', 'color', 'Outline of the row being dragged and of the row it will drop on.'),
  t('--bidding-rank-bg', 'var(--background-info-light)', 'color', 'Background of the rank number.'),
  t('--bidding-rank-text', 'var(--text-info)', 'color', 'Rank number, the time left and the number of picked shifts.'),
  t('--bidding-request-bg', 'var(--background-info-light)', 'color', 'Requested days on the calendar under an open row.'),
  t('--bidding-request-border', 'var(--border-border-info)', 'color', 'Dashed outline of the requested days. Dashed, because they are not approved yet.'),
  t('--bidding-request-text', 'var(--text-info)', 'color', 'Label on the requested days.'),
  t('--bidding-picked-text', 'var(--text-success-default)', 'color', 'Selected and Signed up for, in the bid list.'),
  t('--bidding-approved-bg', 'var(--background-success-light)', 'color', 'Approved leave in Team Bids.'),
  t('--bidding-approved-icon', 'var(--text-success-default)', 'color', 'Check icon on approved leave.'),
  t('--bidding-pending-bg', 'var(--calendar-pending-bg)', 'color', 'Pending leave in Team Bids, under the stripes. Same as a pending calendar event.'),
  t('--bidding-pending-stripe', 'var(--calendar-pending-stripe)', 'color', 'Stripes on pending leave.'),
  t('--bidding-pending-border', 'var(--calendar-pending-border)', 'color', 'Dashed outline of pending leave.'),
  t('--bidding-offer-divider', 'var(--border-default)', 'color', 'Line between the shifts on offer (all at once).'),
  t('--bidding-choice-text', 'var(--text-dimmed)', 'color', '“1st Choice” on a shift you already selected (all at once).'),
  t('--bidding-pending-dot', 'var(--text-warning-default)', 'color', 'Dot before a pending name.'),
]

export const biddingCssVariables: Record<string, string> = Object.fromEntries(biddingTokens.map((token) => [token.name, token.value]))
