import { useState } from 'react'
import { ActionIcon, Avatar, Button, Group, HoverCard, Menu, Select, Text, Tooltip } from '@mantine/core'
import { Bell, CalendarDays, ChevronDown, ChevronsUpDown, Clock, Crosshair, UserPlus, UserRound } from 'lucide-react'
import { EmployeeDetailsModal } from '../../schedule/ScheduleDetails'
import type { EmployeeProfile } from '../../schedule/profiles'
import { allMembers, rankLabels, shortName, workforceProfile } from '../data'
import { HoursCard, HoursSummaryModal } from './HoursSummary'
import { employeeOptions } from './options'
import { usePanelPeople } from './people'
import { READ_ONLY_INPUT } from './readOnly'
import classes from '../WorkforcePanel.module.css'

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
      <Select
        aria-label="Employee"
        placeholder={placeholder}
        data={options}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        aria-description={hint}
        searchable
        allowDeselect={false}
        nothingFoundMessage="Nobody matches"
        comboboxProps={detail ? { width: 320, position: 'bottom-start' } : undefined}
        variant="unstyled"
        size="sm"
        className={classes.employee}
        classNames={{ input: readOnly ? `${classes.employeeInput} ${READ_ONLY_INPUT}` : classes.employeeInput }}
        leftSectionWidth={40}
        rightSectionWidth={24}
        leftSection={person
          ? <Avatar size={30} radius="xl" color="intime" variant="light" alt="">{person.initials}</Avatar>
          : <span className={classes.noEmployee}><UserPlus size={16} strokeWidth={1.75} aria-hidden="true" /></span>}
        rightSection={readOnly ? null : <ChevronsUpDown size={16} aria-hidden="true" />}
        rightSectionPointerEvents="none"
        renderOption={({ option }) => {
          const member = allMembers.find((m) => m.id === option.value)
          return (
            <Group gap={8} wrap="nowrap">
              <Text size="sm">{option.label}</Text>
              {detail
                ? <Text size="xs" c="dimmed">{detail(option.value)}</Text>
                : member && <Text size="xs" c="dimmed">{rankLabels[member.rank]}</Text>}
            </Group>
          )
        }}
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
