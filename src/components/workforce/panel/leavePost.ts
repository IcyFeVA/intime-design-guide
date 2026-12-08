import { segmentHours, segmentKind, type Chip } from '../../schedule/data'
import { minus, type OpenShift, type Span, type WatchId, type WorkforceSegment } from '../data'
import type { LeaveRequest } from './LeaveEntry'
import { segmentDetails } from './options'

/** One shift a leave's Post puts up for sign-up: working hours the leave takes from an assignment */
export interface LeavePost {
  code: string
  start: number
  end: number
  location: string
  branch?: string
}

/** Touching or overlapping spans as one, in time order */
const merge = (spans: Span[]) => [...spans].sort((a, b) => a.start - b.start).reduce<Span[]>((out, span) => {
  const last = out[out.length - 1]
  if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
  else out.push({ ...span })
  return out
}, [])

/**
 * What Post in the leave form posts: the working hours the new leave takes, one shift per stretch, under the activity
 * and location of the assignment it comes from. Locked assignments and hours already on leave are left out. All day
 * takes every working hour of the day. Empty when there's nothing to cover.
 */
export function leavePosts(chips: Chip[], leave: LeaveRequest, unit: string, key: string): LeavePost[] {
  const onLeave = chips.flatMap((chip) => chip.segments.filter((segment) => segmentKind(segment) === 'leave').map(segmentHours))
  return chips.flatMap((chip, block) => {
    if (chip.locked) return []
    // The ids `flattenDay` gives, so the location is the one the panel shows
    const working = (chip.segments as WorkforceSegment[])
      .map((segment, index) => ({ ...segment, id: segment.id ?? `s${block}.${index}` }))
      .filter((segment) => segmentKind(segment) !== 'leave' && !segment.cancelled)
    return merge(minus(working.map(segmentHours), onLeave)).flatMap((span) => {
      const start = leave.allDay ? span.start : Math.max(span.start, leave.start)
      const end = leave.allDay ? span.end : Math.min(span.end, leave.end)
      if (end <= start) return []
      // The activity worked when the stretch starts
      const segment = working.find((item) => { const hours = segmentHours(item); return hours.start <= start && start < hours.end }) ?? working[0]
      const location = segmentDetails(segment, chip.outOfUnit ? chip.unit ?? unit : unit, `${key}:${segment.id}`).location ?? ''
      return [{ code: segment.code, start, end, location, branch: chip.branch }]
    })
  })
}

/** The posts as live open shifts on the person's watch, one place each */
export const leavePostShifts = (posts: LeavePost[], day: number, watch: WatchId, id: () => string): OpenShift[] =>
  posts.map((post) => ({ id: id(), day, watch, status: 'live', needed: 1, ...post }))
