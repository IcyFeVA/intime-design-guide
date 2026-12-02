/** How early and late a punch is accepted, in minutes, set by the agency (Punch Acceptance Interval) */
export interface PunchLimits {
  before: number
  after: number
}

/** The agency's windows for punching in (assignment start) and out (assignment end) */
export interface PunchWindow {
  start: PunchLimits
  end: PunchLimits
}

/** A punch against its scheduled time: minutes early (negative) or late (positive), and whether it's accepted */
export interface PunchCheck {
  offset: number
  accepted: boolean
}

/** Checks a punch (hours, `dayOffset` days after the scheduled day) against the scheduled time and its limits */
export const checkPunch = (scheduled: number, punched: number, limits: PunchLimits, dayOffset = 0): PunchCheck => {
  const offset = Math.round(((dayOffset * 24) + punched - scheduled) * 60)
  return { offset, accepted: offset >= -limits.before && offset <= limits.after }
}

const minutes = (count: number) => (count < 60 ? `${count} min` : `${Math.floor(count / 60)}h${count % 60 ? ` ${count % 60} min` : ''}`)

/** "Punched in 4 min late, within the 5 min allowed." / "Punched out 12 min late, 7 min past the 5 min allowed." */
export const punchMessage = (kind: 'in' | 'out', { offset, accepted }: PunchCheck, limits: PunchLimits) => {
  if (offset === 0) return `Punched ${kind} on time.`
  const late = offset > 0
  const allowed = late ? limits.after : limits.before
  const how = `Punched ${kind} ${minutes(Math.abs(offset))} ${late ? 'late' : 'early'}`
  if (accepted) return `${how}, within the ${minutes(allowed)} allowed.`
  return `${how}, ${minutes(Math.abs(offset) - allowed)} ${late ? 'past' : 'before'} the ${minutes(allowed)} allowed.`
}
