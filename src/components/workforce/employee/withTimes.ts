import { formatHours, segmentHours, type Chip } from '../../schedule/data'

/** Codes with their times ("PatD 06–16"), as there is room for them (Compact). All-day leave keeps just its code. */
export const withTimes = (chip: Chip): Chip => ({
  ...chip,
  segments: chip.segments.map((segment) => {
    const { start, end } = segmentHours(segment)
    return end - start >= 24 ? segment : { ...segment, label: `${segment.label ?? segment.code} ${formatHours(start, end, true)}` }
  }),
})
