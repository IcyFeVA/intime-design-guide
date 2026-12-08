import { useEffect, useState } from 'react'
import { ActionIcon, Avatar, Button, Combobox, Group, HoverCard, Menu, ScrollArea, Text, Tooltip, UnstyledButton, useCombobox } from '@mantine/core'
import { Bell, CalendarDays, ChevronDown, ChevronsUpDown, Clock, Crosshair, Search, UserPlus, UserRound } from 'lucide-react'
import { EmployeeDetailsModal } from '../../schedule/ScheduleDetails'
import type { EmployeeProfile } from '../../schedule/profiles'
import { allMembers, rankLabels, shortName, workforceProfile } from '../data'
import { HoursCard, HoursSummaryModal } from './HoursSummary'
import { employeeOptions } from './options'
import { usePanelPeople } from './people'
import classes from '../WorkforcePanel.module.css'

type EmployeeOptions = { group: string; items: { value: string; label: string; disabled?: boolean }[] }[]

/**
 * The person picker: their avatar and name; it opens a list with a search box on top (name or rank, every word),
 * then the people in groups. A Mantine Combobox, so arrows, Enter and Escape work; it opens on the current person.
 */
function EmployeePicker({ value, onChange, readOnly, hint, options, detail, placeholder }: {
  value: string | null
  onChange: (id: string | null) => void
  readOnly: boolean
  hint?: string
  options: EmployeeOptions
  detail?: (id: string) => string | undefined
  placeholder: string
}) {
  const people = usePanelPeople()
  const person = value ? people.member(value) : undefined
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
  // While searching, highlight the first match so Enter picks it
  useEffect(() => {
    if (!query) return
    const frame = requestAnimationFrame(() => combobox.selectFirstOption())
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the search changes
  }, [query])

  const metaOf = (id: string) => {
    if (detail) return detail(id)
    const member = allMembers.find((m) => m.id === id)
    return member && rankLabels[member.rank]
  }
  const words = query.split(/\s+/).filter(Boolean)
  const groups = options
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!words.length) return true
        const member = allMembers.find((m) => m.id === item.value)
        const text = `${item.label} ${member ? `${member.first} ${member.last} ${rankLabels[member.rank]}` : ''}`.toLowerCase()
        return words.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.items.length)

  const name = person ? shortName(person) : null
  return (
    <Combobox
      store={combobox}
      width={320}
      position="bottom-start"
      offset={4}
      onOptionSubmit={(id) => {
        if (id !== value) onChange(id)
        combobox.closeDropdown()
      }}
    >
      <Combobox.Target targetType="button">
        <UnstyledButton
          className={classes.employee}
          data-read-only={readOnly || undefined}
          aria-label={`Employee: ${name ?? 'none'}`}
          aria-description={readOnly ? undefined : hint}
          aria-disabled={readOnly || undefined}
          onClick={() => !readOnly && combobox.toggleDropdown()}
        >
          {person
            ? <Avatar size={30} radius="xl" color="intime" variant="light" alt="">{person.initials}</Avatar>
            : <span className={classes.noEmployee}><UserPlus size={16} strokeWidth={1.75} aria-hidden="true" /></span>}
          <span className={classes.employeeName} data-placeholder={!person || undefined}>{name ?? placeholder}</span>
          {!readOnly && <ChevronsUpDown size={16} className={classes.employeeChevron} aria-hidden="true" />}
        </UnstyledButton>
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
          <ScrollArea.Autosize mah={320} type="scroll">
            {groups.length === 0 ? (
              <Combobox.Empty>Nobody matches “{search.trim()}”</Combobox.Empty>
            ) : groups.map((group) => (
              <Combobox.Group key={group.group} label={group.group}>
                {group.items.map((item) => (
                  <Combobox.Option key={item.value} value={item.value} disabled={item.disabled} active={item.value === value}>
                    <Group gap={8} wrap="nowrap">
                      <Text size="sm" className={classes.employeeOption}>{item.label}</Text>
                      <Text size="xs" c="dimmed" truncate>{metaOf(item.value)}</Text>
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

type Preview = (action: string) => void

/** The person the activity belongs to, with their hours, a jump to their row and a menu of actions. */
export function EmployeeRow({ value, day, onChange, readOnly = false, hint, onPreview, options = employeeOptions, detail, placeholder = 'Select employee' }: {
  value: string | null
  /** The day being edited: Hours shows its period, the one before and after, and its week */
  day: number
  /** Another person was picked: the panel moves the assignment, or gives the open shift, to them */
  onChange: (id: string | null) => void
  /** Nothing to give anyone (an empty day) or set outside scheduling (locked): the picker can't change */
  readOnly?: boolean
  /** What picking someone does, for screen readers */
  hint?: string
  onPreview: Preview
  /** The people to pick from, in groups. Default: everyone, by watch. A disabled person shows but can't be picked. */
  options?: { group: string; items: { value: string; label: string; disabled?: boolean }[] }[]
  /** Dimmed beside each name in the list, e.g. why they can't be picked. Default: their rank. */
  detail?: (id: string) => string | undefined
  placeholder?: string
}) {
  const people = usePanelPeople()
  const person = value ? people.member(value) : undefined
  const [hoursOpen, setHoursOpen] = useState(false)
  const [profile, setProfile] = useState<EmployeeProfile | null>(null)
  const contact = person ? workforceProfile(person.id) : null
  const name = person ? shortName(person) : ''

  return (
    <div className={classes.employeeRow}>
      <EmployeePicker
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        hint={hint}
        options={options}
        detail={detail}
        placeholder={placeholder}
      />
      <HoverCard position="bottom-end" width={340} shadow="md" openDelay={300} closeDelay={150} disabled={!person || hoursOpen}>
        <HoverCard.Target>
          <Button
            variant="default"
            size="xs"
            h={32}
            leftSection={<Clock size={14} aria-hidden="true" />}
            onClick={() => setHoursOpen(true)}
            disabled={!person}
            aria-haspopup="dialog"
            aria-label={person ? `Hours summary for ${name}` : 'Hours'}
          >
            Hours
          </Button>
        </HoverCard.Target>
        <HoverCard.Dropdown aria-label={`Hours for ${name}`}>
          {person && <HoursCard member={person} day={day} />}
        </HoverCard.Dropdown>
      </HoverCard>
      <Tooltip label="Find in schedule">
        <ActionIcon
          variant="default"
          size={32}
          aria-label="Find in schedule"
          onClick={() => person && (people.onFind ? people.onFind(person.id) : onPreview('Find in schedule'))}
          disabled={!person}
        >
          <Crosshair size={16} />
        </ActionIcon>
      </Tooltip>
      <Menu position="bottom-end" disabled={!person}>
        <Menu.Target>
          <Tooltip label="Actions for this person">
            <ActionIcon variant="subtle" color="gray" size={32} aria-label="Actions for this person" disabled={!person}><ChevronDown size={16} /></ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<Bell size={16} aria-hidden="true" />} onClick={() => onPreview(`Notify ${name}`)}>Notify</Menu.Item>
          <Menu.Item leftSection={<UserRound size={16} aria-hidden="true" />} onClick={() => setProfile(contact)}>View profile</Menu.Item>
          <Menu.Item leftSection={<CalendarDays size={16} aria-hidden="true" />} onClick={() => person && people.onViewSchedule ? people.onViewSchedule(person.id) : onPreview(`View schedule for ${name}`)}>View schedule</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <EmployeeDetailsModal profile={profile} onClose={() => setProfile(null)} contained />
      <HoursSummaryModal member={person} day={day} opened={hoursOpen} onClose={() => setHoursOpen(false)} />
    </div>
  )
}
