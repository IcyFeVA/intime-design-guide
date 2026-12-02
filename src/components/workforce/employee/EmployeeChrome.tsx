import { useEffect, useState } from 'react'
import { ActionIcon, Button, Combobox, Group, ScrollArea, Text, useCombobox } from '@mantine/core'
import { CalendarDays, Check, ChevronLeft, ChevronRight, ChevronsUpDown, Search } from 'lucide-react'
import { PeriodPicker } from '../../date-picker/DatePickers'
import { ToolbarDivider } from '../../schedule/ScheduleChrome'
import { MOCK_TODAY } from '../../schedule/data'
import { StatusButtons } from '../WorkforceChrome'
import { rankLabels, shortName, type Watch } from '../data'
import { firstDayOf, monthOf, monthSpan } from './months'
import type { MonthWindow } from './useMonthWindow'
import wf from '../Workforce.module.css'
import classes from './EmployeeChrome.module.css'

/**
 * Employee picker: search, then everyone by watch with their rank. A Mantine Combobox, so arrows, Enter and Escape work.
 * Opens with the current person highlighted.
 */
export function EmployeePicker({ watches, value, onChange }: { watches: Watch[]; value: string; onChange: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const combobox = useCombobox({
    onDropdownClose: () => { combobox.resetSelectedOption(); setSearch('') },
    onDropdownOpen: () => combobox.focusSearchInput(),
  })
  const { dropdownOpened } = combobox
  useEffect(() => {
    if (!dropdownOpened) return
    const frame = requestAnimationFrame(() => combobox.selectActiveOption())
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list opens
  }, [dropdownOpened])

  const query = search.trim().toLowerCase()
  const groups = watches
    .map((watch) => ({
      watch,
      members: watch.members.filter((member) => !query || `${member.first} ${member.last} ${rankLabels[member.rank]}`.toLowerCase().includes(query)),
    }))
    .filter((group) => group.members.length)

  // While searching, highlight the first match so Enter picks it
  useEffect(() => {
    if (!query) return
    const frame = requestAnimationFrame(() => combobox.selectFirstOption())
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the search changes
  }, [query])

  const current = watches.flatMap((watch) => watch.members).find((member) => member.id === value)
  return (
    <Combobox
      store={combobox}
      width={300}
      position="bottom-start"
      offset={4}
      classNames={{ groupLabel: wf.unitGroupLabel, group: wf.unitGroup }}
      onOptionSubmit={(id) => {
        onChange(id)
        combobox.closeDropdown()
      }}
    >
      <Combobox.Target targetType="button">
        <Button
          variant="default"
          size="sm"
          className={classes.picker}
          justify="space-between"
          rightSection={<ChevronsUpDown size={16} aria-hidden="true" />}
          aria-label={`Employee: ${current ? shortName(current) : 'none'}`}
          onClick={() => combobox.toggleDropdown()}
        >
          {current ? shortName(current) : 'Choose an employee'}
        </Button>
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Search
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder="Search employees…"
          aria-label="Search employees"
          leftSection={<Search size={16} aria-hidden="true" />}
        />
        <Combobox.Options>
          <ScrollArea.Autosize mah={360} type="scroll">
            {groups.length === 0 ? (
              <Combobox.Empty>No employees match “{search.trim()}”</Combobox.Empty>
            ) : groups.map(({ watch, members }) => (
              <Combobox.Group key={watch.id} label={watch.title}>
                {members.map((member) => (
                  <Combobox.Option key={member.id} value={member.id} active={member.id === value}>
                    <Group gap={8} wrap="nowrap">
                      <span className={classes.check}>{member.id === value && <Check size={14} aria-hidden="true" />}</span>
                      <Text size="sm" span className={classes.name}>{shortName(member)}</Text>
                      <Text size="xs" span className={wf.unitMeta}>{rankLabels[member.rank]}</Text>
                    </Group>
                  </Combobox.Option>
                ))}
              </Combobox.Group>
            ))}
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  )
}

/** Employee View's toolbar: month stepper, the employee, then Approvals, Posts and Mandate. */
export function EmployeeToolbar({ window: win, watches, employee, onEmployee, ...status }: Parameters<typeof StatusButtons>[0] & {
  window: MonthWindow
  watches: Watch[]
  employee: string
  onEmployee: (id: string) => void
}) {
  const { first, last } = win.visible
  return (
    <div className={wf.toolbar}>
      <ActionIcon variant="default" size={36} aria-label="Previous month" onClick={() => win.jumpToMonth(first - 1)}><ChevronLeft size={18} /></ActionIcon>
      <PeriodPicker
        mode={{ kind: 'month' }}
        anchor={firstDayOf(first)}
        onChange={(day) => win.jumpToMonth(monthOf(day))}
        target={(
          <Button variant="default" size="sm" fw={400} leftSection={<CalendarDays size={18} aria-hidden="true" />} aria-label={`Months on screen: ${monthSpan(first, last)}. Pick a month`}>
            <span className="tabular">{monthSpan(first, last)}</span>
          </Button>
        )}
      />
      <ActionIcon variant="default" size={36} aria-label="Next month" onClick={() => win.jumpToMonth(first + 1)}><ChevronRight size={18} /></ActionIcon>
      <Button variant="default" size="sm" fw={400} onClick={() => win.showDay(MOCK_TODAY, 'start')}>Today</Button>
      <ToolbarDivider />
      <EmployeePicker watches={watches} value={employee} onChange={onEmployee} />
      <StatusButtons {...status} />
    </div>
  )
}
