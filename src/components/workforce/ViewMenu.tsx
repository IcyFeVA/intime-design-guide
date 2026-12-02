import { useState } from 'react'
import { Badge, Button, Menu, Text } from '@mantine/core'
import { ArrowUpDown, BookOpen, Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, SlidersHorizontal } from 'lucide-react'
import { viewDensities, type ViewDensity } from '../../tokens/workforce'
import WorkforceLegend from './WorkforceLegend'

/**
 * The title row's View menu: Sort, Collapse all (when given), Density and Legend.
 * Legend opens its popover below the View button.
 */
export function ViewMenu({ density, onDensity, onSort, allCollapsed = false, onCollapseAll, position = 'bottom-end' }: {
  density: ViewDensity
  onDensity: (density: ViewDensity) => void
  /** Adds Sort… */
  onSort?: () => void
  allCollapsed?: boolean
  /** Adds Collapse all / Expand all */
  onCollapseAll?: (collapse: boolean) => void
  position?: 'bottom-end' | 'bottom-start'
}) {
  const [legendOpen, setLegendOpen] = useState(false)
  const current = viewDensities.find((item) => item.key === density)!
  const menu = (
    <Menu position={position} offset={6} width={300}>
      <Menu.Target>
        <Button
          variant="default"
          size="sm"
          fw={400}
          leftSection={<SlidersHorizontal size={16} aria-hidden="true" />}
          rightSection={<ChevronDown size={16} aria-hidden="true" />}
          aria-label={`View: ${current.label}`}
        >
          View
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {(onSort || onCollapseAll) && (
          <>
            <Menu.Label>Rows</Menu.Label>
            {onSort && <Menu.Item leftSection={<ArrowUpDown size={16} aria-hidden="true" />} onClick={onSort}>Sort…</Menu.Item>}
            {onCollapseAll && (
              <Menu.Item
                leftSection={allCollapsed ? <ChevronsUpDown size={16} aria-hidden="true" /> : <ChevronsDownUp size={16} aria-hidden="true" />}
                onClick={() => onCollapseAll(!allCollapsed)}
              >
                {allCollapsed ? 'Expand all' : 'Collapse all'}
              </Menu.Item>
            )}
            <Menu.Divider />
          </>
        )}
        <Menu.Label>Density</Menu.Label>
        {viewDensities.map((item) => (
          <Menu.Item
            key={item.key}
            disabled={!item.available}
            onClick={() => onDensity(item.key)}
            rightSection={item.key === density
              ? <Check size={14} aria-hidden="true" />
              : !item.available && <Badge size="xs" variant="light" color="gray">Coming soon</Badge>}
          >
            <Text size="sm">{item.label}</Text>
            <Text size="xs" c="dimmed">{item.description}</Text>
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item leftSection={<BookOpen size={16} aria-hidden="true" />} onClick={() => setLegendOpen(true)}>Legend</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
  return <WorkforceLegend view={density} target={menu} opened={legendOpen} onChange={setLegendOpen} position={position} />
}
