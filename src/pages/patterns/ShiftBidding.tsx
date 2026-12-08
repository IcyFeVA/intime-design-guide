import { Button, SegmentedControl, Stack, Table, Text } from '@mantine/core'
import { BadgeCheck, Gavel, Lock, UserRoundCheck } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Section from '../../components/Section'
import Preview from '../../components/Preview'
import DoDont from '../../components/DoDont'
import PropsTable from '../../components/PropsTable'
import RequestStatusBadge from '../components/RequestStatusBadge'
import { DesktopDemoFrame } from '../../components/schedule/ScheduleChrome'
import { TARGET_WIDTH } from '../../tokens/workforce'
import VacationBiddingWorkspace, { BidFilters, SignUpTabs } from '../../components/vacation-bidding/VacationBidding'
import { useVacationBidding } from '../../components/vacation-bidding/useVacationBidding'
import { alertDialogs, shiftBidModes, shiftBidStates } from '../../tokens/bidding'
import classes from './ShiftBidding.module.css'

const STATUS = {
  'turn-based': 'Preview only. You are John B. McLane, an employee. It is your turn in Winter Coverage 2026.',
  'all-at-once': 'Preview only. You are John B. McLane, an employee. Winter Coverage 2026 is open for everyone.',
}

/* ------------------------------------------------------------------ */
/* Desktop                                                             */
/* ------------------------------------------------------------------ */

function DesktopDemo() {
  const state = useVacationBidding({ kind: 'shift' })
  const queued = state.active?.state === 'queued'
  return (
    <Preview
      flush
      title="Shift bidding, desktop"
      code={"const state = useVacationBidding({ kind: 'shift' })\n\n<DesktopDemoFrame\n  title=\"Sign-Ups\"\n  tabs={<SignUpTabs active=\"Shift Bids\" onOther={…} />}\n  toolbar={<BidFilters state={state} />}\n  …\n>\n  <VacationBiddingWorkspace state={state} />\n</DesktopDemoFrame>"}
    >
      <DesktopDemoFrame
        title="Sign-Ups"
        nav={{ roles: ['employee', 'scheduler'], defaultRole: 'employee', defaultActive: 'sign-ups' }}
        tabs={<SignUpTabs active="Shift Bids" onOther={(tab) => state.leave({ kind: 'tab', tab })} />}
        status={state.hint ?? STATUS[state.mode]}
        controls={
          <>
            <SegmentedControl
              size="xs"
              aria-label="Bid mode"
              value={state.mode}
              onChange={(value) => state.setMode(value as typeof state.mode)}
              data={[{ value: 'turn-based', label: 'Turn-based' }, { value: 'all-at-once', label: 'All at once' }]}
            />
            {queued && <Button variant="subtle" color="gray" size="compact-xs" leftSection={<UserRoundCheck size={14} />} onClick={state.advanceQueue}>Next employee done</Button>}
            {state.nextStep === 'approve' && <Button variant="subtle" color="gray" size="compact-xs" leftSection={<BadgeCheck size={14} />} onClick={state.approve}>Scheduler approves</Button>}
            {state.nextStep === 'close' && <Button variant="subtle" color="gray" size="compact-xs" leftSection={<Lock size={14} />} onClick={state.closeWindow}>Close window</Button>}
            {state.nextStep === 'decide' && <Button variant="subtle" color="gray" size="compact-xs" leftSection={<Gavel size={14} />} onClick={state.decide}>Scheduler decides</Button>}
          </>
        }
        targetWidth={TARGET_WIDTH}
        onReset={state.reset}
        toolbar={<BidFilters state={state} />}
      >
        <VacationBiddingWorkspace state={state} />
      </DesktopDemoFrame>
    </Preview>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const differences: [string, string, string][] = [
  ['What you bid for', 'Your own leave requests: dates, times and a leave type.', 'Shifts the agency offers, with set days and hours.'],
  ['Turn-based', 'Add Request opens the leave request form.', 'Select Shift on the shifts that are still open. Full ones can’t be selected.'],
  ['All at once', 'Select Shift on blocks of leave on offer.', 'Select Shift on every shift: places only fill when the bid closes. Each shift shows who signed up.'],
  ['Who else bid', 'View Team Bids: a calendar of everyone’s leave (turn-based) or the sign-ups for the bid (all at once).', '“N Sign-Ups” on each shift lists who signed up for that shift.'],
]

export default function ShiftBidding() {
  return (
    <>
      <PageHeader />

      <Section id="desktop" title="Shift bidding" description="Employees bid for the shifts they want to work, one after another (turn-based) or all during the same window (all at once). Switch the mode in the demo bar.">
        <div className="page-wide"><DesktopDemo /></div>
        <Stack gap="xs" mt="md">
          <Text size="sm">Shift Bids is a tab of Sign-Ups. The bids are on the left, one for each state; the open bid is on the right with its period and the time left.</Text>
          <Text size="sm">Click <strong>Select Shift</strong> on the shifts you want. Turn-based, <strong>Alerts</strong> first lists what the shift sets off (overtime, too little rest); Proceed adds it to the ranked list in the card, where you set their priority. Then <strong>Submit</strong>. All at once, <strong>Sign-Up Alerts</strong> lists every alert day by day, and Sign up saves the shift right away: there is no Submit.</Text>
          <Text size="sm">Open a shift with its chevron to add a note and see the days it covers. Open a ranked shift to see the same.</Text>
          <Text size="sm">Open Spring Coverage 2027 to see the queue. “Next employee done” in the demo bar moves it along until it is your turn. The other bids show Closed (with Approved and Rejected), Missed and Taken Down.</Text>
          <Text size="sm">After submitting a turn-based bid, <strong>Scheduler approves</strong> in the demo bar ends your turn and locks the bid. All at once, <strong>Close window</strong> ends the bidding (Pending bids wait for the scheduler; with no sign-ups the bid is Missed), then <strong>Scheduler decides</strong> approves or rejects each shift.</Text>
        </Stack>
      </Section>

      <Section id="differences" title="Shift and vacation bids" description="Shift bidding works like vacation bidding. The difference: you select from shifts on offer instead of adding your own leave requests.">
        <Table.ScrollContainer minWidth={720} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={180} /><Table.Th>Vacation bids</Table.Th><Table.Th>Shift bids</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {differences.map(([topic, vacation, shift]) => (
                <Table.Tr key={topic}>
                  <Table.Td><Text size="sm" fw={600}>{topic}</Text></Table.Td>
                  <Table.Td><Text size="sm">{vacation}</Text></Table.Td>
                  <Table.Td><Text size="sm">{shift}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" mt="md">Ranking, Submit (turn-based), Withdraw, Skip turn, autosave all at once, the editing rules, the alerts and the warning dialogs are the same. See Vacation Bidding for the details.</Text>
      </Section>

      <Section id="modes" title="Bid modes" description="A bid is either turn-based or open to everyone at once. The agency picks the mode per bid.">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={140}>Mode</Table.Th><Table.Th>How it works</Table.Th><Table.Th>You can change your bid</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {shiftBidModes.map((mode) => (
                <Table.Tr key={mode.key}>
                  <Table.Td><Text size="sm" fw={600}>{mode.label}</Text></Table.Td>
                  <Table.Td><Text size="sm">{mode.meaning}</Text></Table.Td>
                  <Table.Td><Text size="sm">{mode.edits}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" mt="md">In short: all at once, every change is saved as you make it, until the bid closes. Turn-based, only during your own turn and until you submit; the submitted bid stays locked while a scheduler reviews it.</Text>
      </Section>

      <Section id="states" title="Your place in the bid" description="The status badge and the card change as you wait, bid and submit.">
        <Table.ScrollContainer minWidth={860} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={130}>Status</Table.Th><Table.Th w={120}>Mode</Table.Th><Table.Th>When</Table.Th><Table.Th>The bid shows</Table.Th><Table.Th>In the list</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {shiftBidStates.map((item) => (
                <Table.Tr key={item.key}>
                  <Table.Td><div style={{ width: 'max-content' }}><RequestStatusBadge stateKey={item.badge} size="sm" /></div></Table.Td>
                  <Table.Td><Text size="sm">{item.modes.map((key) => shiftBidModes.find((mode) => mode.key === key)!.label).join(', ')}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.when}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.panel}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.list}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Stack gap="xs" mt="md">
          <Text size="sm"><strong>Submit</strong> (turn-based only) stays disabled until you select a shift, and asks for confirmation first.</Text>
          <Text size="sm"><strong>Skip turn</strong>, on the left of the footer during your turn, is how an employee says they don’t want any shifts in this bid. It asks first, because it can’t be undone, then the bid shows <strong>Skipped</strong> and the next employee’s turn starts. Submitting with no shifts is never treated as a skip.</Text>
          <Text size="sm"><strong>Turn-based, Pending</strong>: the bid is read-only while a scheduler reviews it. There is no Edit, Delete, Select Shift, re-ranking or bar at the bottom; only Withdraw on each ranked shift, which asks first. Withdraw removes that shift and moves the ones below it up. It can’t be selected again. Withdrawing the last shift makes the bid <strong>Withdrawn</strong>: your turn is over, the ranked list is gone and the shifts on offer stay listed, read-only. A reload shows the same. Once a scheduler approves it, the bid is <strong>Approved</strong>, fully read-only, and the next employee’s turn starts.</Text>
          <Text size="sm"><strong>All at once, Pending</strong>: the first sign-up makes the bid Pending. Until the window closes, Select Shift, re-ranking and Withdraw (on each ranked shift, in place of Delete) stay on, and every change is saved right away; withdrawing from the last shift takes the bid back to Open. There is no bar at the bottom. Nothing is approved while the window is open: once it closes the bid is read-only and each shift shows Pending until a scheduler decides, then Approved or Rejected.</Text>
          <Text size="sm"><strong>Missed</strong> means the window closed before you submitted (all at once: before you signed up for a shift).</Text>
        </Stack>
      </Section>

      <Section id="selecting" title="Selecting shifts" description="Every shift on offer shows whether it is still open, when it is and how many people signed up. Turn-based bids also show how many places are filled.">
        <Stack gap="xs">
          <Text size="sm"><strong>Turn-based</strong>: “1/6 Filled” counts the places taken by the employees who bid before you. <strong>Available</strong> shifts have places left and show Select Shift; <strong>Full</strong> ones show no action.</Text>
          <Text size="sm"><strong>Select Shift</strong> first shows the alerts the shift sets off, then adds it to your ranked list as the next choice. Turn-based, <strong>Alerts</strong> sums them up, one line each (“Overtime (64.0 hours) on 8 days: …”), with Cancel and Proceed. All at once, <strong>Sign-Up Alerts</strong> lists them per day in a table (Date, Level, Name, Description), with Cancel and Sign up, which saves the sign-up. Alerts never block. Selected shifts say which choice they are, e.g. “2nd Choice”, and follow the ranking as you reorder.</Text>
          <Text size="sm"><strong>The chevron</strong> opens a shift: its note, and the weeks it covers with the shift’s hours on each day it is worked. Days off inside the range stay empty.</Text>
          <Text size="sm"><strong>Add a note</strong> opens a field. The note saves when you leave the field, then reads as a quote with Edit. A note icon after the shift name says it has one, here and in the ranked list.</Text>
          <Text size="sm"><strong>All at once</strong>: nothing is filled until the bid closes, so every shift is Available and shows no places filled. A closed bid shows how many places were filled and which shifts are Full.</Text>
        </Stack>
      </Section>

      <Section id="alerts" title="Alerts" description="Before a shift is added, the employee sees what it sets off: an overdrawn time bank, days short on coverage, overtime or too little rest. The number of alerts decides the dialog.">
        <Table.ScrollContainer minWidth={640} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={120}>Alerts</Table.Th><Table.Th w={190}>Dialog</Table.Th><Table.Th>Shows</Table.Th><Table.Th w={140}>Buttons</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {alertDialogs.map((item) => (
                <Table.Tr key={item.count}>
                  <Table.Td><Text size="sm" fw={600}>{item.count}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.dialog}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.shows}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.buttons}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Stack gap="xs" mt="md">
          <Text size="sm">The same rule applies in both modes. Editing an existing request shows no alerts.</Text>
          <Text size="sm"><strong>Alerts never block.</strong> Proceed or Sign up adds it (all at once, saved right away); Cancel goes back without adding anything.</Text>
          <Text size="sm">Every alert pairs its icon with its level, so errors and warnings don’t rely on color alone.</Text>
          <Text size="sm" c="dimmed">The demo always shows the small Alerts turn-based and the large Sign-Up Alerts all at once, whatever the count.</Text>
        </Stack>
      </Section>

      <Section id="ranking" title="Ranking shifts" description="Your first choice is rank 1. Shifts are approved in this order, as far as places and seniority allow.">
        <Stack gap="xs">
          <Text size="sm"><strong>Drag</strong> a row by its handle, or use the up and down arrows. With the handle focused, the arrow keys move the row too.</Text>
          <Text size="sm">Ranked shifts have no pencil. To change one, remove it and select another. Delete (before submitting) and Withdraw (once submitted) always ask first.</Text>
          <Text size="sm">Turn-based, opening another bid or tab with shifts that aren’t submitted shows a warning, because they are discarded. All at once, nothing is ever unsaved.</Text>
        </Stack>
      </Section>

      <Section id="sign-ups" title="Sign-ups" description="“N Sign-Ups” on a shift lists everyone who signed up for it, so employees can judge their chances.">
        <Stack gap="xs">
          <Text size="sm">The list is in the List Organizer’s order, with each person’s rank. You appear once your submitted bid includes the shift.</Text>
          <Text size="sm">Approved matches the places filled. Turn-based, it shows the employees who bid before you and took a place. All at once, nobody is approved until the bid closes. Everyone not decided yet shows Pending. A closed bid still lists its shifts, without Select Shift, so the sign-ups and who was approved stay visible. Shifts with places left show Closed instead of Available.</Text>
        </Stack>
      </Section>

      <Section id="component" title="Using the components" description="Shift bidding uses the vacation bidding components in src/components/vacation-bidding with kind: 'shift'.">
        <PropsTable rows={[
          { prop: "useVacationBidding({ kind: 'shift' })", type: "kind?: 'vacation' | 'shift'", default: "'vacation'", description: 'Loads the shift bids (initialBids(mode, kind)) and opens Winter Coverage 2026. state.kind and state.noun (“shift”) change the copy.' },
          { prop: 'SignUpTabs', type: "{ active?: 'Shift Bids' | 'Vacation Bids', onOther }", description: 'Pass active="Shift Bids".' },
          { prop: 'OfferedShifts', type: '{ state, selectable? }', description: 'Shift bids add the Available/Full badge, places filled (turn-based, or once closed) and the sign-ups link, and hide Select Shift on full shifts. selectable={false} hides it everywhere (after a turn-based submit). Select Shift opens AlertsDialog (turn-based) or SignUpAlertsModal (all at once).' },
          { prop: 'ShiftSignUpsModal', type: '{ bid, shift, onClose }', description: 'Who signed up for one shift (shiftSignUpsFor in data.ts). Open while shift is set.' },
          { prop: 'RequestCalendar', type: '{ request }', description: 'A request or shift with days marks only those days, one bar per run of days in a row.' },
        ]} />
        <Text size="sm" c="dimmed" mt="sm">Mock shift bids and shifts on offer (shiftPlan: places, filled, sign-ups, weekdays worked) are in data.ts. Modes and states worded for shifts are shiftBidModes and shiftBidStates in src/tokens/bidding.ts. The --bidding-* variables are listed on Vacation Bidding.</Text>
      </Section>

      <Section id="guidelines" title="Guidelines">
        <DoDont
          doItems={[
            'Show the time left in the bid wherever the bid appears.',
            'In turn-based bids, show whether each shift is Available or Full, with its places filled, before people select it.',
            'Show the shift’s hours on the calendar, and only the days it is worked.',
            'Let people see who else signed up for a shift.',
            'Offer arrows next to drag and drop, so ranking works without a mouse.',
            'Ask before Skip turn, and say that it can’t be undone.',
            'Show the alerts a shift sets off before it is added: the small Alerts for 1 to 3, the Sign-Up Alerts table for more.',
            'Lock a bid as soon as changes end: turn-based when the employee submits, all at once when the window closes or the bid is taken down.',
          ]}
          dontItems={[
            'Offer Select Shift on a full shift.',
            'Show places filled in an open all-at-once bid. Nothing is filled until it closes.',
            'Let people change a submitted turn-based bid: no selecting or re-ranking. They can only withdraw shifts.',
            'Treat an empty Submit as skipping a turn. Offer Skip turn instead, so the choice is explicit.',
            'Show Approved or Rejected on an all-at-once bid before its window closes and a scheduler decides.',
            'Show selected shifts as approved. Keep them dashed until the bid closes.',
            'Offer an Add Request form. Shift bids only have the shifts on offer.',
          ]}
        />
      </Section>

      <Section id="figma" title="Figma reference" description="Frames this page was built from.">
        <Stack gap="md">
          {([
            ['shift-bidding-turn-based-empty.png', 'Sign-Ups, Shift Bids: Winter Coverage 2026, Your Turn. Turn-Based Bid Submission with an empty box for selected shifts, and the shifts on offer with Available or Full, dates, places filled, Sign-Ups and Select Shift. Day Patrol is open with Add a note and a two-week calendar of 08:00–17:30 shifts.'],
            ['shift-bidding-turn-based-ranked.png', 'Turn-based, three shifts selected and ranked with handles, arrows and delete; the shifts on offer show 1st, 2nd and 3rd Choice. The list item says Selected: 3.'],
            ['shift-bidding-turn-based-pending.png', 'Turn-based, Pending: “Your selection is locked in. You picked 3 shifts in ranked order.” Rows with delete and expand only, Submitted on and Edit at the bottom (the guide now has neither: Submitted on isn’t stored, and submitted turn-based bids are read-only).'],
            ['shift-bidding-queued.png', 'Queued: “You are currently in queue. There are 3 employees ahead of you. You will be notified once it is your turn.” No shifts on offer.'],
            ['shift-bidding-all-at-once-empty.png', 'All at once, Open: All-at-once Bid Submission with an empty box, and Day Patrol open with its note shown as a quote with Edit.'],
            ['shift-bidding-all-at-once-ranked.png', 'All at once, three shifts ranked with handles, arrows and delete, and 1st, 2nd and 3rd Choice on the shifts on offer.'],
            ['shift-bidding-all-at-once-pending.png', 'All at once, Pending: the ranked shifts read-only, “you can add or remove shifts and set their rankings”, and Select Shift still on the shifts not picked.'],
          ] as const).map(([file, alt]) => <img key={file} src={`${import.meta.env.BASE_URL}figma/${file}`} alt={alt} className={classes.figma} />)}
        </Stack>
      </Section>
    </>
  )
}
