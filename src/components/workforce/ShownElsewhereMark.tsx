import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Chip } from '../schedule/data'
import classes from './Workforce.module.css'

/**
 * The cell shows an assignment that belongs to another day (Show on next / previous day in the panel's ⋯ menu): a small
 * arrow in its bottom-left corner, pointing towards the day it belongs to.
 */
export function ShownElsewhereMark({ chip }: { chip: Chip | null | undefined }) {
  const offset = chip?.displayOffset
  if (!offset) return null
  const Icon = offset > 0 ? ArrowLeft : ArrowRight
  return (
    <span className={classes.shownMark} aria-hidden="true">
      <Icon size={11} strokeWidth={2.75} />
    </span>
  )
}
