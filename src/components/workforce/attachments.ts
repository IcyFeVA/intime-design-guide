import { dayOf, type Chip } from '../schedule/data'
import type { CalendarEvent } from '../calendar/events'
import { describeReminder, type ReminderValue } from '../calendar/reminders'
import type { CellLayout, CellView } from '../../tokens/workforce'

/* ------------------------------------------------------------------ */
/* Attachments: tags, assets, tasks and a note on one assignment (block) */
/* ------------------------------------------------------------------ */

/** A tag or an asset: a value from a category ("Vehicle" › "Car 4417"). A custom tag keeps its category and holds what the scheduler typed. */
export interface AttachmentPick {
  id: string
  category: string
  value: string
}

/** A task from the calendar's task form, plus its recurrence ("Every week"; missing = none) */
export type AttachedTask = CalendarEvent & { recurrence?: string }

export interface Attachments {
  tags: AttachmentPick[]
  assets: AttachmentPick[]
  tasks: AttachedTask[]
  /** One note per assignment, saved when the scheduler leaves the field. Empty: no note. */
  note: string
}

/** A block (one grid cell) with its attachments. Copies made in assign mode don't take them along. */
export type WorkforceChip = Chip & { attachments?: Attachments }

/** A block's segments that have a reminder, with the reminder */
export const remindersOf = (chip: Chip | null | undefined): { code: string; reminder: ReminderValue }[] =>
  (chip?.segments ?? []).flatMap((segment) => {
    const reminder = (segment as { reminder?: ReminderValue }).reminder
    return reminder ? [{ code: segment.code, reminder }] : []
  })

/** "PatD 15 minutes before; Spe 1 hour before", for a cell's label, or null */
export function reminderSummary(chip: Chip | null | undefined) {
  const list = remindersOf(chip)
  return list.length ? list.map((item) => `${item.code} ${describeReminder(item.reminder)}`).join('; ') : null
}

/**
 * Where a block's reminders show on its cell: one bell, however many segments have one, on the chip where tags have room (Compact in the Full layout,
 * Detailed), otherwise the folded corner it shares with attachments (Compact and Mini layouts, Stacked).
 */
export const bellFits = (cells: CellView, layout: CellLayout = 'comfortable') => cells === 'detailed' || (cells === 'codes' && layout === 'comfortable')

/** A cell's marks: what's attached, its reminders (described), and whether it gets the bell or the folded corner */
export function cellMarks(chip: Chip | null | undefined, held: Attachments | null | undefined, bellShown: boolean) {
  const attached = chip ? attachmentSummary(attachmentsOf(chip)) : attachmentSummary(held ?? undefined)
  const reminder = reminderSummary(chip)
  return { attached, reminder, bell: !!reminder && bellShown, corner: !!attached || (!!reminder && !bellShown) }
}

export const noAttachments: Attachments = { tags: [], assets: [], tasks: [], note: '' }

export const attachmentsOf = (chip: Chip | null | undefined): Attachments => (chip as WorkforceChip | null | undefined)?.attachments ?? noAttachments

/** Tags, assets, tasks and the note together: the Attachments tab's count */
export const attachmentCount = (attachments: Attachments) =>
  attachments.tags.length + attachments.assets.length + attachments.tasks.length + (attachments.note.trim() ? 1 : 0)

/** "2 tags, 1 asset and a note" for a cell's label, or null when there's nothing */
export function attachmentSummary(attachments: Attachments | undefined): string | null {
  if (!attachments || !attachmentCount(attachments)) return null
  const count = (n: number, word: string) => (n ? [`${n} ${word}${n === 1 ? '' : 's'}`] : [])
  const parts = [
    ...count(attachments.tags.length, 'tag'),
    ...count(attachments.assets.length, 'asset'),
    ...count(attachments.tasks.length, 'task'),
    ...(attachments.note.trim() ? ['a note'] : []),
  ]
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]
}

/** Several blocks' attachments as one (when blocks join) */
export function mergeAttachments(list: Attachments[]): Attachments | undefined {
  const filled = list.filter((item) => attachmentCount(item) > 0)
  if (filled.length <= 1) return filled[0]
  const unique = <T extends { id: string }>(items: T[]) => items.filter((item, index) => items.findIndex((other) => other.id === item.id) === index)
  return {
    tags: unique(filled.flatMap((item) => item.tags)),
    assets: unique(filled.flatMap((item) => item.assets)),
    tasks: unique(filled.flatMap((item) => item.tasks)),
    note: filled.map((item) => item.note.trim()).filter(Boolean).join('\n\n'),
  }
}

/* ------------------------------------------------------------------ */
/* An empty day (no assignment) holds tasks and a note only. Tags and  */
/* assets describe an assignment, so they need one.                    */
/* ------------------------------------------------------------------ */

/** What each kind of cell can hold. Empty days: tasks and a note. */
export type AttachmentKind = keyof Attachments
export const EMPTY_DAY_KINDS: AttachmentKind[] = ['tasks', 'note']
export const ALL_KINDS: AttachmentKind[] = ['tags', 'assets', 'tasks', 'note']

/** Only what an empty day can hold */
export const dayPart = (attachments: Attachments): Attachments => ({ ...noAttachments, tasks: attachments.tasks, note: attachments.note })

/**
 * An assignment lands on a day that held tasks or a note: they move onto it (its first block that isn't locked,
 * else the first), so nothing is lost. The day's own attachments are then empty.
 */
export function withDayAttachments(chips: Chip[], day: Attachments): Chip[] {
  if (!chips.length || !attachmentCount(day)) return chips
  const target = Math.max(0, chips.findIndex((chip) => !chip.locked))
  return chips.map((chip, index) => (index === target ? { ...chip, attachments: mergeAttachments([attachmentsOf(chip), day]) } : chip))
}

/** Tag values by category. Tags label the assignment; each category's "Custom …" row adds free text to it. */
export const tagCategories: Record<string, string[]> = {
  Vehicle: ['Lambo 05', 'Car 4417', 'Marked car', 'Unmarked car', 'Motorcycle'],
  Radio: ['Channel 3 - Dispatch', 'Channel 5 - Precinct', 'Channel 7 - Tactical'],
  'Court file': ['#PKXD393', '#PKXD402', '#QRTB118', '#QRTB131'],
}

/** The custom tag field's placeholder per category */
export const customTagExamples: Record<string, string> = {
  Vehicle: 'e.g. Car 4452',
  Radio: 'e.g. Channel 9 - Events',
  'Court file': 'e.g. #PKXD517',
}

/** Asset inventory by category. Assets come from the inventory only (no free text). */
export const assetCategories: Record<string, string[]> = {
  Vehicle: ['Car 4417', 'Car 4420', 'Car 4431', 'Van 12', 'Engine 12'],
  Radio: ['R-208', 'R-211', 'R-215', 'R-230'],
  'Body camera': ['BWC-0193', 'BWC-0207', 'BWC-0218'],
  'Breath tester': ['BT-04', 'BT-07'],
}

/* ------------------------------------------------------------------ */
/* Mock attachments on a few cells of the week of Jun 1–7               */
/* ------------------------------------------------------------------ */

const pick = (id: string, category: string, value: string): AttachmentPick => ({ id, category, value })

/** B. Haddad, Fri Jun 5: a car, a radio, a body camera, a task and a note */
export const haddadFriday: Attachments = {
  tags: [pick('t1', 'Vehicle', 'Marked car'), pick('t2', 'Radio', 'Channel 5 - Precinct')],
  assets: [pick('a1', 'Vehicle', 'Car 4417'), pick('a2', 'Radio', 'R-208'), pick('a3', 'Body camera', 'BWC-0193')],
  tasks: [{ id: 'k1', day: dayOf(2026, 6, 5), title: 'Return radio to the desk', kind: 'task', start: 16, reminders: [{ when: 'Day of event' }] }],
  note: 'Covering Sector C until 10:00 while Patrol D4 is at the Barclays detail. Car 4417 is back from service: check the light bar before roll call.',
}

/**
 * Empty days with tasks or a note (`memberId@day`, as `dayKey`). Kowalski, Mon Jun 1: the day before her grand jury.
 * Haddad, Sat Jun 6: a day off he can be called in on.
 */
export const emptyDayAttachments: ReadonlyMap<string, Attachments> = new Map([
  [`kowalski@${dayOf(2026, 6, 1)}`, {
    ...noAttachments,
    tasks: [{ id: 'k2', day: dayOf(2026, 6, 1), title: 'Pick up the subpoena at the DA’s office', kind: 'task', start: 10, reminders: [{ when: 'Day of event' }] }],
    note: 'Grand jury tomorrow, room 512. ADA Ruiz will call to go over the arrest report.',
  }],
  [`haddad@${dayOf(2026, 6, 6)}`, {
    ...noAttachments,
    note: 'Off, but can be called in after 14:00 for the Barclays Center detail.',
  }],
])

/** A court date's file and note, set by the court with the assignment */
export const courtDate = (file: string, note: string): Attachments => ({
  tags: [pick(`c-${file}`, 'Court file', file)],
  assets: [],
  tasks: [],
  note,
})
