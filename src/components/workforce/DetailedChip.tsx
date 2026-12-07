import { ArrowUpRight, Bell, Clock3, Lock } from 'lucide-react'
import { chipParts, formatHours, type Chip } from '../schedule/data'
import { SHOW_TAG_LABELS } from '../../tokens/workforce'
import { remindersOf } from './attachments'
import classes from './Workforce.module.css'

function Tags({ overtime, outOfUnit, branch, locked, reminder = false }: { overtime: boolean; outOfUnit: boolean; branch?: string; locked?: boolean; reminder?: boolean }) {
  const bell = reminder && <span className={classes.partTag}><Bell size={12} strokeWidth={2} /></span>
  if (locked) return <span className={classes.partTags}><span className={classes.partTag}><Lock size={12} strokeWidth={2} /></span>{bell}</span>
  if (branch) return <span className={classes.partTags}><span className={classes.partTag}><ArrowUpRight size={12} strokeWidth={2} /></span>{bell}</span>
  if (!overtime && !outOfUnit && !reminder) return null
  return (
    <span className={classes.partTags}>
      {outOfUnit && <span className={classes.partTag}><ArrowUpRight size={12} strokeWidth={2} />{SHOW_TAG_LABELS && <span className={classes.partTagText}>OU</span>}</span>}
      {overtime && <span className={classes.partTag}><Clock3 size={12} strokeWidth={2} />{SHOW_TAG_LABELS && <span className={classes.partTagText}>OT</span>}</span>}
      {bell}
    </span>
  )
}

/**
 * A cell in the Detailed view: each assignment with its activity name and times, as in the calendar.
 * Overtime is a part of its own (red, OT tag), never a diagonal. One part has two lines; two or more stack
 * as one-line containers. Reminders (on any segment) add one bell to the first part's tags. Out of branch is muted, with an arrow; locked is muted with a lock. Not interactive: the grid cell is the click and focus target.
 */
export default function DetailedChip({ chip }: { chip: Chip }) {
  const parts = chipParts(chip)
  const reminder = remindersOf(chip).length > 0
  return (
    <span className={classes.detailed} data-stacked={parts.length > 1 || undefined} aria-hidden="true">
      {parts.map((part, index) => (
        <span
          className={classes.part}
          data-kind={part.kind}
          data-out-of-unit={(chip.outOfUnit && !chip.branch && !chip.locked) || undefined}
          data-branch={chip.branch || chip.locked ? '' : undefined}
          data-cancelled={part.cancelled || undefined}
          key={index}
        >
          <span className={classes.partTitle}>{part.title}</span>
          <span className={classes.partCode}>{part.code}</span>
          <span className={`${classes.partTime} tabular`}>{formatHours(part.start, part.end)}</span>
          <span className={`${classes.partTimeShort} tabular`}>{formatHours(part.start, part.end, true)}</span>
          {chip.branch || chip.locked
            ? index === 0 && <Tags overtime={false} outOfUnit={false} branch={chip.branch} locked={!!chip.locked} reminder={reminder} />
            : <Tags overtime={part.overtime} outOfUnit={!!chip.outOfUnit && index === 0} reminder={reminder && index === 0} />}
        </span>
      ))}
    </span>
  )
}
