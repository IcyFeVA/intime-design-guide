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

      <Section id="desktop" title="Desktop" description="The Employees tab of Work Scheduling. Pick a person in the toolbar, scroll through their months and select a day to edit it in the panel on the right.">
        <div className="page-wide">
          <Preview flush title="Employee View, desktop">
            <WorkforceDemo defaultTab="employees" />
          </Preview>
        </div>
      </Section>

      <Section id="reading" title="Reading the calendar" description="One person, a week per row, Monday to Sunday. Use it to see and plan someone’s months at once; use the Schedule tab to compare people on the same days.">
        <Stack gap={6}>
          <Point lead="Each day lists its assignments.">One block per assignment, with its code and times (“PatD 07–17”). A day with two assignments shows two blocks, one under the other. All-day leave shows just its code.</Point>
          <Point lead="Blocks look as on Schedule.">Same colors for kinds of work and leave, the same OT, out of unit and lock tags, the ⚠ for a warning and the folded corner for attachments.</Point>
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
          <Point lead="The toolbar moves by month.">The date button names the months on screen (“May 2026 – Aug 2026”) and opens a month picker. The arrows go to the previous or next month, Today scrolls to this week, and Jump to month lists the year around today. Months that aren’t loaded yet load first.</Point>
          <Point lead="Pick another person">with the employee picker: search, or browse by watch. You stay on the same months.</Point>
        </Stack>
      </Section>

      <Section id="understaffed" title="Understaffed follows the scroll" description="The Understaffed button counts days below the minimum for the months on screen, not for everything loaded. Scroll or jump, and the count and its list change with you.">
        <Stack gap={6} mb="md">
          <Point lead="What it counts.">Days where the person’s watch (Day, Swing or Night) has fewer people scheduled than its minimum. Coverage always counts the full unit, not only this person.</Point>
          <Point lead="When it changes.">As soon as another month comes into view or leaves it: scrolling, Load earlier or Load more, the month arrows, Today and Jump to month. Picking someone from another watch also changes it, since it then counts their watch.</Point>
          <Point lead="What it lists.">The button opens Coverage alerts: each short day with how many are scheduled against the minimum, plus Post this shift and Find-Fill.</Point>
          <Point lead="Why the screen, not the loaded months.">Loaded months grow as you scroll and never unload, so a count over them would keep climbing and say nothing about what you’re looking at. Tying it to the screen keeps it the same idea as on the Schedule tab, where it counts the range on screen.</Point>
        </Stack>
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={200}>Tab</Table.Th>
                <Table.Th>Understaffed counts</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              <Table.Tr>
                <Table.Td>Schedule</Table.Td>
                <Table.Td>Every watch, for the date range picked in the toolbar.</Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td>Employees</Table.Td>
                <Table.Td>The person’s watch, for the months on screen. Updates while you scroll.</Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Section>

      <Section id="editing" title="Selecting and editing" description="Selecting and the details panel work as on the Schedule tab, and both tabs edit the same schedule.">
        <Stack gap={6}>
          <Point lead="Click a block or an empty day">to open it in the panel. An empty day shows + on hover and opens the new assignment form.</Point>
          <Point lead="Select several">with Shift-click, Ctrl/⌘-click or a drag. A range runs in date order, from the end of one week to the start of the next, like selecting text. The panel then edits all of them at once.</Point>
          <Point lead="Keys.">Left and Right move a day. Up and Down move between a day’s blocks, then a week. Home and End go to the week’s ends, Page Up and Page Down four weeks. Shift with any of them extends the selection; Enter opens the panel.</Point>
          <Point lead="Shared with Schedule.">Right-click for Copy and Paste, copy an assignment to other days, and Undo: a change on one tab shows on the other. In the panel, the person menu’s View schedule opens this view for them, and Find in schedule (the crosshair) goes back to the Schedule tab on the same day.</Point>
          <Text size="sm" c="dimmed">The panel itself is documented on <Anchor component={Link} to="/patterns/workforce-scheduling?section=the-panel" size="sm">Work Scheduling</Anchor>.</Text>
        </Stack>
      </Section>

      <Section id="component" title="Using the components" description="Employee View is the Employees tab of WorkforceDemo. Its parts are in src/components/workforce/employee.">
        <PropsTable rows={[
          { prop: 'WorkforceDemo defaultTab', type: "'schedule' | 'employees'", default: "'schedule'", description: 'Which tab the demo opens on. Reset demo goes back to it.' },
          { prop: 'useMonthWindow(startMonth)', type: 'MonthWindow', description: 'Loaded months and days, the months on screen (visible), Load earlier/more, jumpToMonth, showDay and scrollerProps for the scroller.' },
          { prop: 'useCalendarSelection({ slots })', type: 'CalendarSelection', description: 'Selection over each day’s blocks in date order, with the same API as useGridSelection.' },
          { prop: 'EmployeeCalendar', type: 'component', description: 'The calendar: window, member, model (buildGridModel with just that person), selection, today, contextMenu, assigning.' },
          { prop: 'EmployeeToolbar', type: 'component', description: 'Month stepper, Jump to month, EmployeePicker and the status buttons. underAlerts are the model’s alerts filtered to window.visible.' },
        ]} />
      </Section>

      <Section id="guidelines" title="Guidelines">
        <DoDont
          doItems={[
            'Use Employee View to plan one person over weeks or months: leave, rotations, overtime against the cap.',
            'Keep blocks, tags and warnings identical to the Schedule tab, so a day reads the same on both.',
            'Keep counts like Understaffed tied to what’s on screen, and update them as the view scrolls.',
            'Load months as the person scrolls, and ask before loading far beyond where they started.',
          ]}
          dontItems={[
            'Don’t use it to compare people or check a day’s coverage; that’s the Schedule tab.',
            'Don’t merge a day’s assignments into one block; each one is selected and edited on its own.',
            'Don’t page by month with a reload; scrolling and the month controls move the same list.',
            'Don’t count understaffed days over every loaded month.',
          ]}
        />
      </Section>
    </>
  )
}
