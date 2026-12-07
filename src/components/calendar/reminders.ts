/* Reminders on assignments and tasks: lead times, escalation rules and the summary line */

/** How long before the assignment or task a reminder goes out */
export const reminderLeadTimes = [
  '15 minutes before', '30 minutes before', '1 hour before', '2 hours before',
  '1 day before', '2 days before', '1 week before', '2 weeks before', '3 weeks before',
  '1 month before', '2 months before', '3 months before', '6 months before', '12 months before',
]

/** What happens when a reminder that needs acknowledging isn't acknowledged (mock escalation rules) */
export const reminderEscalations = ['Supervisors punch', 'Timesheet submission']

export interface ReminderValue {
  /** One of the lead times, or "Day of event" for a task */
  when: string
  /** The person has to acknowledge it */
  ackRequired: boolean
  /** Escalation rule when it isn't acknowledged. Null: none. */
  escalation: string | null
}

export const newReminder = (when = reminderLeadTimes[0]): ReminderValue => ({ when, ackRequired: false, escalation: null })

/** "acknowledgment required, escalates to Timesheet submission", or null when neither is set */
export function reminderRules(reminder: { ackRequired?: boolean; escalation?: string | null }) {
  if (!reminder.ackRequired) return null
  return reminder.escalation ? `acknowledgment required, escalates to ${reminder.escalation}` : 'acknowledgment required'
}

/** "15 minutes before, acknowledgment required", for labels and tooltips */
export function describeReminder(reminder: ReminderValue) {
  const rules = reminderRules(reminder)
  return rules ? `${reminder.when}, ${rules}` : reminder.when
}
