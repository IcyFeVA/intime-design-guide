import type { ReactNode } from 'react'
import { Anchor, Stack, Table, Text } from '@mantine/core'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import Section from '../../components/Section'
import Preview from '../../components/Preview'
import DoDont from '../../components/DoDont'
import PropsTable from '../../components/PropsTable'
import WorkforceDemo from '../../components/workforce/WorkforceDemo'
import { WEEKLY_HOURS_CAP } from '../../components/workforce/warnings'
import { AUTO_LOAD_MONTHS } from '../../components/workforce/employee/months'

/** A bold lead-in, then the explanation */
const Point = ({ lead, children }: { lead: string; children: ReactNode }) => (
  <Text size="sm"><strong>{lead}</strong> {children}</Text>
)

export default function EmployeeView() {
  return (
    <>
      <PageHeader />

      <Section id="desktop" title="Desktop" description="One person’s schedule over months. Pick a person in the toolbar, scroll through their months and select a day to edit it in the panel on the right.">
        <div className="page-wide">
          <Preview flush title="Employee View, desktop">
            <WorkforceDemo view="employees" />
          </Preview>
        </div>
      </Section>

      <Section id="reading" title="Reading the calendar" description="One person, a week per row, Monday to Sunday. Use it to see and plan someone’s months at once; use Work Scheduling to compare people on the same days.">
        <Stack gap={6}>
          <Point lead="Each day lists its assignments.">One block per assignment, with its code and times (“PatD 07–17”). A day with two assignments shows two blocks, one under the other. All-day leave shows just its code.</Point>
          <Point lead="Blocks look as in Work Scheduling.">Same colors for kinds of work and leave, the same OT, out of unit and lock tags, the ⚠ for a warning and the folded corner for attachments. A day with no assignment that holds a task or a note shows it muted, as in the grid.</Point>
          <Point lead="The same View menu and Legend.">The title row has Undo, View, Legend and the panel toggle, as in Work Scheduling and Activity View. View switches the density: Compact (codes and times), Detailed (activity names and times, overtime split out) or Stacked (a bar per assignment). There are no watches here, so View has no Sort or Collapse all. Legend shows each kind of block as the current density draws it, without open and live shifts, which only the grid has.</Point>
          <Point lead="Hours on the right.">Each week’s worked hours. Over the {WEEKLY_HOURS_CAP}h weekly cap, the total turns amber with a ⚠; hover it for the cap.</Point>
          <Point lead="A summary for the month on top.">The line above the calendar names the person and their rank, then how many days of the top month they work and their hours: “Jun: 23 of 30 days scheduled · 228h”. It changes as another month reaches the top.</Point>
          <Point lead="Today and holidays.">Today’s date is highlighted. A holiday’s name sits beside its date. The first of each month shows the month (“Jul 1”).</Point>
        </Stack>
      </Section>

      <Section id="months" title="Moving through months" description="The calendar is one long scroll. Months load as you get near either end, so there is no paging.">
        <Stack gap={6}>
          <Point lead="Months load on their own,">up to {AUTO_LOAD_MONTHS} months before or after where you started. Past that, a Load earlier or Load more button asks first; each click allows {AUTO_LOAD_MONTHS} more. This keeps a stray scroll from loading years of shifts.</Point>
          <Point lead="The month stays labeled.">The month and year on the left stick to the top while that month is on screen, until the next month’s label pushes them away.</Point>
          <Point lead="A week belongs to the month of its Sunday,">so each month starts with the week that holds its 1st. That is where its label goes.</Point>
          <Point lead="The toolbar moves by month.">The date button names the months on screen (“May 2026 – Aug 2026”) and opens a month picker. The arrows go to the previous or next month, and Today scrolls to this week. Months that aren’t loaded yet load first.</Point>
          <Point lead="Pick another person">with the employee picker: search, or browse by watch. You stay on the same months.</Point>
        </Stack>
      </Section>

      <Section id="editing" title="Selecting and editing" description="Selecting and the details panel work as in Work Scheduling.">
        <Stack gap={6}>
          <Point lead="Click a block or an empty day">to open it in the panel. An empty day shows + on hover and opens the new assignment form.</Point>
          <Point lead="Select several">with Shift-click, Ctrl/⌘-click or a drag. A range runs in date order, from the end of one week to the start of the next, like selecting text. The panel then edits all of them at once.</Point>
          <Point lead="Keys.">Left and Right move a day. Up and Down move between a day’s blocks, then a week. Home and End go to the week’s ends, Page Up and Page Down four weeks. Shift with any of them extends the selection; Enter opens the panel.</Point>
          <Point lead="The same tools.">Right-click for Copy and Paste, copy an assignment to other days, and Undo. In Work Scheduling, the panel’s person menu › View schedule opens this view for that person; here, Find in schedule (the crosshair) opens Work Scheduling on the same day. In this guide each view has its own page, so both only show a hint.</Point>
          <Text size="sm" c="dimmed">The panel itself is documented on <Anchor component={Link} to="/patterns/workforce-scheduling?section=the-panel" size="sm">Work Scheduling</Anchor>.</Text>
        </Stack>
      </Section>

      <Section id="requests" title="Requests for this person" description="Approvals in the toolbar counts only the requests of the person on screen, and opens with just theirs.">
        <Stack gap={6}>
          <Point lead="The count follows the employee picker.">In Work Scheduling, Approvals counts every request waiting in the unit (9 in that demo). Here it counts only this person’s. Pick S. Kowalski and it shows 3; pick someone with none and the count goes away.</Point>
          <Point lead="What counts.">Requests waiting for a decision: activities, leave, trades and timesheets, including timesheets not submitted yet. Approved and rejected ones don’t count. A trade counts for both people in it.</Point>
          <Point lead="Approvals shows only theirs.">It opens on top of the calendar with this person’s requests. The title names them (“Approvals · Sofia Kowalski”) and the tabs count only theirs. Back to Employee View returns to the same place. To see everyone’s requests, open Approvals from Work Scheduling.</Point>
          <Point lead="The tooltip says whose.">Hovering the button reads “3 requests from Sofia Kowalski waiting for a decision”, so the number isn’t mistaken for the unit’s.</Point>
        </Stack>
        <Text size="sm" fw={600} mt="lg" mb="xs">In the demo</Text>
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead>
              <Table.Tr><Table.Th>Person</Table.Th><Table.Th>Count</Table.Th><Table.Th>Requests</Table.Th></Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              <Table.Tr><Table.Td>J. Anderson (opens first)</Table.Td><Table.Td className="tabular">1</Table.Td><Table.Td>June 1–15 timesheet. Their approved Comp Time doesn’t count.</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>S. Kowalski</Table.Td><Table.Td className="tabular">3</Table.Td><Table.Td>Vacation Jul 13–17, a Special Event at Barclays Center and a trade with D. Patel. Their approved timesheet doesn’t count.</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>D. Patel</Table.Td><Table.Td className="tabular">1</Table.Td><Table.Td>The same trade with S. Kowalski.</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Everyone else</Table.Td><Table.Td>None</Table.Td><Table.Td>No count on the button; Approvals opens empty.</Table.Td></Table.Tr>
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" c="dimmed" mt="sm">Approving or rejecting in the demo lowers the count. Reset demo brings the requests back.</Text>
      </Section>

      <Section id="component" title="Using the components" description="Employee View is WorkforceDemo with view=&quot;employees&quot;. Its parts are in src/components/workforce/employee.">
        <PropsTable rows={[
          { prop: 'WorkforceDemo view', type: "'schedule' | 'employees'", default: "'schedule'", description: 'The grid (Work Scheduling) or one person’s calendar (Employee View). The panel, copy and paste, copy mode and Undo are the same in both.' },
          { prop: 'useMonthWindow(startMonth)', type: 'MonthWindow', description: 'Loaded months and days, the months on screen (visible), Load earlier/more, jumpToMonth, showDay and scrollerProps for the scroller.' },
          { prop: 'useCalendarSelection({ slots })', type: 'CalendarSelection', description: 'Selection over each day’s blocks in date order, with the same API as useGridSelection.' },
          { prop: 'EmployeeCalendar', type: 'component', description: 'The calendar: window, member, model (buildGridModel with just that person), selection, today, contextMenu, assigning.' },
          { prop: 'EmployeeToolbar', type: 'component', description: 'Month stepper, EmployeePicker, then Approvals, Posts and Mandate (no Understaffed). approvalsTooltip names whose requests Approvals counts.' },
          { prop: 'useApprovals({ initial, employee })', type: 'ApprovalsState', description: 'employee (a full name) keeps only that person’s requests, trades they are part of included; scoped is that subset for the count and the tabs. Mock requests in employee/requests.ts (employeeRequests).' },
        ]} />
        <Text size="sm" fw={600} mb="xs" mt="lg">EmployeeCalendar</Text>
        <PropsTable rows={[
          { prop: 'window', type: 'MonthWindow', description: 'From useMonthWindow(startMonth): the loaded months and days, the months on screen, Load earlier/more, jumpToMonth and showDay. Spread its scrollerProps on the scroller (the calendar does).' },
          { prop: 'member', type: 'WorkforceMember', description: 'The person, as edited.' },
          { prop: 'model', type: 'GridModel', description: 'buildGridModel with just this person (their watch, one member) over window.days: their lines and warnings, and what panelContent reads.' },
          { prop: 'selection', type: 'CalendarSelection', description: 'From useCalendarSelection({ slots }): slots are each day’s blocks (row = memberRowKey(id, line)) or its empty space, in date order. Ranges follow that order.' },
          { prop: 'contextMenu / assigning', type: 'GridMenuActions / boolean', description: 'As on WorkforceGrid.' },
          { prop: 'view', type: "'compact' | 'detailed' | 'stacked'", default: "'compact'", description: 'The View menu’s density. Compact shows codes with times on one line (withTimes); Detailed and Stacked use DetailedChip and StackedChip, as in the grid. Call window.keepPlace() before changing it so the week on top stays put.' },
        ]} />
        <Text size="sm" c="dimmed" mt="sm">Months are indexes (year × 12 + month) in employee/months.ts. A week belongs to the month its Sunday is in, so each month starts with the week that holds its 1st.</Text>
      </Section>

      <Section id="guidelines" title="Guidelines">
        <DoDont
          doItems={[
            'Use Employee View to plan one person over weeks or months: leave, rotations, overtime against the cap.',
            'Keep blocks, tags and warnings identical to Work Scheduling, so a day reads the same in both.',
            'Load months as the person scrolls, and ask before loading far beyond where they started.',
            'Count and list only this person’s requests in Approvals, and name them in the tooltip and the title.',
          ]}
          dontItems={[
            'Don’t use it to compare people or check a day’s coverage; that’s Work Scheduling.',
            'Don’t merge a day’s assignments into one block; each one is selected and edited on its own.',
            'Don’t page by month with a reload; scrolling and the month controls move the same list.',
            'Don’t show the whole unit’s request count here; next to one person’s calendar it reads as theirs.',
          ]}
        />
      </Section>
    </>
  )
}
