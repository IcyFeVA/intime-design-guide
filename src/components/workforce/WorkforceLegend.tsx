import { ActionIcon, Popover, Text, Tooltip } from '@mantine/core'
import { BookOpen, TriangleAlert } from 'lucide-react'
import ShiftChip from '../schedule/ShiftChip'
import { MOCK_TODAY, type Chip } from '../schedule/data'
import { SHOW_TAG_LABELS, legendItems, viewDensities, type LegendKey, type ViewDensity } from '../../tokens/workforce'
import type { OpenShift, WorkforceSegment } from './data'
import DetailedChip from './DetailedChip'
import OpenShiftChip from './OpenShiftChip'
import StackedChip from './StackedChip'
import { WithAttachmentMark } from './AttachmentMark'
import DayNoteChip from './DayNoteChip'
import { ShownElsewhereMark } from './ShownElsewhereMark'
import { noAttachments } from './attachments'
import { withTimes } from './employee/withTimes'
import classes from './Workforce.module.css'

const chips: Partial<Record<LegendKey, Chip>> = {
  scheduled: { segments: [{ code: 'PatD' }] },
  several: { segments: [{ code: 'C-AM' }, { code: 'PatD', start: 12 }] },
  overtime: { segments: [{ code: 'ExP', overtime: 'full' }] },
  partialOvertime: { segments: [{ code: 'PatS', end: 20 }, { code: 'PatS', start: 20, overtime: 'full' }] },
  leave: { segments: [{ code: 'Sick' }] },
  partialLeave: { segments: [{ code: 'PatD', start: 8, end: 16 }, { code: 'Sick', start: 13, end: 16 }] },
  outOfUnit: { segments: [{ code: 'PatD' }], outOfUnit: true, unit: 'Special Ops' },
  outOfBranch: { segments: [{ code: 'PatD' }], branch: '84th Precinct - Brooklyn' },
  locked: { segments: [{ code: 'Court' }], locked: 'Kings County Court' },
  warning: { segments: [{ code: 'PatD' }] },
  attachments: { segments: [{ code: 'PatD' }] },
}

const withReminder: Chip = { segments: [{ code: 'PatD', reminder: { when: '15 minutes before', ackRequired: false, escalation: null } } as WorkforceSegment] }

const dayNote = { ...noAttachments, note: 'Can be called in after 14:00' }

const openShift = (status: OpenShift['status']): OpenShift => ({
  id: status, day: MOCK_TODAY, watch: 'swing', code: 'PatS', start: 12, end: 22, status, needed: 1, location: 'Sector B',
})

/** The real cell for a legend row, as the current view density draws it (Full layout). */
function Specimen({ item, view, times = false }: { item: LegendKey; view: ViewDensity; times?: boolean }) {
  if (item === 'open' || item === 'live') {
    return <OpenShiftChip shift={openShift(item)} density={view === 'compact' ? 'comfortable' : view} />
  }
  if (item === 'warning') {
    return (
      <span className={classes.legendWarning}>
        <Specimen item="scheduled" view={view} times={times} />
        <TriangleAlert size={16} strokeWidth={2} className={classes.warnMark} aria-hidden="true" />
      </span>
    )
  }
  if (item === 'dayNote') {
    return <DayNoteChip held={dayNote} cells={view === 'compact' ? 'codes' : view} density="comfortable" />
  }
  if (item === 'attachments') {
    return (
      <span className={classes.legendWarning}>
        <WithAttachmentMark attached><Specimen item="scheduled" view={view} times={times} /></WithAttachmentMark>
      </span>
    )
  }
  if (item === 'shownElsewhere') {
    return (
      <span className={classes.legendWarning}>
        <Specimen item="scheduled" view={view} times={times} />
        <ShownElsewhereMark chip={{ segments: [], displayOffset: 1 }} />
      </span>
    )
  }
  if (item === 'reminder') {
    if (view === 'stacked') return <span className={classes.legendWarning}><WithAttachmentMark attached><StackedChip chip={withReminder} /></WithAttachmentMark></span>
    if (view === 'detailed') return <DetailedChip chip={withReminder} />
    return <ShiftChip chip={times ? withTimes(withReminder) : withReminder} interactive={false} tagLabels={SHOW_TAG_LABELS} reminder />
  }
  const chip = chips[item]!
  if (view === 'detailed') return <DetailedChip chip={chip} />
  if (view === 'stacked') return <StackedChip chip={chip} />
  return <ShiftChip chip={times ? withTimes(chip) : chip} interactive={false} tagLabels={SHOW_TAG_LABELS} />
}

/**
 * Legend button for the title row: a popover that explains each kind of cell, drawn in the current view density.
 */
export default function WorkforceLegend({ view, position = 'bottom-end', omit, times = false }: {
  view: ViewDensity
  position?: 'bottom-end' | 'bottom-start'
  /** Rows a view can't show: Activity View's `ACTIVITY_LEGEND_OMIT`, Employee View's `EMPLOYEE_LEGEND_OMIT` */
  omit?: LegendKey[]
  /** Compact cells show codes with their times ("PatD 07–17"), as in Employee View */
  times?: boolean
}) {
  const label = viewDensities.find((item) => item.key === view)?.label
  return (
    <Popover
      position={position}
      offset={6}
      width={440}
      shadow="md"
      trapFocus
      returnFocus
      middlewares={{ flip: true, shift: true, size: { padding: 16 } }}
    >
      <Popover.Target>
        <Tooltip label="Legend">
          <ActionIcon variant="default" size={36} aria-label="Legend" aria-haspopup="dialog">
            <BookOpen size={18} />
          </ActionIcon>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown p={0} className={classes.legendDropdown} aria-labelledby="workforce-legend-title" tabIndex={-1}>
        <div className={classes.alertsHeader}>
          <Text id="workforce-legend-title" fw={600}>Legend</Text>
          <Text size="sm" c="dimmed">Cells as the {label} view shows them</Text>
        </div>
        <dl className={`${classes.legendList}${times ? ` ${classes.oneLine}` : ''}`} data-view={view} data-times={times || undefined}>
          {legendItems.filter((item) => !omit?.includes(item.key)).map((item) => (
            <div className={classes.legendRow} key={item.key}>
              <dt className={classes.legendSpecimen}><Specimen item={item.key} view={view} times={times} /></dt>
              <dd className={classes.legendText}>
                <Text size="sm" fw={600}>{item.label}</Text>
                <Text size="xs" c="dimmed">{item.meaning}</Text>
              </dd>
            </div>
          ))}
        </dl>
      </Popover.Dropdown>
    </Popover>
  )
}
