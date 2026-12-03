import type { Dispatch, ReactNode, Ref, SetStateAction } from 'react'
import { ActionIcon, Badge, Button, Group, Menu, Text, Tooltip } from '@mantine/core'
import {
  ArrowUpDown, Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, Inbox, Megaphone, PanelRightClose, PanelRightOpen, Rows3, Search, Undo2, UserRoundPlus,
} from 'lucide-react'
import { PickerMenu, RangeStepper, ToolbarDivider } from '../schedule/ScheduleChrome'
import {
  DEFAULT_HEADER_LAYOUT, DEFAULT_VIEW_DENSITY, viewDensities, workforceRanges, type HeaderLayout, type LegendKey, type ViewDensity, type WorkforceRange,
} from '../../tokens/workforce'
import { findUnit, postedShifts, savedFilters } from './data'
import { watchAlerts, type UnderAlert } from './model'
import CoverageAlerts, { type CoverageAlert } from './CoverageAlerts'
import WorkforceLegend from './WorkforceLegend'
import UnitPicker from './UnitPicker'
import { ViewMenu } from './ViewMenu'
import classes from './Workforce.module.css'

/** View density: Compact (the default), Detailed and Stacked. */
export function DensityMenu({ value, onChange }: { value: ViewDensity; onChange: (value: ViewDensity) => void }) {
  const current = viewDensities.find((item) => item.key === value)!
  return (
    <Menu position="bottom-end" offset={6} width={280}>
      <Menu.Target>
        <ActionIcon variant="default" size={36} aria-label={`View density: ${current.label}`}><Rows3 size={18} /></ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>View density</Menu.Label>
        {viewDensities.map((item) => (
          <Menu.Item
            key={item.key}
            disabled={!item.available}
            onClick={() => onChange(item.key)}
            rightSection={item.key === value
              ? <Check size={14} aria-hidden="true" />
              : !item.available && <Badge size="xs" variant="light" color="gray">Coming soon</Badge>}
          >
            <Text size="sm">{item.label}</Text>
            <Text size="xs" c="dimmed">{item.description}</Text>
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

/** Saved employee filters. Visual only for now: All employees stays selected and the others show a preview hint. */
function SavedFiltersMenu({ onPreview }: { onPreview: (action: string) => void }) {
  const [all, ...saved] = savedFilters
  const item = (filter: (typeof savedFilters)[number]) => {
    const checked = filter.key === all.key
    return (
      <Menu.Item
        key={filter.key}
        onClick={() => !checked && onPreview(`Saved filter: ${filter.label}`)}
        leftSection={<span className={classes.savedDot} data-checked={checked || undefined} aria-hidden="true" />}
        rightSection={<Text size="sm" c="dimmed" className="tabular">{filter.count}</Text>}
        classNames={{ item: classes.savedItem }}
      >
        <Text size="sm">{filter.label}</Text>
        {filter.description && <Text size="xs" c="dimmed">{filter.description}</Text>}
      </Menu.Item>
    )
  }
  return (
    <Menu position="bottom-start" offset={4} width={300}>
      <Menu.Target>
        <Button
          variant="default"
          size="sm"
          fw={400}
          rightSection={<ChevronDown size={16} aria-hidden="true" />}
          aria-label={`Employees: ${all.label}`}
        >
          {all.label}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Saved filters</Menu.Label>
        {item(all)}
        <Menu.Divider />
        {saved.map(item)}
        <Menu.Divider />
        <Text size="xs" c="dimmed" px="sm" py={6}>Filters are managed in Employee Settings. Coverage counts always include the full unit.</Text>
      </Menu.Dropdown>
    </Menu>
  )
}

/** Count badge inside a toolbar button */
const Count = ({ value, color = 'gray' }: { value: number; color?: string }) => (
  <Badge size="sm" circle variant={color === 'red' ? 'filled' : 'light'} color={color} className="tabular">{value}</Badge>
)

interface StatusButtonsProps {
  /** Watch-days below target in the range. Missing (and no `alerts`): no Understaffed button (Employee View). */
  underAlerts?: UnderAlert[]
  /** Other alerts for the Understaffed button, instead of `underAlerts` (Activity View's locations) */
  alerts?: { items: CoverageAlert[]; description: string }
  /** The unit, for the coverage alerts */
  unit?: string
  /** Requests waiting for a decision, shown on the Approvals button */
  approvals: number
  /** Tooltip on the Approvals button, e.g. whose requests it counts (Employee View) */
  approvalsTooltip?: string
  /** Opens Approvals on top of the schedule */
  onApprovals: () => void
  /** The Approvals button, to give it focus back when Approvals closes */
  approvalsRef?: Ref<HTMLButtonElement>
  /** A control that is not built yet was used */
  onPreview: (action: string) => void
  /** `current` shows Approvals and Posts as icon and count; `old` labels them (demo-bar Header switch) */
  layout?: HeaderLayout
}

/** Understaffed (with `underAlerts`), Approvals, Posts and Mandate: the right end of the toolbar in Work Scheduling and Employee View. */
export function StatusButtons({ underAlerts, alerts, unit, approvals, approvalsTooltip, onApprovals, approvalsRef, onPreview, layout = DEFAULT_HEADER_LAYOUT }: StatusButtonsProps) {
  const labelled = (label: string, Icon: typeof Search, count?: ReactNode, onClick = () => onPreview(label), ref?: Ref<HTMLButtonElement>) => (
    <Button
      ref={ref}
      variant="default"
      size="sm"
      fw={400}
      aria-label={label}
      leftSection={<Icon size={16} aria-hidden="true" />}
      rightSection={count}
      onClick={onClick}
      classNames={{ label: classes.collapsibleLabel, section: classes.collapsibleSection }}
    >
      {label}
    </Button>
  )
  const understaffed = alerts
    ? <CoverageAlerts alerts={alerts.items} description={alerts.description} unit={unit ?? ''} onPreview={onPreview} />
    : underAlerts && <CoverageAlerts alerts={watchAlerts(underAlerts)} unit={unit ?? ''} onPreview={onPreview} />
  // The icon and its count, with the name in a tooltip
  const counted = (label: string, Icon: typeof Search, count: number, color?: string, onClick = () => onPreview(label), ref?: Ref<HTMLButtonElement>, tooltip = label) => (
    <Tooltip label={tooltip}>
      <Button
        ref={ref}
        variant="default"
        size="sm"
        fw={400}
        px={10}
        aria-label={count ? `${label}: ${count}` : label}
        leftSection={<Icon size={16} aria-hidden="true" />}
        onClick={onClick}
        classNames={{ section: classes.countedSection }}
      >
        {count > 0 && <Count value={count} color={color} />}
      </Button>
    </Tooltip>
  )
  if (layout === 'current') return (
    <>
      <div className={classes.spacer} />
      {understaffed}
      {counted('Approvals', Inbox, approvals, 'red', onApprovals, approvalsRef, approvalsTooltip)}
      {counted('Posts', Megaphone, postedShifts.length)}
      {labelled('Mandate', UserRoundPlus)}
    </>
  )
  const approvalsButton = labelled('Approvals', Inbox, approvals > 0 ? <Count value={approvals} color="red" /> : undefined, onApprovals, approvalsRef)
  return (
    <>
      <div className={classes.spacer} />
      {understaffed}
      {approvalsTooltip
        ? <Tooltip label={approvalsTooltip}>{approvalsButton}</Tooltip>
        : approvalsButton}
      {labelled('Posts', Megaphone, <Count value={postedShifts.length} />)}
      {labelled('Mandate', UserRoundPlus)}
    </>
  )
}

/** Filters and status buttons: the frame's toolbar row in Work Scheduling. */
export function WorkforceToolbar({
  range, onRange, days, anchor, onAnchorChange, team, onTeam, ...status
}: Omit<StatusButtonsProps, 'unit'> & {
  range: WorkforceRange
  onRange: (range: WorkforceRange) => void
  days: number[]
  anchor: number
  onAnchorChange: Dispatch<SetStateAction<number>>
  team: string
  onTeam: (team: string) => void
}) {
  return (
    <div className={classes.toolbar}>
      <RangeStepper range={range} days={days} anchor={anchor} onAnchorChange={onAnchorChange} />
      <PickerMenu label="Range" value={range} options={workforceRanges.map(({ key, label }) => ({ key, label }))} onChange={onRange} />
      <ToolbarDivider />
      <UnitPicker value={team} onChange={onTeam} />
      <SavedFiltersMenu onPreview={status.onPreview} />
      <StatusButtons {...status} unit={findUnit(team)?.label ?? ''} />
    </div>
  )
}

/**
 * Undo, the View menu (Sort and Collapse all where the view has them, then Density), Legend and the panel toggle:
 * the right side of the title row, the same in all three views. `old` (demo-bar Header switch) shows each one as an icon.
 */
export function WorkforceViewActions({
  density = DEFAULT_VIEW_DENSITY, onDensity, panelOpen, onTogglePanel, onSort, allCollapsed = false, onCollapseAll, onUndo, layout = DEFAULT_HEADER_LAYOUT, legendOmit, legendTimes,
}: {
  /** Missing (with `onDensity`): no View menu */
  density?: ViewDensity
  onDensity?: (density: ViewDensity) => void
  panelOpen: boolean
  onTogglePanel: () => void
  /** Missing: no Sort button */
  onSort?: () => void
  /** Every watch is collapsed: the toggle offers Expand all */
  allCollapsed?: boolean
  /** true collapses every watch and its staffing rows, false expands them all. Missing: no Collapse all button. */
  onCollapseAll?: (collapse: boolean) => void
  /** Reverts the last saved change. Missing: nothing to undo, the button is disabled. */
  onUndo?: () => void
  /** Demo-bar Header switch */
  layout?: HeaderLayout
  /** Legend rows this view can't show */
  legendOmit?: LegendKey[]
  /** Legend's Compact cells show codes with times, as Employee View does */
  legendTimes?: boolean
}) {
  const icon = (label: string, Icon: typeof Search, onClick: () => void, disabled = false) => (
    <Tooltip label={label}>
      <ActionIcon variant="default" size={36} aria-label={label} onClick={onClick} disabled={disabled}><Icon size={18} /></ActionIcon>
    </Tooltip>
  )
  const undo = icon(onUndo ? 'Undo' : 'Nothing to undo', Undo2, () => onUndo?.(), !onUndo)
  const panel = (
    <Tooltip label={panelOpen ? 'Close details panel' : 'Open details panel'}>
      <ActionIcon variant={panelOpen ? 'light' : 'default'} color={panelOpen ? 'intime' : undefined} size={36} aria-label="Details panel" aria-pressed={panelOpen} onClick={onTogglePanel}>
        {panelOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
      </ActionIcon>
    </Tooltip>
  )
  if (layout === 'current') return (
    <Group gap={8} wrap="nowrap">
      {undo}
      {onDensity && <ViewMenu density={density} onDensity={onDensity} onSort={onSort} allCollapsed={allCollapsed} onCollapseAll={onCollapseAll} />}
      <WorkforceLegend view={density} omit={legendOmit} times={legendTimes} />
      <ToolbarDivider />
      {panel}
    </Group>
  )
  return (
    <Group gap={8} wrap="nowrap">
      {onSort && icon('Sort', ArrowUpDown, onSort)}
      {onCollapseAll && (allCollapsed
        ? icon('Expand all', ChevronsUpDown, () => onCollapseAll(false))
        : icon('Collapse all', ChevronsDownUp, () => onCollapseAll(true)))}
      {onDensity && <DensityMenu value={density} onChange={onDensity} />}
      {icon(onUndo ? 'Undo' : 'Nothing to undo', Undo2, () => onUndo?.(), !onUndo)}
      <WorkforceLegend view={density} omit={legendOmit} times={legendTimes} />
      <ActionIcon variant={panelOpen ? 'light' : 'default'} color={panelOpen ? 'intime' : undefined} size={36} aria-label="Details panel" aria-pressed={panelOpen} onClick={onTogglePanel}>
        {panelOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
      </ActionIcon>
    </Group>
  )
}
