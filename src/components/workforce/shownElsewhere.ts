import { formatHeader, type Chip } from '../schedule/data'

/** For a cell's label: ". Belongs to Mon, Jun 1" when it shows on another day than its own (`day` is where it shows) */
export const shownElsewhereLabel = (chip: Chip | null | undefined, day: number) =>
  (chip?.displayOffset ? `. Belongs to ${formatHeader(day - chip.displayOffset)}, shown here` : '')
