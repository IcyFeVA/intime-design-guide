import { Button, SegmentedControl, Stack, Table, Text } from '@mantine/core'
import { BadgeCheck, Gavel, Lock, UserRoundCheck } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Section from '../../components/Section'
import Preview from '../../components/Preview'
import DoDont from '../../components/DoDont'
import PropsTable from '../../components/PropsTable'
import CopyValue from '../../components/CopyValue'
import RequestStatusBadge from '../components/RequestStatusBadge'
import { DesktopDemoFrame } from '../../components/schedule/ScheduleChrome'
import { TARGET_WIDTH } from '../../tokens/workforce'
import VacationBiddingWorkspace, { BidFilters, SignUpTabs } from '../../components/vacation-bidding/VacationBidding'
import { useVacationBidding } from '../../components/vacation-bidding/useVacationBidding'
import { alertDialogs, bidModes, bidStates, biddingTokens, leaveTypes, teamBidStatuses } from '../../tokens/bidding'
import classes from './VacationBidding.module.css'

const STATUS = {
  'turn-based': 'Preview only. You are John B. McLane, an employee. It is your turn in the Summer Vacation Bid.',
  'all-at-once': 'Preview only. You are John B. McLane, an employee. The Summer Vacation Bid is open for everyone.',
}

/* ------------------------------------------------------------------ */
/* Desktop                                                             */
/* ------------------------------------------------------------------ */

function DesktopDemo() {
  const state = useVacationBidding()
  const queued = state.active?.state === 'queued'
  return (
    <Preview
      flush
      title="Vacation bidding, desktop"
      code={'const state = useVacationBidding()\n\n<DesktopDemoFrame\n  title="Sign-Ups"\n  tabs={<SignUpTabs onOther={…} />}\n  toolbar={<BidFilters state={state} />}\n  …\n>\n  <VacationBiddingWorkspace state={state} />\n</DesktopDemoFrame>'}
    >
      <DesktopDemoFrame
        title="Sign-Ups"
        nav={{ roles: ['employee', 'scheduler'], defaultRole: 'employee', defaultActive: 'sign-ups' }}
        tabs={<SignUpTabs onOther={(tab) => state.leave({ kind: 'tab', tab })} />}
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

export default function VacationBidding() {
  return (
    <>
      <PageHeader />

      <Section id="desktop" title="Vacation bidding" description="Employees bid for time off one after another (turn-based) or all during the same window (all at once). Switch the mode in the demo bar.">
        <div className="page-wide"><DesktopDemo /></div>
        <Stack gap="xs" mt="md">
          <Text size="sm">Vacation Bids is a tab of Sign-Ups. The bids are on the left, one for each state; the open bid is on the right with its period and the time left.</Text>
          <Text size="sm">Click <strong>Add Request</strong>, pick the date range, start and end time and leave type (the time banks show the hours left), and add an optional note. Before a new request is added, <strong>Alerts</strong> lists what it sets off, such as an overdrawn time bank or days short on coverage. Proceed adds it; Cancel goes back to the form. Add as many as you like, rank them, then <strong>Submit</strong>.</Text>
          <Text size="sm">Rank your requests, open a row to see its days, then Submit to see the Pending state.</Text>
          <Text size="sm"><strong>View Team Bids</strong> opens a calendar of the leave other employees bid for, approved and pending.</Text>
          <Text size="sm"><strong>All at once</strong>: Select Shift on the list under the card opens <strong>Sign-Up Alerts</strong>, every alert day by day. Sign up saves the shift right away: there is no Submit. In both modes, the Winter, Fall and Holiday bids show Closed (with Approved and Rejected), Missed and Taken Down.</Text>
          <Text size="sm">Open the Spring Vacation Bid to see the queue. “Next employee done” in the demo bar moves it along until it is your turn.</Text>
          <Text size="sm">After submitting a turn-based bid, <strong>Scheduler approves</strong> in the demo bar ends your turn and locks the bid. All at once, <strong>Close window</strong> ends the bidding (Pending bids wait for the scheduler; with no sign-ups the bid is Missed), then <strong>Scheduler decides</strong> approves or rejects each shift.</Text>
        </Stack>
      </Section>

      <Section id="modes" title="Bid modes" description="A bid is either turn-based or open to everyone at once. The agency picks the mode per bid.">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={140}>Mode</Table.Th><Table.Th>How it works</Table.Th><Table.Th>You can change your bid</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {bidModes.map((mode) => (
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
              {bidStates.map((item) => (
                <Table.Tr key={item.key}>
                  <Table.Td><div style={{ width: 'max-content' }}><RequestStatusBadge stateKey={item.badge} size="sm" /></div></Table.Td>
                  <Table.Td><Text size="sm">{item.modes.map((key) => bidModes.find((mode) => mode.key === key)!.label).join(', ')}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.when}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.panel}</Text></Table.Td>
                  <Table.Td><Text size="sm">{item.list}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Stack gap="xs" mt="md">
          <Text size="sm"><strong>Submit</strong> (turn-based only) stays disabled until there is at least one request. It asks for confirmation first, and no requests can be added afterwards.</Text>
          <Text size="sm"><strong>All at once</strong> has no Submit. The first sign-up makes the bid <strong>Pending</strong>; after that Select Shift, re-ranking and Withdraw stay on until the window closes, and every change is saved right away. Withdrawing from the last shift takes the bid back to Open.</Text>
          <Text size="sm"><strong>Turn-based, Pending</strong> rows are read-only: no Edit, Delete or re-ranking, only Withdraw.</Text>
          <Text size="sm"><strong>Skip turn</strong>, on the left of the footer during your turn, is how an employee says they don’t want leave in this bid. It asks first, because it can’t be undone, then the bid shows <strong>Skipped</strong> and the next employee’s turn starts. Submitting with no requests is never treated as a skip.</Text>
          <Text size="sm"><strong>Withdraw</strong>: once a bid is submitted (or a turn skipped) there is no bar at the bottom. Each ranked request or shift of a Pending bid has its own Withdraw, in place of Delete. It asks first, then removes that one and moves the ones below it up.</Text>
          <Text size="sm"><strong>Turn-based</strong>, a withdrawn request stays in the list, read-only, with a <strong>Withdrawn</strong> badge in place of the button. It can’t be added back, and withdrawing every request doesn’t start the bid over: the turn is over, so the bid stays Pending. A scheduler never approves a withdrawn request. <strong>All at once</strong>, you can select a withdrawn shift again until the bid closes; withdrawing the last one takes the bid back to Open.</Text>
          <Text size="sm"><strong>Turn-based</strong>, a scheduler approves each bid in turn. Then the bid is <strong>Approved</strong> and read-only: no Edit, Delete or Withdraw. The next employee is notified and their turn starts.</Text>
          <Text size="sm"><strong>All at once</strong>, nothing is approved while the window is open. When it closes the bid is read-only and each request shows Pending until a scheduler decides, then <strong>Approved</strong> or <strong>Rejected</strong>. Approved leave goes on the schedule. Who wins depends on the agency’s rules; usually seniority.</Text>
          <Text size="sm">The <strong>Live</strong> badge says the bid window is open. The time left counts down to when the window closes.</Text>
        </Stack>
      </Section>

      <Section id="ranking" title="Ranking requests" description="Your first choice is rank 1. Schedulers grant requests in this order, as far as staffing allows.">
        <Stack gap="xs">
          <Text size="sm"><strong>Drag</strong> a row by its handle, or use the up and down arrows. The arrows are disabled at the top and bottom. With the handle focused, the arrow keys move the row too.</Text>
          <Text size="sm"><strong>The chevron</strong> opens a row: its note, with Edit, and the weeks around the request with the requested days marked “Leave”. They are dashed because nothing is approved yet.</Text>
          <Text size="sm"><strong>The pencil</strong> edits the leave type, days and note. Delete always asks first. Opening another bid or tab with unsubmitted requests shows a warning, because they are discarded.</Text>
          <Text size="sm">A note icon after the leave type says the request has a note.</Text>
        </Stack>
      </Section>

      <Section id="add-request" title="Adding a request" description="A request is a leave type, one or more days inside the bid period, and an optional note.">
        <Table.ScrollContainer minWidth={480} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th w={160}>Leave type</Table.Th><Table.Th>Meaning</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {leaveTypes.map((type) => (
                <Table.Tr key={type.key}>
                  <Table.Td><Text size="sm" fw={600}>{type.label}</Text></Table.Td>
                  <Table.Td><Text size="sm">{type.meaning}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Stack gap="xs" mt="md">
          <Text size="sm">The date picker only offers days inside the bid period. Click a day twice for a single day.</Text>
          <Text size="sm"><strong>Add Request</strong> first opens <strong>Alerts</strong> over the form: one line per kind of alert, errors (red octagon) before warnings (amber triangle), e.g. “Vacation overdrawn (−30.0 hours).” and the days a coverage falls short. Alerts never block: Proceed adds the request, Cancel goes back to the form with everything still filled in. Editing a request doesn’t show them.</Text>
          <Text size="sm">New requests go to the bottom of the list. Move them up if they matter more.</Text>
        </Stack>
      </Section>

      <Section id="all-at-once" title="Shifts on offer" description="In an all-at-once bid the agency offers blocks of leave. Employees select and rank those instead of adding their own requests.">
        <Stack gap="xs">
          <Text size="sm"><strong>Select Shift</strong> adds a shift to your ranked list as the next choice. Selected shifts say which choice they are, e.g. “2nd Choice”, and follow the ranking as you reorder.</Text>
          <Text size="sm"><strong>The chevron</strong> opens a shift: Add a note, and the weeks it covers. Shifts with set hours show them on the calendar instead of “Leave”.</Text>
          <Text size="sm"><strong>Select Shift</strong> opens <strong>Sign-Up Alerts</strong>: a table of every alert, one row per day, with its level (Error or Warning, each with its icon), name and description. Sign up adds the shift and saves it; Cancel leaves the bid as it was.</Text>
          <Text size="sm">There is no Submit: each sign-up, withdrawal and new ranking is saved as you make it, so leaving the bid never discards anything.</Text>
          <Text size="sm">Ranked shifts have no pencil or Delete. <strong>Withdraw</strong> on a row takes you off that shift (it asks first); to change one, withdraw and select another.</Text>
        </Stack>
      </Section>

      <Section id="alerts" title="Alerts" description="Before a leave request or shift is added, the employee sees what it sets off: an overdrawn time bank, days short on coverage, overtime or too little rest. The number of alerts decides the dialog.">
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
          <Text size="sm">The same rule applies in both modes, for Add Request and for Select Shift. Editing an existing request shows no alerts.</Text>
          <Text size="sm"><strong>Alerts never block.</strong> Proceed or Sign up adds it (all at once, saved right away); Cancel goes back without adding anything, and the request form keeps what was filled in.</Text>
          <Text size="sm">Every alert pairs its icon with its level, so errors and warnings don’t rely on color alone.</Text>
          <Text size="sm" c="dimmed">The demo always shows the small Alerts turn-based and the large Sign-Up Alerts all at once, whatever the count.</Text>
        </Stack>
      </Section>

      <Section id="team-bids" title="Team Bids" description="View Team Bids shows who else is off, so employees can pick days that are still likely to be approved.">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th>Status</Table.Th><Table.Th>Meaning</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {teamBidStatuses.map((status) => (
                <Table.Tr key={status.key}><Table.Td fw={600}>{status.label}</Table.Td><Table.Td>{status.meaning}</Table.Td></Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Stack gap="xs" mt="md">
          <Text size="sm">It opens on the first month of the bid. Month shows up to three names a day; “+N” lists everyone on that day. Week shows all of them.</Text>
          <Text size="sm">Approved names come first, then pending, each in alphabetical order.</Text>
          <Text size="sm">All-at-once bids open <strong>View Sign-Ups</strong> instead: everyone who signed up, in the List Organizer’s order, with their rank. Nobody knows who is approved until the bid closes, so everyone shows Pending until then, and Approved after. The button shows how many signed up: “View Team Bids (12)”.</Text>
        </Stack>
      </Section>

      <Section id="component" title="Using the components" description="The demos use the real components in src/components/vacation-bidding.">
        <Text size="sm" fw={600} mb="xs">useVacationBidding</Text>
        <PropsTable rows={[
          { prop: 'setup', type: '(bids: Bid[]) => Bid[]', description: 'Changes the starting bids, e.g. to start with ranked requests or a submitted bid.' },
          { prop: 'activeId', type: 'string', default: "'summer'", description: 'The bid that is open at first.' },
        ]} />
        <Text size="sm" c="dimmed" mt="sm">
          Returns the state every other piece takes as <code>state</code>: the bids, the open bid, its requests in order, filters, a hint for preview-only messages and the actions (save, remove, withdraw, reorder, submit, leave/confirmLeave/cancelLeave, select, skip) and the demo-only steps (advanceQueue, approve, closeWindow, decide, with nextStep saying which one applies).
        </Text>
        <Text size="sm" fw={600} mb="xs" mt="lg">Pieces</Text>
        <PropsTable rows={[
          { prop: 'VacationBiddingWorkspace', type: '{ state }', description: 'Desktop body: the bid list and the open bid.' },
          { prop: 'SignUpTabs', type: '{ onOther }', description: 'Posts, Shift Bids and Vacation Bids.' },
          { prop: 'BidFilters', type: '{ state }', description: 'Search, date range, bid round and status.' },
          { prop: 'BidList / BidListItem', type: '{ state } / { bid, active, onOpen }', description: 'The live bids with their status and how many requests you picked.' },
          { prop: 'BidDetail', type: '{ state }', description: 'Header, the card for your place in the bid, the requests and the bottom bar.' },
          { prop: 'RequestList', type: '{ state, ranking, editable, deletable?, withdrawable?, onEdit, onDelete }', description: 'Ranked rows. ranking adds the handles and arrows; editable adds the pencil; withdrawable (a Pending bid, either mode) shows Withdraw instead of Delete.' },
          { prop: 'RequestCalendar', type: '{ request }', description: 'The weeks around a request with its days marked.' },
          { prop: 'RequestFormModal', type: '{ opened, bid, request?, alertsFor?, onClose, onSave }', description: 'Add Leave Request (or edit): date range, start and end time, leave type with time banks, optional note. alertsFor checks a new request; its alerts open AlertsDialog over the form (Modal.Stack).' },
          { prop: 'OfferedShifts', type: '{ state }', description: 'All at once: the shifts on offer with Select Shift or “Nth Choice”, notes and calendars. Select Shift opens SignUpAlertsModal (all at once) or AlertsDialog (turn-based).' },
          { prop: 'AlertsDialog', type: '{ alerts, stackId?, onClose, onProceed }', description: 'Turn-based: one line per kind of alert (bidAlerts in alerts.ts), Cancel and Proceed. Open while alerts is set.' },
          { prop: 'SignUpAlertsModal', type: '{ shift, alerts, onClose, onSignUp }', description: 'All at once: every alert by day, with Date, Level, Name and Description (signUpAlerts in alerts.ts), Cancel and Sign up. Open while shift is set.' },
          { prop: 'TeamBidsModal', type: '{ bid, opened, onClose }', description: 'Turn-based Team Bids: a month or week calendar of approved and pending leave (teamBidsFor in data.ts). TeamBidsCalendar renders it without the dialog.' },
          { prop: 'ViewSignUpsModal', type: '{ bid, opened, onClose }', description: 'All at once: who signed up, in the List Organizer’s order, with rank and Approved once closed and decided (signUpsFor in data.ts).' },
          { prop: 'SubmitBidModal (turn-based) / LeaveBidModal / SkipTurnModal / WithdrawSignUpModal / DeleteRequestModal', type: '{ opened | request, onClose, onConfirm }', description: 'Warning dialogs before submitting, leaving with unsubmitted requests, skipping a turn, withdrawing one request or shift from a submitted bid (WithdrawSignUpModal: mode, kind) and deleting. Built on ConfirmDialog.' },
        ]} />
        <Text size="sm" c="dimmed" mt="sm">Mock bids and date helpers are in src/components/vacation-bidding/data.ts, mock alerts (bank overdrawn, coverage, overtime, minimum rest) in alerts.ts. Modes, states, leave types and the --bidding-* variables are in src/tokens/bidding.ts. Status badges reuse RequestStatusBadge.</Text>
      </Section>

      <Section id="tokens" title="CSS variables" description="Aliases of theme tokens, so they follow the dark and light themes.">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th>Variable</Table.Th><Table.Th>Value</Table.Th><Table.Th>Usage</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {biddingTokens.map((token) => (
                <Table.Tr key={token.name}>
                  <Table.Td><CopyValue value={`var(${token.name})`} display={token.name} /></Table.Td>
                  <Table.Td><Text size="xs" ff="monospace" c="dimmed">{token.value}</Text></Table.Td>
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
            'Show the time left in the bid wherever the bid appears.',
            'Pair every status with its badge icon: an hourglass for Queued, an arrow for Your Turn, a clock for Pending.',
            'Offer arrows next to drag and drop, so ranking works without a mouse.',
            'Say how many employees are ahead while someone is queued, and that they will be notified.',
            'Ask before removing a request from a submitted bid, because it can’t be added back.',
            'Ask before Skip turn, and say that it can’t be undone.',
            'Show the alerts a request or sign-up sets off before it is added, with the level as an icon and a word.',
            'Save every all-at-once change as it is made: sign-ups, withdrawals and new rankings.',
            'Show the small Alerts for 1 to 3 alerts and the Sign-Up Alerts table for more.',
            'Lock a bid as soon as changes end: turn-based when the employee submits, all at once when the window closes or the bid is taken down.',
          ]}
          dontItems={[
            'Enable Submit with no requests.',
            'Let people change a submitted turn-based bid: no adding or re-ranking. They can only withdraw requests.',
            'Block a request or sign-up because of its alerts. The employee decides.',
            'Add Submit to an all-at-once bid.',
            'Treat an empty Submit as skipping a turn. Offer Skip turn instead, so the choice is explicit.',
            'Show Approved or Rejected on an all-at-once bid before its window closes and a scheduler decides.',
            'Let anyone but the employee whose turn it is change a turn-based bid.',
            'Show requested days as approved. Keep them dashed until a scheduler decides.',
            'Offer days outside the bid period in the date picker.',
          ]}
        />
      </Section>

      <Section id="figma" title="Figma reference" description="Frames this page was built from.">
        <Stack gap="md">
          {([
            ['vacation-bidding-empty.png', 'Sign-Ups, Vacation Bids: Summer Vacation Bid open with Your Turn, no requests yet, Add Request highlighted and Submit disabled.'],
            ['vacation-bidding-one-request.png', 'One request: rank 1, Vacation with a note icon, Jun 15 – Jun 24, 2027, with move, edit, delete and expand buttons. The list item says Selected: 1.'],
            ['vacation-bidding-expanded.png', 'The request opened: its note with an Edit link and a two-week calendar with the requested days marked Leave in a dashed outline.'],
            ['vacation-bidding-ranked.png', 'Three ranked requests: Vacation, Banked OT and Comp Time, with a tip about drag and drop and the arrow buttons.'],
            ['vacation-bidding-pending.png', 'After Submit: Pending badge, “Your selection is locked in. You picked 3 shifts in ranked order.”, rows with delete and expand only, Submitted on and Edit at the bottom (the guide leaves out Submitted on: the date isn’t stored).'],
            ['vacation-bidding-queued.png', 'Queued: “You are currently in queue. There are 3 employees ahead of you. You will be notified once it is your turn.”'],
            ['vacation-bidding-add-request.png', 'Add Leave Request dialog: Date Range, Start Time 00:00 and End Time 24:00, a box with Leave Type and the time bank hours left (Comp Time 44.0, Vacation 82.0), Add a note, Cancel and Add Request.'],
            ['vacation-bidding-submit-confirm.png', 'Submit Bid dialog with a warning icon: no more leave requests can be added after submitting. Cancel and Confirm.'],
            ['vacation-bidding-leave-warning.png', 'Warning dialog: leaving the page with an unsubmitted bid discards its 2 requests. Cancel and Confirm.'],
            ['vacation-bidding-all-at-once-empty.png', 'All at once, Open: All-at-once Bid Submission with View Team Bids (12), an empty box for selected shifts, and the shifts on offer with Select Shift; one opened with Add a note and a calendar week.'],
            ['vacation-bidding-all-at-once-ranked.png', 'All at once, three shifts selected and ranked with handles, arrows and delete; the shifts on offer show 1st, 2nd and 3rd Choice. The list item says Requests: 3.'],
            ['vacation-bidding-all-at-once-pending.png', 'All at once, Pending: the ranked shifts read-only, “you can add or remove shifts and set their rankings”, and Select Shift still on the shifts not picked.'],
            ['vacation-bidding-team-awarded.png', 'Team Bids dialog, August, Month view: awarded names with an award icon on a solid green fill, “+5” on a busy day, and the Awarded legend.'],
            ['vacation-bidding-team-pending.png', 'Team Bids dialog, August: pending names striped in amber with a dashed outline and a dot, “+N” on busy days, and the Pending legend.'],
            ['vacation-bidding-delete-confirm.png', 'Delete this request? dialog: the action cannot be undone. Cancel and a red Delete button.'],
          ] as const).map(([file, alt]) => <img key={file} src={`${import.meta.env.BASE_URL}figma/${file}`} alt={alt} className={classes.figma} />)}
        </Stack>
      </Section>
    </>
  )
}
