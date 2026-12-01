import { ListChecks, StickyNote } from 'lucide-react'
import type { ChipDensity } from '../schedule/ShiftChip'
import type { CellView } from '../../tokens/workforce'
import { formatTime } from '../calendar/events'
import type { Attachments } from './attachments'
import { AttachmentMark } from './AttachmentMark'
import classes from './Workforce.module.css'

/** The first task's title, else the note: what the cell reads */
const headline = (held: Attachments) => held.tasks[0]?.title ?? held.note.trim()

/**
 * A day with no assignment that holds tasks or a note (proposal). It takes the muted look of a court date or an
 * out of branch cell (it isn't an assignment of this unit and doesn't count in staffing) with the attachments
 * corner. Instead of a code it shows what's attached: an icon (tasks, note) and, where there's room, the first
 * task's title or the note, in regular weight so it doesn't read as an activity. Compact: the icons. Mini and
 * Stacked: the muted cell and its corner. Not interactive: the grid cell carries the click and the label.
 */
export default function DayNoteChip({ held, cells, density }: { held: Attachments; cells: CellView; density: ChipDensity }) {
  const tasks = held.tasks.length > 0
  const note = held.note.trim().length > 0
  const icons = (
    <span className={classes.dayNoteIcons}>
      {tasks && <ListChecks size={density === 'compact' ? 13 : 14} strokeWidth={2} />}
      {note && (!tasks || density === 'compact') && <StickyNote size={density === 'compact' ? 13 : 14} strokeWidth={2} />}
    </span>
  )

  if (cells === 'stacked') {
    return (
      <span className={classes.attached} aria-hidden="true">
        <span className={classes.dayNote} data-view="stacked" />
        <AttachmentMark />
      </span>
    )
  }

  if (cells === 'detailed') {
    // Like a shift's name and times: the first task, then its time and what else is there. A note alone wraps to two lines.
    const first = held.tasks[0]
    const others = held.tasks.length - 1
    const meta = first && [
      first.start === undefined ? 'All day' : formatTime(first.start),
      others > 0 && `+${others} task${others === 1 ? '' : 's'}`,
      note && '+ note',
    ].filter(Boolean).join(' · ')
    return (
      <span className={classes.attached} aria-hidden="true">
        <span className={classes.dayNote} data-view="detailed">
          <span className={classes.dayNoteLine}>
            {icons}
            <span className={classes.dayNoteText} data-wrap={!first || undefined}>{headline(held)}</span>
          </span>
          {meta && <span className={`${classes.dayNoteMeta} tabular`}>{meta}</span>}
        </span>
        <AttachmentMark />
      </span>
    )
  }

  return (
    <span className={classes.attached} aria-hidden="true">
      <span className={classes.dayNote} data-density={density}>
        {density === 'comfortable' && <>{icons}<span className={classes.dayNoteText}>{headline(held)}</span></>}
        {density === 'compact' && icons}
      </span>
      <AttachmentMark />
    </span>
  )
}
