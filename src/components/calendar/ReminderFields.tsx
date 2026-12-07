import type { ReactNode } from 'react'
import { Checkbox, Select, SimpleGrid, Stack } from '@mantine/core'
import { reminderEscalations, reminderLeadTimes, type ReminderValue } from './reminders'

/**
 * One reminder: when it goes out, whether it needs acknowledging, and how it escalates if it isn't. Escalation only
 * applies once acknowledgment is required. `layout="stack"` puts the fields under each other (the Add reminder
 * dialog); `columns` puts the checkbox beside the escalation (a reminder card in the task form). `children` go
 * between the timing and the acknowledgment, e.g. the task form's Repeats.
 */
export function ReminderFields({ value, onChange, whenOptions = reminderLeadTimes, label, layout = 'stack', children }: {
  value: ReminderValue
  onChange: (next: ReminderValue) => void
  whenOptions?: string[]
  /** Prefix for the field names read by screen readers, e.g. "Reminder 1" */
  label?: string
  layout?: 'stack' | 'columns'
  children?: ReactNode
}) {
  const name = (field: string) => (label ? `${label}: ${field}` : field)
  const set = (patch: Partial<ReminderValue>) => onChange({ ...value, ...patch })
  const ack = (
    <Checkbox
      label="Acknowledgment required"
      checked={value.ackRequired}
      onChange={(e) => set({ ackRequired: e.currentTarget.checked, escalation: e.currentTarget.checked ? value.escalation : null })}
      mt={layout === 'columns' ? 8 : undefined}
    />
  )
  const escalation = (
    <Select
      label={layout === 'stack' ? 'Escalation' : undefined}
      aria-label={layout === 'stack' && !label ? undefined : name('Escalation')}
      description={layout === 'stack' ? 'What happens if it isn’t acknowledged in time' : undefined}
      placeholder="No escalation"
      data={reminderEscalations}
      value={value.escalation}
      onChange={(next) => set({ escalation: next })}
      disabled={!value.ackRequired}
      clearable
    />
  )

  return (
    <Stack gap="md">
      <Select
        label={layout === 'stack' ? 'Remind' : undefined}
        aria-label={layout === 'stack' && !label ? undefined : name('When')}
        data={whenOptions}
        value={value.when}
        onChange={(next) => set({ when: next ?? value.when })}
        allowDeselect={false}
        maxDropdownHeight={280}
      />
      {children}
      {layout === 'stack'
        ? <>{ack}{escalation}</>
        : <SimpleGrid cols={{ base: 1, xs: 2 }}>{ack}{escalation}</SimpleGrid>}
    </Stack>
  )
}
