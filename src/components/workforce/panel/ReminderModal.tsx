import { useState } from 'react'
import { Button, Group, Modal, Text } from '@mantine/core'
import { ReminderFields } from '../../calendar/ReminderFields'
import { newReminder, type ReminderValue } from '../../calendar/reminders'
import classes from '../WorkforcePanel.module.css'

/**
 * Add or edit an assignment's reminder, from its ⋯ menu in the panel: when it goes out, whether the person must
 * acknowledge it, and how it escalates. One per assignment. Stays inside the demo frame.
 */
export function ReminderModal({ opened, name, about, value, onClose, onSave, onRemove }: {
  opened: boolean
  /** Who gets it, e.g. "D. Alvarez" */
  name: string
  /** The assignment, e.g. "PatD 07:00–15:00, Fri, Jun 5" */
  about: string
  /** The assignment's reminder, to edit. Missing: a new one. */
  value?: ReminderValue
  onClose: () => void
  onSave: (reminder: ReminderValue) => void
  onRemove: () => void
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withinPortal={false}
      lockScroll={false}
      centered
      size={420}
      overlayProps={{ backgroundOpacity: 0.45, blur: 3 }}
      title={value ? 'Edit reminder' : 'Add reminder'}
      classNames={{ inner: classes.modalInner, title: classes.modalTitle }}
    >
      {/* Remounts on open, so it starts from the saved reminder */}
      {opened && <ReminderForm name={name} about={about} value={value} onClose={onClose} onSave={onSave} onRemove={onRemove} />}
    </Modal>
  )
}

function ReminderForm({ name, about, value, onClose, onSave, onRemove }: Omit<Parameters<typeof ReminderModal>[0], 'opened'>) {
  const [draft, setDraft] = useState(() => value ?? newReminder())
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(draft) }}>
      <Text size="sm" c="dimmed" mb="md">
        For {name}, <span className="tabular">{about}</span>.
      </Text>
      <ReminderFields value={draft} onChange={setDraft} />
      <Group justify="space-between" mt="xl">
        {value ? <Button variant="light" color="red" onClick={onRemove}>Remove</Button> : <span />}
        <Group gap="sm">
          <Button variant="default" onClick={onClose}>Cancel</Button>
          <Button type="submit" data-autofocus>{value ? 'Save' : 'Add reminder'}</Button>
        </Group>
      </Group>
    </form>
  )
}
