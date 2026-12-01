import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { Button, Combobox, Group, ScrollArea, Text } from '@mantine/core'
import { Check, ChevronDown, History, Search } from 'lucide-react'
import { filterUnits, findUnit, recentUnits, type UnitNode } from './data'
import { unitKeyOf, useUnitCombobox } from './useUnitCombobox'
import classes from './Workforce.module.css'

/**
 * A unit list's dropdown: search, recently used units (`withRecent`), then every unit as an indented tree, parents
 * in bold with how many units they hold. Option values are `unit:<key>` and `recent:<key>`; `value` is the current key.
 */
export function UnitDropdown({ combobox, search, setSearch, value, withRecent = true }: ReturnType<typeof useUnitCombobox> & {
  value: string | null
  withRecent?: boolean
}) {
  const query = search.trim().toLowerCase()
  const units = filterUnits(search)
  /** Option values in render order, and the first unit that matches the search (not the parents shown for context) */
  const unitValues = (function flatten(nodes: UnitNode[]): UnitNode[] { return nodes.flatMap((node) => [node, ...flatten(node.children ?? [])]) })(units)
  const firstMatch = (withRecent && !query ? recentUnits.length : 0) + unitValues.findIndex((node) => node.label.toLowerCase().includes(query))

  // While searching, highlight the first match once it's on screen, so Enter picks it
  useEffect(() => {
    if (!query) return
    const frame = requestAnimationFrame(() => combobox.selectOption(Math.max(0, firstMatch)))
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the search changes
  }, [query])

  // Options are numbered in render order so hovering one highlights it, as the arrow keys do
  let index = 0
  const option = (optionValue: string, depth: number, content: ReactNode) => {
    const optionIndex = index++
    const current = !!value && optionValue.endsWith(`:${value}`)
    return (
      <Combobox.Option
        key={optionValue}
        value={optionValue}
        active={current}
        className={classes.unitOption}
        style={{ '--unit-depth': depth } as CSSProperties}
        onMouseEnter={() => combobox.selectOption(optionIndex)}
      >
        <Group gap={8} wrap="nowrap">
          {content}
          {current && <Check size={16} className={classes.unitCheck} aria-hidden="true" />}
        </Group>
      </Combobox.Option>
    )
  }
  const tree = (nodes: UnitNode[], depth: number): ReactNode[] => nodes.flatMap((node) => [
    option(`unit:${node.key}`, depth, (
      <Text size="sm" fw={node.children ? 600 : 400} span>
        {node.label}
        {node.children && <span className={classes.unitMeta}> {findUnit(node.key)?.children?.length}</span>}
      </Text>
    )),
    ...tree(node.children ?? [], depth + 1),
  ])

  return (
    <Combobox.Dropdown>
      <Combobox.Search
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        placeholder="Search units…"
        aria-label="Search units"
        leftSection={<Search size={16} aria-hidden="true" />}
      />
      <Combobox.Options>
        <ScrollArea.Autosize mah={320} type="scroll">
          {withRecent && !search.trim() && (
            <Combobox.Group label="Recently used">
              {recentUnits.map(({ key, parent }) => option(`recent:${key}`, 0, (
                <>
                  <History size={16} strokeWidth={1.75} className={classes.unitMeta} aria-hidden="true" />
                  <Text size="sm" span>
                    {findUnit(key)?.label}
                    {parent && <span className={classes.unitMeta}>&ensp;{parent}</span>}
                  </Text>
                </>
              )))}
            </Combobox.Group>
          )}
          {units.length === 0
            ? <Combobox.Empty>No units match “{search.trim()}”</Combobox.Empty>
            : withRecent ? <Combobox.Group label="All units">{tree(units, 0)}</Combobox.Group> : tree(units, 0)}
        </ScrollArea.Autosize>
      </Combobox.Options>
    </Combobox.Dropdown>
  )
}

/**
 * Unit picker: search, recently used units, then every unit as an indented tree.
 * A Mantine Combobox, so arrows, Enter and Escape work. Picking a unit calls `onChange`; the demo only shows a hint.
 * The panel's Unit field (`panel/UnitSelect`) uses the same list, without Recently used.
 */
export default function UnitPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const unitCombobox = useUnitCombobox()
  const { combobox } = unitCombobox
  const current = findUnit(value)

  return (
    <Combobox
      store={combobox}
      width={300}
      position="bottom-start"
      offset={4}
      classNames={{ groupLabel: classes.unitGroupLabel, group: classes.unitGroup }}
      onOptionSubmit={(submitted) => {
        onChange(unitKeyOf(submitted))
        combobox.closeDropdown()
      }}
    >
      <Combobox.Target targetType="button">
        <Button
          variant="default"
          size="sm"
          fw={400}
          rightSection={<ChevronDown size={16} aria-hidden="true" />}
          aria-label={`Unit: ${current?.label}`}
          onClick={() => combobox.toggleDropdown()}
        >
          {current?.label}
        </Button>
      </Combobox.Target>
      <UnitDropdown {...unitCombobox} value={value} />
    </Combobox>
  )
}
