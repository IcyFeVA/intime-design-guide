import { useId, useState, type ReactNode } from 'react'
import { ActionIcon, Button, Group, Pill, Text, Textarea, TextInput, Tooltip, UnstyledButton } from '@mantine/core'
import { Bell, ListChecks, Package, Plus, Repeat, StickyNote, Tag, X } from 'lucide-react'
import { formatHeader } from '../../schedule/data'
import { formatTime } from '../../calendar/events'
import { TaskFormModal } from '../../calendar/CalendarModals'
import {
  ALL_KINDS, assetCategories, customTagExamples, tagCategories, type AttachedTask, type AttachmentKind, type AttachmentPick, type Attachments,
} from '../attachments'
import { TreeSelect, type TreeNode } from './TreeSelect'
import classes from '../WorkforcePanel.module.css'

const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 8)}`
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "Vehicle · Car 4417", custom tags too */
const pickLabel = (item: AttachmentPick) => `${item.category} · ${item.value}`

const SEPARATOR = '␟'
const CUSTOM = 'custom:'

/**
 * Categories as folders (headings that only open and close), values inside. Added values drop out. `custom`: each
 * folder starts with a "Custom vehicle…" row, so the folder stays even when every value is taken.
 */
function pickTree(categories: Record<string, string[]>, taken: Set<string>, custom: boolean): TreeNode[] {
  return Object.entries(categories).flatMap(([category, values]) => {
    const children = values
      .filter((value) => !taken.has(`${category}${SEPARATOR}${value}`))
      .map((value): TreeNode => ({ value: `${category}${SEPARATOR}${value}`, label: value, keywords: category }))
    if (custom) children.unshift({ value: `${CUSTOM}${category}`, label: `Custom ${category.toLowerCase()}`, keywords: category, action: true })
    return children.length ? [{ value: `group:${category}`, label: category, group: true, children }] : []
  })
}

/**
 * Tags, assets, tasks and a note on one assignment. The sections in `kinds` always show, with their count (no empty
 * text): all four on an assignment, tasks and the note on an empty day. Every change saves at once (one Undo step);
 * the note saves when you leave it. `readOnly`: shown, not changed (an assignment set outside scheduling).
 */
export function AttachmentsTab({ value, onChange, day, readOnly = false, header, kinds = ALL_KINDS, notePlaceholder }: {
  value: Attachments
  onChange: (next: Attachments) => void
  /** The assignment's day: a new task starts on it */
  day: number
  readOnly?: boolean
  /** Above the sections, e.g. which assignment of the day this is */
  header?: ReactNode
  /** The sections to show. Empty days: tasks and the note. */
  kinds?: AttachmentKind[]
  /** The note's placeholder, e.g. "Mixed" for several cells with different notes */
  notePlaceholder?: string
}) {
  const [task, setTask] = useState<{ key: number; task?: AttachedTask; opened: boolean }>({ key: 0, opened: false })
  const set = <K extends keyof Attachments>(key: K, list: Attachments[K]) => onChange({ ...value, [key]: list })

  const saveTask = (saved: AttachedTask, recurrence: string) => {
    const next = { ...saved, recurrence: recurrence === 'None' ? task.task?.recurrence : recurrence }
    set('tasks', task.task ? value.tasks.map((item) => (item.id === saved.id ? next : item)) : [...value.tasks, next])
    setTask((state) => ({ ...state, opened: false }))
  }

  return (
    <div className={classes.body} data-gap="lg">
      {header}

      {kinds.includes('tags') && (
        <AttachmentSection icon={<Tag size={14} aria-hidden="true" />} title="Tags" count={value.tags.length}>
          <Picks items={value.tags} readOnly={readOnly} onRemove={(id) => set('tags', value.tags.filter((item) => item.id !== id))} />
          {!readOnly && <PickField kind="tag" categories={tagCategories} items={value.tags} onAdd={(item) => set('tags', [...value.tags, item])} />}
        </AttachmentSection>
      )}

      {kinds.includes('assets') && (
        <AttachmentSection icon={<Package size={14} aria-hidden="true" />} title="Assets" count={value.assets.length}>
          <Picks items={value.assets} readOnly={readOnly} onRemove={(id) => set('assets', value.assets.filter((item) => item.id !== id))} />
          {!readOnly && <PickField kind="asset" categories={assetCategories} items={value.assets} onAdd={(item) => set('assets', [...value.assets, item])} />}
        </AttachmentSection>
      )}

      <AttachmentSection icon={<ListChecks size={14} aria-hidden="true" />} title="Tasks" count={value.tasks.length}>
        {value.tasks.map((item) => (
          <TaskRow key={item.id} task={item} day={day} onOpen={readOnly ? undefined : () => setTask((state) => ({ key: state.key + 1, task: item, opened: true }))} />
        ))}
        {!readOnly && (
          <Button variant="subtle" size="xs" leftSection={<Plus size={14} aria-hidden="true" />} className={classes.linkButton} onClick={() => setTask((state) => ({ key: state.key + 1, opened: true }))}>
            Add task
          </Button>
        )}
      </AttachmentSection>

      <AttachmentSection icon={<StickyNote size={14} aria-hidden="true" />} title="Note" count={value.note.trim() ? 1 : 0}>
        {readOnly
          ? value.note.trim() && <NoteText text={value.note} />
          : <NoteField key={value.note} value={value.note} placeholder={notePlaceholder} onSave={(note) => set('note', note)} />}
      </AttachmentSection>

      <TaskFormModal
        state={{ key: task.key, day, task: task.task, opened: task.opened }}
        onClose={() => setTask((state) => ({ ...state, opened: false }))}
        onSave={saveTask}
        onDelete={(removed) => {
          set('tasks', value.tasks.filter((item) => item.id !== removed.id))
          setTask((state) => ({ ...state, opened: false }))
        }}
        contained
      />
    </div>
  )
}

function AttachmentSection({ icon, title, count, children }: { icon: ReactNode; title: string; count: number; children: ReactNode }) {
  const id = useId()
  return (
    <section className={classes.attachSection} aria-labelledby={id}>
      <h5 className={classes.attachHeading} id={id}>
        {icon}
        {title}
        <span className={classes.attachCount}>({count})</span>
      </h5>
      {children}
    </section>
  )
}

function Picks({ items, readOnly, onRemove }: { items: AttachmentPick[]; readOnly: boolean; onRemove: (id: string) => void }) {
  if (!items.length) return null
  return (
    <Pill.Group>
      {items.map((item) => (
        <Pill
          key={item.id}
          size="md"
          className={classes.pick}
          withRemoveButton={!readOnly}
          onRemove={() => onRemove(item.id)}
          removeButtonProps={{ 'aria-label': `Remove ${pickLabel(item)}` }}
        >
          {pickLabel(item)}
        </Pill>
      ))}
    </Pill.Group>
  )
}

/**
 * One searchable picker with categories as folders, like the Activity field. Picking a value adds it at once. Each tag
 * folder starts with "Custom vehicle…" (per category), which turns the field into a text input for that category (what
 * was typed carries over); the tag is the category with the typed text. Assets come from the inventory only.
 */
function PickField({ kind, categories, items, onAdd }: {
  kind: 'tag' | 'asset'
  categories: Record<string, string[]>
  items: AttachmentPick[]
  onAdd: (item: AttachmentPick) => void
}) {
  /** A custom tag being typed: its category and the text so far */
  const [custom, setCustom] = useState<{ category: string; text: string } | null>(null)
  const taken = new Set(items.map((item) => `${item.category}${SEPARATOR}${item.value}`))
  const tree = pickTree(categories, taken, kind === 'tag')

  if (custom) {
    const cancel = () => setCustom(null)
    const add = () => {
      const text = custom.text.trim()
      if (!text) return
      // The same tag twice adds nothing
      if (!taken.has(`${custom.category}${SEPARATOR}${text}`)) onAdd({ id: newId('t'), category: custom.category, value: text })
      setCustom(null)
    }
    return (
      <Group gap={8} wrap="nowrap" align="flex-end">
        <TextInput
          className={classes.grow}
          label={`Custom ${custom.category.toLowerCase()}`}
          placeholder={customTagExamples[custom.category]}
          value={custom.text}
          onChange={(event) => setCustom({ ...custom, text: event.currentTarget.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter') { event.preventDefault(); add() }
            if (event.key === 'Escape') { event.stopPropagation(); cancel() }
          }}
          data-mantine-stop-propagation="true"
          autoFocus
        />
        <Button variant="default" onClick={add} disabled={!custom.text.trim()}>Add</Button>
        <Tooltip label="Back to the list">
          <ActionIcon variant="subtle" color="gray" size={36} aria-label={`Cancel custom ${custom.category.toLowerCase()}`} onClick={cancel}><X size={16} /></ActionIcon>
        </Tooltip>
      </Group>
    )
  }

  return (
    <TreeSelect
      label={kind === 'tag' ? 'Add a tag' : 'Add an asset'}
      hideLabel
      placeholder={kind === 'tag' ? 'Add a tag…' : 'Add an asset…'}
      leftSection={<Plus size={16} aria-hidden="true" />}
      tree={tree}
      noun={kind === 'tag' ? 'tags' : 'assets'}
      value={null}
      width="target"
      onAction={(picked, search) => setCustom({ category: picked.slice(CUSTOM.length), text: search })}
      onChange={(picked) => {
        if (!picked) return
        const [category, value] = picked.split(SEPARATOR)
        onAdd({ id: newId(kind === 'tag' ? 't' : 'a'), category, value })
      }}
    />
  )
}

/** A task: name, then its date (when not the assignment's day), time, recurrence and reminders. Opens the task form. */
function TaskRow({ task, day, onOpen }: { task: AttachedTask; day: number; onOpen?: () => void }) {
  const when = [task.day !== day && formatHeader(task.day), task.start === undefined ? 'All day' : formatTime(task.start)].filter(Boolean).join(' · ')
  const reminders = task.reminders?.length ?? 0
  const content = (
    <>
      <span className={classes.taskTitle}>{task.title}</span>
      <span className={classes.taskMeta}>
        <span className="tabular">{when}</span>
        {task.recurrence && <span className={classes.taskMetaItem}><Repeat size={12} aria-hidden="true" />{task.recurrence}</span>}
        {reminders > 0 && <span className={classes.taskMetaItem}><Bell size={12} aria-hidden="true" />{plural(reminders, 'reminder')}</span>}
      </span>
    </>
  )
  return onOpen
    ? <UnstyledButton className={classes.taskRow} onClick={onOpen} aria-label={`Edit task: ${task.title}`}>{content}</UnstyledButton>
    : <div className={classes.taskRow}>{content}</div>
}

/** The note as text: in the Details tab and on a locked assignment */
export function NoteText({ text }: { text: string }) {
  return <Text size="sm" className={classes.noteCard}>{text.trim()}</Text>
}

/** One note per assignment: a plain textarea that saves when you leave it */
function NoteField({ value, placeholder = 'Add a note for this assignment…', onSave }: { value: string; placeholder?: string; onSave: (note: string) => void }) {
  const [text, setText] = useState(value)
  return (
    <Textarea
      aria-label="Note"
      data-note
      placeholder={placeholder}
      autosize
      minRows={2}
      maxRows={8}
      value={text}
      onChange={(event) => setText(event.currentTarget.value)}
      onBlur={() => { if (text.trim() !== value.trim()) onSave(text.trim()) }}
    />
  )
}

/** A short line above the sections, e.g. why an empty day has no tags or assets */
export function AttachmentsHint({ children }: { children: ReactNode }) {
  return <Text size="sm" c="dimmed" className={classes.attachHint}>{children}</Text>
}
