import {
  CURRENT_USER, activityRequest, leaveRequest, timesheet, tradeRequest, tradeSide, waiting, type ApprovalRequest,
} from '../../approvals/data'
import type { WorkforceMember } from '../data'

/** “Sofia Kowalski”: how approval requests name a person */
export const fullName = (member: Pick<WorkforceMember, 'first' | 'last'>) => `${member.first} ${member.last}`

const dayShift = { activity: 'Day Patrol', location: 'Patrol D4', hoursModifier: 'Regular', time: '07:00–17:00', hours: '10.0' }

/**
 * Employee View's mock requests, from people in the schedule: S. Kowalski has three waiting (leave, an activity and a trade
 * with D. Patel) and an approved timesheet, J. Anderson one waiting timesheet and an approved leave, D. Patel the trade.
 * Everyone else has none.
 */
export const employeeRequests = (): ApprovalRequest[] => [
  leaveRequest('ev-k1', 'Sofia Kowalski', 'Officer', 'Vacation', {
    status: 'pending', submittedAt: 15.62, unit: 'Day Patrol',
    when: 'Mon Jul 13 – Fri Jul 17, 2026', startAt: 43, endAt: 47,
    submittedOn: 'Mon Jun 15, 2026 · 15:10', submittedLong: 'Monday June 15 · 15:10',
    approvers: [waiting(1), waiting(2)],
    employeeNote: 'My sister’s wedding in Chicago.',
    details: [
      { title: 'Leave request', rows: [['Request ID', 'ev-k1'], ['Leave Type', 'Vacation'], ['Date', 'Mon Jul 13 – Fri Jul 17, 2026'], ['Hours Requested', '50:00']] },
      { title: 'Employee', rows: [['Name', 'Sofia Kowalski'], ['Unit', 'Day Patrol'], ['Branch', '99th Precinct - Brooklyn'], ['Rank', 'Officer'], ['Precedence', '2.0']] },
    ],
  }),
  activityRequest('ev-k2', 'Sofia Kowalski', 'Officer', 'Special Event', 'Barclays Center', {
    status: 'pending', submittedAt: 15.55,
    approvers: [{ name: 'John Smith', decision: 'approved', at: 'Mon Jun 15, 2026 · 20:30' }, waiting(2)],
    employeeNote: 'Can stay on for the evening game.',
  }),
  tradeRequest('ev-k3',
    tradeSide('Sofia Kowalski', 'Officer', 'Day Patrol', 'Thu', 9, dayShift),
    tradeSide('Dev Patel', 'Officer', 'Day Patrol', 'Sat', 11, dayShift),
    {
      status: 'pending',
      approvers: [waiting(1), waiting(2)],
      notes: [
        { author: 'S. Kowalski', text: 'Parent-teacher conference on the 9th.' },
        { author: 'D. Patel', text: 'Happy to swap, same post.' },
      ],
    }),
  timesheet('ev-k4', 'Sofia Kowalski', 'Officer', {
    status: 'approved', submittedOn: 'Jun 15, 2026 · 09:12', submittedLong: 'Monday June 15 · 09:12', submittedAt: 15.38,
    approvers: [
      { name: 'John Smith', decision: 'approved', at: 'Mon Jun 15, 2026 · 12:00' },
      { name: CURRENT_USER, decision: 'approved', at: 'Mon Jun 15, 2026 · 12:20' },
    ],
  }, [80, 80, 0, 0, 0, 0, 0, 0, 0]),
  timesheet('ev-a1', 'Jamal Anderson', 'Officer', {
    status: 'pending', submittedOn: 'Jun 15, 2026 · 16:40', submittedLong: 'Monday June 15 · 16:40', submittedAt: 15.69,
    approvers: [waiting(1), waiting(2)],
    payout: ['Overtime: 01:00'],
    employeeNote: 'The hour after Wednesday’s patrol is the Barclays detail.',
  }, [80, 80, 0, 1, 0, 0, 0, 0, 0]),
  leaveRequest('ev-a2', 'Jamal Anderson', 'Officer', 'Comp Time', {
    status: 'approved', submittedAt: 15.3,
    approvers: [
      { name: 'John Smith', decision: 'approved', at: 'Mon Jun 15, 2026 · 21:00' },
      { name: CURRENT_USER, decision: 'approved', at: 'Mon Jun 15, 2026 · 21:15' },
    ],
  }),
]
