import type { Chip } from '../../schedule/data'
import { ALL_KINDS, EMPTY_DAY_KINDS, type Attachments } from '../attachments'
import type { EditCommit } from '../useScheduleEdits'
import { AttachmentsHint, AttachmentsTab } from './AttachmentsTab'
import { applyDiff, bulkHolders, plural, sharedAttachments, type BulkSelection } from './bulk'

/**
 * The bulk panel's Attachments tab: what every selected cell has. Adding saves on each cell (tags and assets only
 * on cells with an assignment or open shift; empty cells take tasks and a note), removing takes it off all of them,
 * and a note replaces each cell's own. Each change is one save, so one Undo reverts it.
 */
export function BulkAttachments({ selection, onEdit, onStatus, day }: {
  selection: BulkSelection
  onEdit: (commit: EditCommit) => void
  onStatus: (text: string) => void
  /** A new task starts on this day */
  day: number
}) {
  const { holders, locked } = bulkHolders(selection)
  const empty = holders.filter((holder) => holder.kind === 'day').length
  const filled = holders.length - empty
  const { value, mixedNote } = sharedAttachments(holders)

  const change = (next: Attachments) => {
    const days = new Map<string, Chip[]>()
    const dayAttachments: [string, Attachments][] = []
    const open: NonNullable<EditCommit['open']> = []
    for (const holder of holders) {
      const updated = applyDiff(holder.value, value, next, holder.kind !== 'day')
      if (holder.kind === 'day') dayAttachments.push([holder.key, updated])
      else if (holder.kind === 'open') open.push([holder.id, { attachments: updated }])
      else {
        const source = days.get(holder.key) ?? selection.days.find((item) => item.key === holder.key)!.blocks
        days.set(holder.key, source.map((chip, index) => (index === holder.line ? { ...chip, attachments: updated } : chip)))
      }
    }
    onEdit({ days: [...days], dayAttachments, open })
    const picks = next.tags.length !== value.tags.length || next.assets.length !== value.assets.length
    onStatus(`Saved on ${plural(picks ? filled : holders.length, 'cell')}.${locked ? ` Skipped ${plural(locked, 'locked cell')}.` : ''} Undo reverts it.`)
  }

  const hint = !holders.length
    ? 'Locked cells are set outside scheduling, so their attachments can’t be changed here.'
    : !filled
    ? 'None of these cells has an assignment, so they hold tasks and a note. Tags and assets need an assignment.'
    : empty
      ? `Tags and assets go on the ${filled === 1 ? 'cell' : `${filled} cells`} with an assignment. ${empty === 1 ? 'The empty cell takes' : `The ${empty} empty cells take`} tasks and a note.`
      : 'Shows what every selected cell has. What you add goes on each of them; removing takes it off all of them.'

  return (
    <AttachmentsTab
      value={value}
      onChange={change}
      day={day}
      readOnly={!holders.length}
      kinds={filled || !holders.length ? ALL_KINDS : EMPTY_DAY_KINDS}
      notePlaceholder={mixedNote ? 'Mixed. Type to replace each cell’s note.' : 'Add a note to every selected cell…'}
      header={<AttachmentsHint>{hint}{locked && holders.length ? ` Locked cells (${locked}) stay as they are.` : ''}</AttachmentsHint>}
    />
  )
}
