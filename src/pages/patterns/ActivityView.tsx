import type { ReactNode } from 'react'
import { Anchor, Group, Stack, Table, Text } from '@mantine/core'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import Section from '../../components/Section'
import Preview from '../../components/Preview'
import DoDont from '../../components/DoDont'
import PropsTable from '../../components/PropsTable'
import CopyValue from '../../components/CopyValue'
import WorkforceDemo from '../../components/workforce/WorkforceDemo'
import { activityLabel, locationPath, staffingTargets, type Need } from '../../components/workforce/activity/activities'
import { workforceTokens } from '../../tokens/workforce'

/** A bold lead-in, then the explanation */
const Point = ({ lead, children }: { lead: string; children: ReactNode }) => (
  <Text size="sm"><strong>{lead}</strong> {children}</Text>
)

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const needLabel = (value: Need) => (value === null ? 'closed' : value === 0 ? 'none' : String(value))
/** "1 a day", or runs of days: "1 Mon–Fri, closed Sat–Sun" */
const describeNeed = (need: Need[]) => {
  if (need.every((value) => value === need[0])) return `${needLabel(need[0])} a day`
  const runs: { value: Need; from: number; to: number }[] = []
  need.forEach((value, index) => {
    const last = runs[runs.length - 1]
    if (last && last.value === value) last.to = index
    else runs.push({ value, from: index, to: index })
  })
  return runs.map(({ value, from, to }) => `${needLabel(value)} ${weekdays[from]}${to > from ? `–${weekdays[to]}` : ''}`).join(', ')
}

const activityTokens = workforceTokens.filter((token) => ['--workforce-activity-width', '--workforce-location-width', '--workforce-same-person-border', '--workforce-open-border'].includes(token.name))

export default function ActivityView() {
  return (
    <>
      <PageHeader />

      <Section id="desktop" title="Desktop" description="Pick an activity or a folder of them in the toolbar. Each activity is a group with its set times, its locations, and a line per person or needed place. Other times get a group of their own.">
        <div className="page-wide">
          <Preview flush title="Activity View, desktop">
            <WorkforceDemo view="activities" />
          </Preview>
        </div>
      </Section>

      <Section id="reading" title="Reading the grid" description="Rows are places to work, not people. Use it to see who covers each activity and location, and where someone is still needed.">
        <Stack gap={6}>
          <Point lead="The Activity picker chooses what the grid shows.">It is the panel’s Activity list (without leave), under All: Activities, then Shifts with Administration, Supervision, Court and Patrol shifts. Pick a folder to see every activity in it (“Patrol shifts”), or one activity (“Day patrol”). Search finds an activity by code or name.</Point>
          <Point lead="Each activity is a group.">Its header gives the set times and the activity (“07:00–17:00 Day patrol PatD”), then its locations, assignments and scheduled hours. Click it to collapse the group; View › Collapse all closes every group.</Point>
          <Point lead="Other times, another group.">Someone who works the activity at other times (Day patrol from 11:00 to 17:00) moves to a group of its own below the set times, “11:00–17:00 Day patrol”, with the same locations. It shows while anyone works those times, and has no needed places: their place at the set times opens up and counts as understaffed. Change the times back and the cell returns.</Point>
          <Point lead="Locations, then lines.">Each location shows its place in the location tree (“South Patrol › Sector C”) on its first line. A location has a line for each person it needs, or more when more people work there. People fill the lines in watch order, so each day reads top to bottom.</Point>
          <Point lead="A cell is one person’s assignment.">It shows the person and the activity’s code (“B. Haddad PatD”). When extra segments make it longer than its group’s times, the whole span gets a second line (“PatD 07–18”). When the column is narrow, the code goes first and the name stays.</Point>
          <Point lead="Extra segments stay in the cell.">An assignment that runs into another activity (Day patrol, then an hour of Extra patrol) stays one cell under the activity it starts with. Its times show the whole span.</Point>
          <Point lead="Empty places.">An empty cell with a dashed outline is a place the location needs filled that day. Plain empty cells aren’t needed: extra lines, or days the location needs no one (Sector D’s night patrol from Monday to Thursday). Someone can still be assigned there. Under Staffed counts and lists the needed ones, by activity, location and day.</Point>
          <Point lead="Closed days.">A hatched cell is a day the location isn’t worked for that activity: no day patrol in Sector D at weekends, the office shut. It can’t be selected or assigned, and it doesn’t count as understaffed.</Point>
          <Point lead="Total hours">under each group add up the hours worked per day, without leave.</Point>
          <Point lead="The same look as Work Scheduling.">Colors for leave and overtime, out of unit stripes, muted out of branch and locked cells, the ⚠ for a warning and the folded corner for attachments. Densities: Compact (name and code), Detailed (name, then code and times, where days are wide enough) and Stacked (bars).</Point>
        </Stack>
      </Section>

      <Section id="assigning" title="Assigning someone" description="Click an empty cell, pick the person in the panel, then Assign.">
        <Stack gap={6}>
          <Point lead="The panel starts with the place.">Its title names the activity and location, and the date says whether the place is needed. The new assignment has the activity, the group’s times and the location filled in.</Point>
          <Point lead="Pick who works it">where the person’s name goes. The list puts people who are free first, then those who would get a warning (rest, hours cap, certification), with the reason beside each name. People who work another assignment then are listed apart, with what they work: picking them moves them, and that place opens up. People on leave or on an assignment set outside scheduling can’t be picked.</Point>
          <Point lead="Adjust before assigning.">Add segments, change the times or any field, as for a blank cell in Work Scheduling. Assign waits until someone is picked.</Point>
          <Point lead="After Assign">the person’s cell is selected and the panel shows their day, as for any filled cell. Undo takes it back.</Point>
          <Point lead="Several empty cells at once.">Select them (Shift, Ctrl/⌘ or a drag), pick one person and Assign to N. Each place gets its own activity at its group’s times. Where the person works something else then, they’re moved from it. Places on days they’re on leave or locked are skipped, and the status line says which.</Point>
        </Stack>
      </Section>

      <Section id="editing" title="Selecting and editing" description="Selecting and the details panel work as in Work Scheduling.">
        <Stack gap={6}>
          <Point lead="Select a cell to see the person’s day.">The panel lists every segment of their day, here and in other activities, with one form for the selected one. Changes save as you go.</Point>
          <Point lead="The same person, everywhere.">Selecting a cell outlines that person’s other assignments in the range with a dashed line, so you can see their week at a glance.</Point>
          <Point lead="Changes move the cell.">Another Activity or Location moves the assignment to that group or location. Another employee in the panel moves it to them. The grid selects it in its new place.</Point>
          <Point lead="Find in schedule">(the crosshair beside Hours) flashes the person’s cells in this grid.</Point>
          <Point lead="Not here yet:">copy and paste, and Copy to other cells. They show a hint.</Point>
          <Text size="sm" c="dimmed">The panel itself is documented on <Anchor component={Link} to="/patterns/workforce-scheduling?section=the-panel" size="sm">Work Scheduling</Anchor>.</Text>
        </Stack>
        <Text size="sm" fw={600} mt="lg" mb="xs">Places each location needs (mock targets)</Text>
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead>
              <Table.Tr><Table.Th>Activity</Table.Th><Table.Th>Location</Table.Th><Table.Th>People needed</Table.Th></Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {Object.entries(staffingTargets).flatMap(([code, targets]) => targets.map((target) => (
                <Table.Tr key={`${code}:${target.location}`}>
                  <Table.Td>{code} · {activityLabel(code)}</Table.Td>
                  <Table.Td>{locationPath(target.location)}</Table.Td>
                  <Table.Td className="tabular">{describeNeed(target.need)}</Table.Td>
                </Table.Tr>
              )))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" c="dimmed" mt="sm">Other activities (training, court, special events, field training) show only who is assigned. In this demo sergeants and the lieutenant supervise, two field training pairs ride on Tuesdays and Thursdays, N. Abara has office days and some people are on call on days off.</Text>
      </Section>

      <Section id="component" title="Using the components" description="Activity View is WorkforceDemo with view=&quot;activities&quot;. Its parts are in src/components/workforce/activity.">
        <PropsTable rows={[
          { prop: 'WorkforceDemo view', type: "'schedule' | 'employees' | 'activities'", default: "'schedule'", description: 'Activities shows ActivityGrid with ActivityToolbar. The panel, Undo and Approvals are shared with the other views.' },
          { prop: 'activityFilterTree', type: 'TreeNode[]', description: 'The Activity picker’s tree: workingActivityTree under All, with every folder pickable. codesUnder(value) gives the activities (shift codes) an entry shows, filterLabel(value) its name.' },
          { prop: 'staffingTargets', type: 'Record<code, { location, need: (number | null)[7] }[]>', description: 'People each activity needs per location, Monday to Sunday. 0: no one needed, but assignable. null: closed that day, so its empty cells are disabled (isClosed). Locations with a target always show.' },
          { prop: 'buildActivityModel({ watches, days, codes, collapsed })', type: 'ActivityModel', description: 'Rows (group, slot lines, total), alerts for Under Staffed, cellAt and find (where a person’s assignment is on a day).' },
          { prop: 'activityPanel(model, cells)', type: '{ content, slots }', description: 'Filled cells as the panel’s PanelContent (the person’s day), empty ones as ActivitySlot places.' },
          { prop: 'ActivityGrid', type: 'component', description: 'model, selection (useGridSelection), view, today, onToggleGroup, contextMenu, found.' },
          { prop: 'SlotEditor', type: 'component', description: 'The panel for empty places: slots, people, onEdit, onStatus, onPreview, onAssigned. Passed to WorkforcePanel’s custom prop.' },
          { prop: 'ActivityToolbar / ActivityPicker', type: 'component', description: 'Dates, range and the Activity picker (TreeSelect with a toolbar button as its target), then StatusButtons with alerts (the empty needed places).' },
          { prop: 'activityWatches', type: 'Watch[]', description: 'Work Scheduling’s mock schedule with the activity days added (withDays in workforce/data.ts). applyEdits takes it as its base.' },
        ]} />
      </Section>

      <Section id="tokens" title="CSS variables" description="Activity View adds two column widths and the same-person outline. Cell fills, selection and row heights are Work Scheduling’s and Team View’s.">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="xs" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th>Variable</Table.Th><Table.Th>Value</Table.Th><Table.Th>Usage</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {activityTokens.map((token) => (
                <Table.Tr key={token.name}>
                  <Table.Td><CopyValue value={`var(${token.name})`} display={token.name} /></Table.Td>
                  <Table.Td><Group gap="xs" wrap="nowrap"><Text size="xs" ff="monospace" c="dimmed">{token.value}</Text></Group></Table.Td>
                  <Table.Td><Text size="sm">{token.usage}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Section>

      <Section id="guidelines" title="Guidelines">
        <DoDont
          doItems={[
            'Use Activity View to staff places: who covers each activity and location, and where someone is still needed.',
            'Show every place a location needs, empty or not, so gaps are visible without counting.',
            'Disable the days a location is closed for an activity, with a hatch, so no one is assigned there by mistake.',
            'List who is free first when filling a place, say what picking someone busy moves them from, and why someone can’t be picked.',
            'Keep an assignment in one cell under the activity it starts with, with its whole span when it runs longer.',
          ]}
          dontItems={[
            'Don’t use it to plan one person’s week or compare people’s hours; that’s Work Scheduling or Employee View.',
            'Don’t double book: assigning someone who works another place then moves them, and leave or locked assignments stay.',
            'Don’t split an assignment over several activity groups; extra segments stay in its cell.',
            'Don’t use color alone for the needed places; the dashed outline and the Under Staffed list say it too.',
          ]}
        />
      </Section>
    </>
  )
}
