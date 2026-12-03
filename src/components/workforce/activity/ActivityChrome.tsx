import type { ComponentProps, Dispatch, SetStateAction } from 'react'
import { Button } from '@mantine/core'
import { ChevronDown } from 'lucide-react'
import { PickerMenu, RangeStepper, ToolbarDivider } from '../../schedule/ScheduleChrome'
import { workforceRanges, type WorkforceRange } from '../../../tokens/workforce'
import { StatusButtons } from '../WorkforceChrome'
import { TreeSelect } from '../panel/TreeSelect'
import { activityFilterTree, filterLabel } from './activities'
import workforce from '../Workforce.module.css'

/**
 * What the grid shows: the panel's Activity tree under All. A folder shows every activity in it, an activity just itself.
 */
export function ActivityPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const label = filterLabel(value)
  return (
    <TreeSelect
      label="Activity"
      noun="activities"
      tree={activityFilterTree}
      value={value}
      onChange={(next) => next && onChange(next)}
      width={300}
      target={({ toggle }) => (
        <Button variant="default" size="sm" fw={400} rightSection={<ChevronDown size={16} aria-hidden="true" />} aria-label={`Activity: ${label}`} onClick={toggle}>
          {label}
        </Button>
      )}
    />
  )
}

/** Activity View's toolbar: dates, range and activity, then Understaffed (empty places it needs), Approvals, Posts and Mandate */
export function ActivityToolbar({ range, onRange, days, anchor, onAnchorChange, activity, onActivity, ...status }: Omit<ComponentProps<typeof StatusButtons>, 'underAlerts' | 'unit'> & {
  range: WorkforceRange
  onRange: (range: WorkforceRange) => void
  days: number[]
  anchor: number
  onAnchorChange: Dispatch<SetStateAction<number>>
  activity: string
  onActivity: (key: string) => void
}) {
  return (
    <div className={workforce.toolbar}>
      <RangeStepper range={range} days={days} anchor={anchor} onAnchorChange={onAnchorChange} />
      <PickerMenu label="Range" value={range} options={workforceRanges.map(({ key, label }) => ({ key, label }))} onChange={onRange} />
      <ToolbarDivider />
      <ActivityPicker value={activity} onChange={onActivity} />
      <StatusButtons {...status} unit={filterLabel(activity)} />
    </div>
  )
}
