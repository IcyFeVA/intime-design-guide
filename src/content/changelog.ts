import { findPage, inSite } from './pages'

export interface ChangelogEntry {
  date: string
  /** Page path from the registry, or `null` for guide-wide changes */
  page: string | null
  summary: string
  /** Optional itemised details */
  changes?: string[]
}

/** Newest first. Add an entry whenever a Figma frame updates a page or token. */
export const changelog: ChangelogEntry[] = [
  {
    date: '2026-12-08',
    page: null,
    summary: 'Vacation and Shift Bidding, turn-based: a withdrawn request or shift is removed from the list, and withdrawing the last one makes the bid Withdrawn.',
    changes: [
      'Withdrawn requests and shifts aren’t kept, so the page now looks the same after a reload. The rows below move up a rank.',
      'New bid state, Withdrawn: “You withdrew all your requests, so you won’t get any leave in this bid.” Your turn is over, so nothing can be added. Read-only, with no list; Shift Bidding keeps the shifts on offer listed, read-only.',
      'The Withdraw dialog says when it’s the last one: “your whole bid will be withdrawn”. The Withdrawn badge is now a bid status, in the bid list and the status filter.',
    ],
  },
  {
    date: '2026-12-08',
    page: '/resources/x-ray-mode',
    summary: 'X-ray mode can inspect every element, not just components.',
    changes: [
      'Switch on “Inspect every element” in the X-ray panel to point at spans, divs and cells (outlined in blue): their CSS module classes by name, their props as written (className={classes.code}), their text and the component that renders them. Measuring works between any two elements.',
    ],
  },
  {
    date: '2026-12-08',
    page: '/resources/x-ray-mode',
    summary: 'New page: how to get the most out of X-ray mode, with a toolbar to practice on.',
    changes: [
      'Inspecting a component, measuring distances, finding every use on a page, the keys, and what X-ray doesn’t show.',
    ],
  },
  {
    date: '2026-12-08',
    page: null,
    summary: 'X-ray mode for developers: see which Mantine component or Lucide icon each part of a demo is, with its props and size.',
    changes: [
      'Turn it on with the scan button in the header, or Ctrl/⌘ Shift X. Pointing at a demo outlines the component under the pointer with its name, main props and size in pixels.',
      'Click a component to inspect it: the import, its props written as code (icons included, e.g. leftSection={<CalendarDays size={18} />}), the components around it, its margin, border and padding, Styles API parts, colors and CSS variables. Then point at another component to see the distance between them.',
      'Up and Down move to the parent or the first component inside, Esc deselects. Hold Alt to use the demo, e.g. to open a menu and inspect what’s in it.',
      'With nothing selected, the panel lists every component and icon on the page and the sections they’re in. Point at one to light up every place it’s used. "Outline every component" outlines them all at once.',
    ],
  },
  {
    date: '2026-12-08',
    page: null,
    summary: 'The details panel’s employee list has a search box: type part of a name or rank to filter it, then Enter picks the first match.',
    changes: [
      'Same list in Activity View, Work Scheduling and Employee View, with its groups (Available, With warnings…) and the reason beside each name.',
    ],
  },
  {
    date: '2026-12-08',
    page: '/patterns/activity-view',
    summary: 'Activities have a demand, and only assignments on days with demand move to another group when their times change.',
    changes: [
      'For now, demand is the hours an activity needs worked each day. The Total hours row shows the hours worked against it (“48.0 / 50”), in red when short. Mock demand runs from 10 to 60 hours; night patrol from Monday to Thursday, night supervision, on call and office duty have none.',
      'On a day with demand, changing an assignment’s times moves it out of the demand, to a group of its own. On a day without, it stays on its line and shows its times.',
      'On days without demand a location needs no one, so nothing there counts as understaffed.',
      'More closed (hatched) days: Sector B’s day patrol on Sundays, Sector D’s swing patrol on Mondays and Tuesdays and its night patrol from Monday to Thursday, day supervision at weekends.',
    ],
  },
  {
    date: '2026-12-08',
    page: '/patterns/activity-view',
    summary: 'An assignment at other times than its activity’s set times moves to a group of its own.',
    changes: [
      'Change Day patrol from 07:00–17:00 to 11:00–17:00 and the cell moves to a new “11:00–17:00 Day patrol” group below, with the same location. The grid selection follows it.',
      'These groups show only while someone works those times, and have no needed places. The place left at the set times counts as understaffed.',
      'Extra segments don’t move a cell: it keeps its first segment’s times, and the whole span shows on a second line.',
    ],
  },
  {
    date: '2026-12-08',
    page: null,
    summary: 'Full screen demos keep their demo controls: Reset demo and switches like Turn-based / All at once sit in the header, beside the close button.',
  },
  {
    date: '2026-12-08',
    page: '/patterns/workforce-scheduling',
    summary: 'An assignment can show on the next or previous day while it stays on its own day, like the arrows in the current app.',
    changes: [
      'The first segment’s ⋯ menu in the panel has Show on previous day and Show on next day, then Show on its own day to put it back. Each is one Undo step, and the grid selection follows the cell.',
      'The cell moves to that day’s column, with a round arrow in its bottom-left corner pointing to its own day. Its hours, staffing, warnings and the panel’s date stay on its own day. New Legend row: Shown on another day.',
      'The first segment’s row in the panel says where it shows (“Shown on Tue, Jun 2”). Same in Employee View and Activity View.',
    ],
  },
  {
    date: '2026-12-08',
    page: '/patterns/workforce-scheduling',
    summary: 'The leave form has a Post button: it adds the leave and posts the hours the person will be away as a live shift for sign-up.',
    changes: [
      'One live post per stretch of work the leave takes, with the assignment’s activity and location. Hours already on leave and locked assignments aren’t posted.',
      'The post shows in the open shifts row and adds to the Posts count. Undo removes the leave and the post together.',
      'Post is unavailable, with a tooltip saying why, when the leave takes no working hours.',
    ],
  },
  {
    date: '2026-12-07',
    page: '/patterns/activity-view',
    summary: 'The panel’s Activity list no longer offers FTO (Field training officer); training officers and trainees both work FT.',
    changes: [
      'Same list in Workforce Scheduling and Employee View, and the toolbar’s Activity picker no longer lists FTO.',
    ],
  },
  {
    date: '2026-12-07',
    page: '/patterns/workforce-scheduling',
    summary: 'Each segment can have a reminder, shown as a bell, and task reminders can require acknowledgment and escalate.',
    changes: [
      'Each working segment’s ⋯ menu in the panel has Add reminder… (Edit reminder… once it has one). The dialog sets when it goes out (15 minutes to 12 months before), Acknowledgment required and Escalation (Supervisors punch, Timesheet submission; only with acknowledgment). Remove is in the dialog. Every change is one Undo step.',
      'The segment’s row in the panel shows a bell after its times. In the grid, a cell shows one bell however many of its segments have a reminder, with the OT and OU tags in Compact (Full layout) and Detailed; narrower cells and Stacked show the folded corner instead. New Legend row: Reminder. Same in Employee View and Activity View.',
      'Each reminder card in the Add task dialog (Attachments tab and Calendar) has the same acknowledgment and escalation fields, below Repeats, and the same lead times after Day of event. A scheduler’s task shows them read-only.',
      'Mock data: B. Haddad, Mon, Jun 1 (patrol, then an overtime detail, each with a reminder) and every court date.',
      'A segment with an overtime hours modifier shows its code in the overtime color in the panel’s segment list, as its cell does in the grid.',
    ],
  },
  {
    date: '2026-12-07',
    page: null,
    summary: 'Vacation Bidding and Shift Bidding: a new Alerts section, and submitted bids withdraw one request or shift at a time.',
    changes: [
      'Alerts: 1 to 3 alerts show the small Alerts dialog, more than 3 the Sign-Up Alerts table. No alerts, no dialog.',
      'The Withdraw bar at the bottom is gone in both modes. Each ranked request or shift of a submitted bid has Withdraw in place of Delete; it asks first.',
      'Turn-based, a withdrawn request or shift stays in the list with a read-only Withdrawn badge (a new request status). It can’t be added back, and withdrawing all of them doesn’t start the bid over. All at once, a withdrawn shift is removed and can be selected again until the bid closes.',
    ],
  },
  {
    date: '2026-12-07',
    page: '/patterns/vacation-bidding',
    summary: 'Bidding shows alerts before a request or shift is added, and all-at-once bids save every change: no more Submit.',
    changes: [
      'Turn-based: Add Request (and Select Shift on Shift Bidding) first opens Alerts, one line per alert, errors before warnings. Proceed adds it; Cancel goes back.',
      'All at once: Select Shift opens Sign-Up Alerts, a table of every alert by day (Date, Level, Name, Description). Sign up saves the shift right away.',
      'All at once has no Submit and no Edit: the first sign-up makes the bid Pending, and re-ranking and Delete save as you go until the window closes. Deleting the last shift takes the bid back to Open.',
      'Shift Bidding works the same way.',
    ],
  },
  {
    date: '2026-12-04',
    page: null,
    summary: 'The Q2 pages moved to their own site, the Q2 preview. The main guide no longer lists them.',
    changes: [
      'The main guide shows every group except Q2. Its changelog leaves out Q2 entries, and the Brief names the Q2 pages without linking to them.',
      'The Q2 preview, under /preview/, shows only Work Scheduling, Employee View and Activity View, and opens on Work Scheduling.',
    ],
  },
  {
    date: '2026-12-03',
    page: '/brief',
    summary: 'New page under Getting started: The Brief, the project brief for new team members (what newweb is, who it’s for, what the guide covers, how it’s built and where to start).',
  },
  {
    date: '2026-12-03',
    page: null,
    summary: 'Vacation and Shift Bidding: Select Shift is hidden once a bid is submitted. On an all-at-once bid, Edit brings it back to add shifts.',
  },
  {
    date: '2026-12-03',
    page: null,
    summary: 'Status labels are gone: no Draft, Needs review or Confirmed badges on pages, tokens or demos, and no status dots in the sidebar.',
    changes: [
      'Overview no longer has the Know what is ready section.',
      'Changelog: the Submitting Figma frames steps drop the status step.',
    ],
  },
  {
    date: '2026-12-03',
    page: '/patterns/workforce-scheduling',
    summary: 'The demo bar no longer has the Header switch: the old ten-button header is gone, and the demo shows only the current one.',
  },
  {
    date: '2026-12-03',
    page: null,
    summary: 'Target resolution button on the desktop demos of Team View, Location View, Calendar, Approvals, Vacation Bidding and Shift Bidding, as on Work Scheduling: full screen, but no wider than 1512px.',
  },
  {
    date: '2026-12-03',
    page: '/patterns/employee-view',
    summary: 'Employee View gets the View menu and densities, like Work Scheduling and Activity View.',
    changes: [
      'The title row is now the same in all three views: Undo, View, Legend and the panel toggle. In Employee View, View holds just Density (no watches to sort or collapse).',
      'Compact (codes and times), Detailed (activity names and times, overtime split out) and Stacked (a bar per assignment). The week on top stays in place when you switch.',
      'A day with no assignment that holds a task or a note now shows it muted, as in the grid.',
      'Legend lists only the blocks Employee View can show (no open or live shifts) and draws Compact as this view does, with times on one line.',
    ],
  },
  {
    date: '2026-12-03',
    page: '/patterns/activity-view',
    summary: 'Activity View is confirmed.',
  },
  {
    date: '2026-12-03',
    page: '/patterns/activity-view',
    summary: 'Closed days and days that need no one.',
    changes: [
      'A location can be closed for an activity on some days (no day patrol in Sector D at weekends, no night patrol in Sector B on Monday and Tuesday, the office shut at weekends). Its empty cells are hatched and disabled.',
      'Some locations need no one on some days (Sector B’s day patrol at weekends, Sector C’s swing patrol on Sundays, Sector D’s night patrol Monday to Thursday). Their cells are plain empty places: not understaffed, but someone can still be assigned.',
      'The table of places each location needs lists these days.',
      'The Legend leaves out Locked, Task or note, Open shift and Live shift, which this view doesn’t show.',
      'An empty place starts with the last person you selected or picked, when they can take it. Pick someone else, or clear the field, as before.',
    ],
  },
  {
    date: '2026-12-03',
    page: '/patterns/activity-view',
    summary: 'New page: Activity View, who works each activity by location and day.',
    changes: [
      'An Activity picker in the toolbar: the panel’s Activity list under All, where a folder (Patrol shifts) or one activity can be picked. Each activity shown is a group with its set times, locations and total hours.',
      'Locations show a line for each person they need. Needed places that are still empty have a dashed outline and count in Under Staffed.',
      'Click an empty cell, pick the person in the panel (free people first) and Assign. Picking someone who works another assignment then moves them from it; leave and locked assignments stay. Several empty cells take one person at once.',
      'A cell shows the person and the code; times that differ from the activity’s set times get a second line. Selecting a cell outlines the person’s other assignments.',
      'Editing a filled cell works as in Work Scheduling, and the selection follows the assignment when its activity, location or person changes.',
    ],
  },
  {
    date: '2026-12-03',
    page: null,
    summary: 'Vacation and Shift Bidding: when employees can change their bid, per mode. All at once, until the window closes; turn-based, only during their turn, until they submit.',
    changes: [
      'Turn-based: new Approved state (draft). “Scheduler approves” in the demo bar approves the requests, ends the turn and makes the bid read-only.',
      'All at once: “Close window” in the demo bar locks a Pending bid (requests show Pending while a scheduler decides) or expires an unsubmitted one. “Scheduler decides” then approves or rejects each request.',
      'Turn-based: Skip turn on the left of the footer during your turn. It asks first, can’t be undone, and shows the new Skipped state (draft). An empty Submit is never treated as a skip; Submit stays disabled without requests.',
      'Turn-based: a submitted bid is read-only. No Edit, Delete or re-ranking; Withdraw is the only action while a scheduler reviews it.',
      'All at once: a submitted bid shows Delete only in Edit.',
      'Removed “Submitted on” from the Pending footer: the backend doesn’t store the submission date.',
      'The Bid modes table says when each mode allows changes. Card text, the Submit and Withdraw dialogs and the guidelines follow the same rules.',
      'Shift Bidding follows the same rules: a submitted turn-based shift bid hides Select Shift, Edit and note editing, and approved, skipped and closed shift bids keep the shifts on offer listed, read-only. Closed all-at-once bids fill places only once a scheduler decides.',
    ],
  },
  {
    date: '2026-12-03',
    page: null,
    summary: 'The Work in Progress group in the navigation is now called Q2.',
  },
  {
    date: '2026-12-02',
    page: '/patterns/employee-view',
    summary: 'Approvals counts and shows only the requests of the person on screen.',
    changes: [
      'The count on the Approvals button follows the employee picker: S. Kowalski has 3, J. Anderson 1, most people none.',
      'Approvals opens with just that person’s requests, named in its title, with Back to Employee View.',
      'New section: Requests for this person.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/employee-view',
    summary: 'Employee View: a simpler toolbar and its own title.',
    changes: [
      'The demo’s title reads Employee View instead of Work Scheduling.',
      'The Understaffed button and Jump to month are gone. Coverage is checked in Work Scheduling; the month stepper and its picker move through months.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'Legend is its own button again, to the right of the View menu, instead of an item inside it.',
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'Setting an assignment’s Unit to another watch in the panel makes it out of unit, and the person gets a row in that watch too.',
    changes: [
      'In the person’s own row the cell turns striped, as any out of unit assignment. In the other watch’s section the person gets a row of their own with a striped name, showing just the cells they work there, as ordinary assignments. Selecting either cell opens the same day in the panel.',
      'Unit belongs to the whole assignment: picking one sets it on each of its segments. Picking the home unit again removes the extra row.',
      'Staffing follows: the person counts for the watch they work for that day, not their own.',
      'The out of unit banner names the unit: “Working for Swing Patrol (out of unit)”.',
      'Example: S. Thompson (Swing) works for Day Patrol on Wed, Jun 3.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'The panel’s employee menu has Notify in place of Message and Call, and no longer repeats the person’s name as a heading.',
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'The panel shows leave as Day Details does: leave takes precedence over the activities it overlaps, and all-day leave comes first.',
    changes: [
      'All-day leave no longer replaces the day’s assignments. It sits on its own at the top of the panel’s list, with a leave-colored edge, and the activities follow under an “Activities on leave” divider, as “Vacation from: PatD”. In the grid it adds no line: the day’s cells keep their codes and turn the full leave color. Deleting the leave gives them back.',
      'An activity that leave takes part of shows the hours it keeps (“08:00–13:00”) and which leave took the rest (“Sick leave 13:00–16:00”). One that leave takes all of keeps its hours, in the leave fill.',
      'Each leave says what it replaces (“Replaces PatG, PatD”), and an assignment’s total counts the hours worked and on leave across the whole day.',
      'Staffing no longer counts an activity under an all-day leave.',
      'New example: R. Okafor on Wed, Jun 3, with Vac over PatG, which overlaps PatD. T. Nguyen’s all-day Vac on Tue, Jun 2 now sits over PatD, in one cell.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'New section: Punch times. Punched actual times are checked against the agency’s window, start and end separately.',
    changes: [
      'A punch within the window is green with a check, one outside it is red with an alert, and a line under the times says how early or late it was and by how much it missed the window.',
      'Three static examples in the panel’s times card: both accepted, a late punch in, and an early punch in with a late punch out overnight.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'Blank cells start empty, or with the last activity you selected. Segments can overlap and be reordered.',
    changes: [
      'Shorter segment menus: no headings and no History. The first segment’s menu has Move to another day…, Cancel segment and Delete segment, which waits until the segments below it are deleted. Delete assignment is gone from it; the footer’s Delete still removes the whole assignment.',
      'Cancelling an assignment’s first segment cancels the segments below it too, and Restore brings them all back. Leave stays as it is.',
      '+ Set actual is now + Actual.',
      'Reorder an assignment’s segments by dragging them, or with the up and down arrows next to Add segment. The first segment stays first, and the order no longer follows start times.',
      'A segment whose times fall inside another one’s is nested in it instead of refused: it joins that assignment as one of its segments.',
      'A nested segment takes that part of the outer one’s time, so hours count once: PatD 07:00–17:00 with C-AM 10:00–12:00 is 10h in all.',
      'Selecting blank cells before any filled one shows the new assignment empty: one segment with no activity, every field empty, Location included.',
      'After selecting a filled cell or open shift, blank cells start with its activity, with that activity’s usual times and Location. Branch still shows, since nothing is assigned yet.',
      'Picking another branch for a new assignment clears it the same way.',
      'A segment with no activity shows a dashed placeholder in the list. Assign stays disabled until every segment has an activity.',
      'No more note when a segment’s times move it to its own line or join it to another. The list already shows it.',
      'A new segment takes the activity of its assignment’s first segment, not the last one. A segment added before that has an activity takes it once it’s picked.',
    ],
  },
  {
    date: '2026-12-02',
    page: '/patterns/workforce-scheduling',
    summary: 'A calmer header: view settings in one View menu.',
    changes: [
      'The title row keeps Undo and the panel toggle. Sort, Collapse all, Density and Legend move into a View menu between them.',
      'Approvals and Posts show only their icon and count, with the name in a tooltip. Understaffed and Mandate keep their labels.',
      'Header in the demo bar switches between Current and Old, the earlier ten-button header, to compare.',
      'Employee View gets the same header. It has no densities, so Legend stays an icon.',
      'Overnight overlap stays on, and its switch is hidden from the demo bar.',
    ],
  },
  {
    date: '2026-12-01',
    page: '/patterns/workforce-scheduling',
    summary: 'Custom tags belong to a category.',
    changes: [
      'Each tag category starts with its own custom row: Custom vehicle…, Custom radio… and Custom court file…. It replaces the single Custom tag row.',
      'A custom tag keeps its category and shows as “Vehicle · Car 4452”, like a listed tag.',
      'While you search, a category with matches keeps its custom row. When nothing matches, every category offers what you typed.',
    ],
  },
  {
    date: '2026-12-01',
    page: '/patterns/workforce-scheduling',
    summary: 'Empty cells and several selected cells get the Attachments tab.',
    changes: [
      'An empty day holds tasks and a note. Tags and assets still need an assignment. When one is added, the day’s tasks and note move onto it.',
      'With several cells selected, the Attachments tab shows what every cell has. Adding or removing saves on all of them; tags and assets go only on cells with an assignment.',
      'Proposal: an empty day with attachments shows as a muted cell, like a court date, with the first task or the note instead of a code, and the folded corner. A new legend row explains it.',
    ],
  },
  {
    date: '2026-12-01',
    page: null,
    summary: 'Empty & Loading States is hidden from the navigation and search for now.',
  },
  {
    date: '2026-12-01',
    page: null,
    summary: 'The Patterns group is now called MVP. Page links are unchanged.',
  },
  {
    date: '2026-12-01',
    page: null,
    summary: 'Work in Progress moved above Resources in the navigation, and Employee View moved into it after Work Scheduling.',
  },
  {
    date: '2026-12-01',
    page: '/patterns/employee-view',
    summary: 'Employee View is confirmed.',
  },
  {
    date: '2026-12-01',
    page: '/patterns/employee-view',
    summary: 'New page: Employee View, one person’s schedule as a calendar.',
    changes: [
      'A week per row, Monday to Sunday, with each week’s hours and a mark when they go over the weekly cap. A day with several assignments shows one block each.',
      'Months load as you scroll, up to 6 months each way, then Load earlier or Load more. The month on top stays labeled on the left.',
      'The toolbar has a month stepper, Jump to month and an employee picker.',
      'Selecting, the details panel, copy and paste and Undo work as in Work Scheduling.',
      'Understaffed counts the person’s watch for the months on screen, so it changes as you scroll.',
    ],
  },
  {
    date: '2026-12-01',
    page: null,
    summary: 'Vacation and Shift Bidding use the product’s status labels: Approved and Rejected instead of Awarded and Denied, and Missed instead of Expired.',
    changes: [
      'A closed bid lists each ranked request or shift as Approved or Rejected, and the bid list shows “Approved: N”.',
      'Team Bids and View Sign-Ups show Approved, with a check icon. --bidding-awarded-bg and --bidding-awarded-icon are now --bidding-approved-bg and --bidding-approved-icon.',
      'A vacation bid that closed before you submitted is Missed, as for shift bids. The status filter says Missed in both.',
      'Status Badges: removed Awarded and Denied.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'The details panel can be resized.',
    changes: [
      'Drag the panel’s left edge to make it wider, from 380px up to 720px. A line shows on the edge on hover; there is no grip.',
      'Double-click the edge to go back to 380px. The edge also takes the arrow keys when focused.',
      'The panel keeps its width when it closes and opens again. Reset demo restores it.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'Tags and assets are picked from folders, like Activity.',
    changes: [
      'The tag and asset pickers on the Attachments tab show each category as a folder that opens and closes, instead of one long list.',
      'Custom tag sits at the top of the tag list and stays there while you search. It starts a custom tag with what you typed.',
      'Searching matches every word you type, so “vehicle car” finds the cars in the Vehicle folder.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'Hours opens on hover, and a click opens the full Hours summary.',
    changes: [
      'Pointing at Hours shows this period and the next: scheduled, actual, regular, leave, overtime and differential hours, then time bank balances at each period’s end and the weekly cap.',
      'Selecting Hours opens the Hours summary: the last period too, every kind of hours (extra, banked, standby and unpaid as well), the work group, the schedule period and the weekly cap.',
      'Time banks now include the leave banks (Paid time off, Sick time, Vacation), which go down as leave is taken. A balance below zero is red.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'The panel’s Activity, Location, Unit and Hours modifier fields are searchable lists.',
    changes: [
      'Hours modifier is a searchable flat list with the agency’s modifiers: None, pay types such as FTO pay, On call and Travel time, and the overtime ones (“OT · Court”, “OT · Holdover”, “OT · Mandatory 1.5×”…). Searching “overtime” finds every OT modifier. An OT modifier still makes the segment overtime.',
      'Unit uses the same list as the unit picker in the header: a search, then every unit, parents in bold with how many units they hold. There is no Recently used group. Any unit can be picked, parents included.',
      'Searching the unit lists highlights the first unit that matches, not the parent shown above it, so Enter picks it. Opening them highlights the current unit.',
      'Activity lists the codes under group headings: Activities, Shifts (Administration, Court, Patrol shifts) and Leave. Each row shows the code, its name and its usual times (“PatS · Swing patrol 12:00–22:00”). Headings only open and close; the field still shows the code. Blank cells and several cells leave out the leave codes, which have their own entry.',
      'Locations are grouped into sites, areas and posts (Patrol › South Patrol › Sector D). Folders open and close with their chevron, or with the Right and Left arrow keys. Any location can be picked, folders included.',
      'The list opens on the current location, with its folders open. Searching shows every match with the folders above it, dimmed, for context.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'One Activity field (the shift code), and blank cells show every field from the start.',
    changes: [
      'On a day with several assignments, the panel and the grid now select the same one: selecting another line in the grid selects its segment in the panel, and selecting a segment of another assignment in the panel selects its line in the grid.',
      'Blank cells show the segment list too: one PatD segment to start, Add segment for more, and the selected segment’s times and fields below.',
      'Several cells with the same segments (same activities in the same order) show them as one list. Times that differ read “Mixed”. Selecting a segment changes it on every cell, and Add, Delete and Cancel segment act on all of them.',
      'Blank cells get + Set actual too. With several blank days there is no actual date field: each day’s actual times are on that day.',
      'Several cells: the fields show directly under Branch, no longer in a collapsible “Change fields” card. Leave takes their place, as for one cell.',
      'The old Activity field is gone, and Shift code is now labeled Activity, in the panel, the bulk fields and read-only cells. Certification warnings follow it.',
      'Blank cells show Branch, times and all fields right away, in the same order as a filled cell. They start as PatD 07:00–17:00 with its Location, the other fields empty (“Choose…”), so Assign is ready at once. Picking another Activity moves the times and Location along unless you changed them.',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'Assign now saves a new assignment on blank cells. Copying an assignment to other cells has its own button.',
    changes: [
      'Blank cells (one, or several that are all blank) show Branch and Shift. Once a shift is picked, its times and fields appear, and Assign (or Assign to N) saves it. Nothing is saved before that.',
      'A new assignment’s Customer, Hours modifier, Unit and Rank start empty and read “Choose…”. Its Shift field replaces Shift code.',
      'Filled cells and open shifts have no Assign: their changes save as you make them.',
      'Copy to other cells (the copy button in the footer) starts what was assign mode, for one filled cell or open shift. The bar over the grid now says “Copying”.',
      'Several cells that aren’t all blank: Branch and Change fields only. The shift picker and its Assign to N are gone.',
      'The footer only shows the actions that apply.',
    ],
  },
  {
    date: '2026-11-30',
    page: null,
    summary: 'Inputs, selects and date fields now look like default buttons, everywhere.',
    changes: [
      'Inputs, selects and date fields use the default background and border, and the default hover color. Read-only and disabled fields don’t hover.',
      'Menu items and select options share that hover color.',
      'Default buttons use the default text color in light mode (they were black).',
    ],
  },
  {
    date: '2026-11-30',
    page: '/patterns/workforce-scheduling',
    summary: 'Branch for several cells, and times that save field by field.',
    changes: [
      'With several cells selected, a Branch field above Shift sets the branch on all of them; Assign uses it too. On an empty cell, the branch picked goes to the assignment added next.',
      'Start and end each save when you leave the field, for one cell or several.',
      'Locked, out of branch and out of unit banners share one info-colored style. Warnings have no border or hover.',
    ],
  },
  {
    date: '2026-11-28',
    page: null,
    summary: 'Shift and Vacation Bidding: View Sign-Ups shows Pending for everyone not decided yet, instead of an empty status.',
  },
  {
    date: '2026-11-28',
    page: '/patterns/shift-bidding',
    summary: 'Shift Bidding: View Sign-Ups now matches the places filled. Turn-based bids show who already took a place as Awarded; closed bids give a place to everyone who signed up, up to the places there are.',
  },
  {
    date: '2026-11-28',
    page: '/patterns/shift-bidding',
    summary: 'Shift Bidding: open all-at-once bids no longer show places filled or Full, because places only fill when the bid closes. Turn-based and closed bids still show them.',
  },
  {
    date: '2026-11-27',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: a submitted turn-based bid’s rows are read-only until Edit, as in all-at-once bids. Delete shows with the arrows while editing.',
  },
  {
    date: '2026-11-27',
    page: '/patterns/shift-bidding',
    summary: 'Shift Bidding: a submitted turn-based bid’s rows are read-only until Edit, as in all-at-once bids. Delete shows with the arrows while editing.',
  },
  {
    date: '2026-11-27',
    page: '/patterns/shift-bidding',
    summary: 'Shift Bidding approved. Both modes, the shift bid states (including Missed) and the shifts on offer are confirmed.',
  },
  {
    date: '2026-11-27',
    page: '/patterns/shift-bidding',
    summary: 'Shift Bidding: closed bids still list the shifts that were on offer, read-only, so their sign-ups show who was awarded.',
  },
  {
    date: '2026-11-27',
    page: '/patterns/shift-bidding',
    summary: 'New page: Shift Bidding. Employees select shifts on offer, rank them and submit, turn-based or all at once.',
    changes: [
      'Built on the vacation bidding components: the same bid list, ranking, Submit, Edit, Withdraw and warning dialogs.',
      'Shifts on offer show Available or Full, places filled and a sign-ups link that lists who signed up for that shift. Full shifts can’t be selected.',
      'Turn-based bids also offer shifts instead of Add Request. After submitting, Select Shift is gone; you can re-rank or remove shifts.',
      'The calendar under a shift marks only the days it is worked, with its hours. A shift’s note reads as a quote with Edit once saved.',
      'A bid that closed before you submitted is Missed.',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'Copy, paste and Fill work in the grid, and assignments can move to another person.',
    changes: [
      'Right-click › Copy and Paste (or Ctrl/⌘ C and V in the grid) copy cells like a spreadsheet: one cell fills the whole selection, a larger area keeps its shape. The bulk panel’s More › Paste works too.',
      'Fill gives an open shift to people picked from a list: available first, then with warnings, then who is busy and why. Find lists set the order, and Auto Fill picks the best matches.',
      'Picking another employee in the panel moves the selected assignment to them; on an open shift it gives them a place.',
      'After a move to another person or day, the panel follows the assignment to its new cell.',
      'The Branch field saves: another branch makes the assignment out of branch.',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'The details panel’s employee row now works: Hours, Find in schedule and the person menu.',
    changes: [
      'Hours opens a summary: scheduled, overtime and leave hours for this week and this schedule period, the week against the 60h cap, and each time bank’s balance and what it can still take this period.',
      'Find in schedule scrolls the grid to the person’s row and highlights it for a moment, opening their watch if it’s collapsed.',
      'The menu’s View profile opens employee details. Message, Call (with the mobile number) and View schedule are preview only.',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'With several cells selected, “Change fields” has the same fields as one cell and starts open.',
    changes: [
      'Times, actual times, shift code, customer, Bank this time and acting rank join activity, location, hours modifier and unit. Differing values show “Mixed”.',
      'Typing only a start keeps each cell’s own end, and the other way round. Assignments split into several segments keep their times.',
      'Leave opens in its own section and folds “Change fields” away, so the leave form is in view.',
      'Picking a scheduled date moves every selected cell to that day. Picking an actual date sets it on all of them.',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'Overtime and out-of-unit cells show only their icon (clock, arrow), without the “OT” and “OU” text. The legend now scrolls on small screens.',
    changes: [
      'Applies to the grid, the legend and the page’s examples in every view density. Team View and Location View keep the text.',
      'The legend fits the space below its button; its title stays while the list scrolls.',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'Cells with attachments get a folded corner on their bottom right, like a comment in a spreadsheet.',
    changes: [
      'It shows in every view density and on a month (a smaller corner), on people’s cells and open shifts. It stays clear of the ⚠ (top left) and the OT, OU and lock tags (top right).',
      'The cell’s screen-reader label lists what’s attached. New legend row: Attachments.',
    ],
  },
  {
    date: '2026-11-27',
    page: null,
    summary: 'Light and subtle primary buttons, badges and icon buttons now use the theme’s primary colors in every demo.',
    changes: [
      'Their text and icons use the primary text color (before: a near-white cyan in dark mode), and their background and hover use the primary light backgrounds.',
      'Work Scheduling: Add task, Add segment and Set actual in the details panel are primary instead of gray, like Add reminder and Add note in the task form. Empty attachment sections no longer say “None yet.”',
    ],
  },
  {
    date: '2026-11-27',
    page: '/patterns/workforce-scheduling',
    summary: 'The details panel’s Attachments tab now holds an assignment’s tags, assets, tasks and note.',
    changes: [
      'Tags and assets are picked from one searchable list grouped by category (“Vehicle › Car 4417”). Tags can also be custom text. Added items show as removable chips.',
      'Add task opens the Calendar’s task form inside the demo. Tasks list their time, recurrence and reminders; select one to edit it.',
      'Each assignment has one note: a text box that saves when you leave it. It also shows at the end of the Details tab.',
      'Each assignment has its own attachments, and the tab’s count covers all four sections. Locked court dates show the court’s file and note read-only.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: submitted bids can be withdrawn. Withdraw sits on the left of the Pending footer in both modes, is styled as destructive, asks first, and starts the bid over with no requests.',
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: all-at-once bidding approved. All at once, its states (Open, Closed, Expired, Taken Down), the Open, Awarded and Denied request states and every --bidding-* variable are confirmed.',
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: all-at-once bids open View Sign-Ups instead of the Team Bids calendar. Closed, Expired and Taken Down now apply to both modes.',
    changes: [
      'View Sign-Ups lists everyone who signed up in the List Organizer’s order, with their rank. Awarded shows only after the bid closes.',
      'Both modes list one bid per state: Closed (Winter, with Awarded and Denied), Expired (Fall) and Taken Down (Holiday) replace the second open bid.',
      'The Awarded badge uses the award ribbon icon.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: all-at-once bids, from the Figma frames. A switch in the demo bar changes between turn-based and all at once.',
    changes: [
      'Shifts on offer: Select Shift adds one as your next choice; selected ones show “1st Choice”, “2nd Choice”…',
      'States Open, Pending, Closed (each shift Awarded or Denied), Expired and Taken Down. “Close window” and “Take down” in the demo bar show them.',
      'New request states Open, Awarded and Denied, and --bidding-offer-divider and --bidding-choice-text.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: turn-based bidding approved. The page, the Queued, Your Turn and Pending states and the --bidding-* variables are confirmed.',
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'Vacation Bidding: Team Bids, the Add Leave Request dialog from Figma, and confirmations for Submit, leaving an unsubmitted bid and Delete.',
    changes: [
      'View Team Bids opens a month or week calendar of awarded and pending leave, with “+N” for busy days and a legend.',
      'New --bidding-awarded-* and --bidding-pending-* CSS variables.',
      'Add Leave Request: date range, start and end time, leave type with the time banks left, and Add a note.',
      'Submit asks for confirmation. Opening another bid or tab with unsubmitted requests warns that they are discarded.',
      'Deleting a request always asks first.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/components/buttons',
    summary: 'Delete and other destructive buttons use the error-light background with error text everywhere.',
    changes: ['The theme applies it to every red Button and ActionIcon (filled or light); see destructiveAction in tokens/colors.ts.'],
  },
  {
    date: '2026-11-26',
    page: '/patterns/vacation-bidding',
    summary: 'New page: Vacation Bidding. Employees wait for their turn, add leave requests, rank them and submit. Turn-based bids first.',
    changes: [
      'Three states with their badges: Queued, Your Turn and Pending.',
      'Rank requests by dragging or with the arrows; open a row to see its note and the requested days on a calendar.',
      'Add or edit a request: leave type, days inside the bid period and an optional note.',
      'New --bidding-* CSS variables.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Proposal: overnight shifts can point into the next day. A shift that ends after midnight stays on its start day, and its cell gets a tip over the next day’s cell.',
    changes: [
      'A highlighted “Overnight overlap” switch above the demo turns it on and off (on by default). Off shows the same shifts as plain cells, as today.',
      'Three examples in the Night watch: D. Murphy Tue and Wed (22:00–08:00) and A. Rossi Thu (23:00–07:00).',
      'Works in Compact, Detailed and Stacked. The tip lets clicks through to the next cell, and on the last day it stays inside the cell.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Several selected cells can now be changed at once: assign one shift to all of them, change a field, add leave or delete them.',
    changes: [
      'A shift picker with “Assign to N” gives every selected person-day the shift in one save. Locked cells and open shifts are skipped, and the status line says why.',
      'A collapsed “Change fields” section sets Activity, Location, Hours modifier or Unit on every selected cell as you pick it. Differing values show “Mixed”.',
      'The footer matches one cell’s: Assign (assign mode with the picked shift), Leave (to every selected day) and more: Load from template, Paste, History and Delete all, which asks first.',
      'The list of selected cells is gone; the grid shows them. The selection hint moved to the empty panel.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Out of branch is simpler: the cell shows only the arrow, and the panel says “Working out of branch”.',
    changes: [
      'Cells drop the precinct’s short name (“84th”) and keep the ↗ arrow, in every view density.',
      'The panel banner reads “Working out of branch”, without the “Open in 84th Precinct” link. The assignment’s first row says “Out of branch”.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Employee search is always visible, out of branch is now editable, and court dates can be locked.',
    changes: [
      'The “Employee” heading and its search button are gone: “Search employees…” sits above the names, one click less. X or Escape clears it.',
      'Out of branch (another precinct) stays muted with “↗ 84th”, but the scheduler can change it. Its banner reads “Working at 84th Precinct (out of branch)”.',
      'New: locked assignments, set outside scheduling, such as court dates. Muted with a lock, read-only in the panel (“Set by Kings County Court. You can’t change it here.”), and skipped by assign mode.',
      'Locked court dates in the demo: T. Nguyen on Wed, S. Kowalski on Tue and L. Garcia on Fri. The legend adds Locked.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'The details panel and the grid now warn about scheduling rules: double booked, already on leave, minimum rest, missing certification and the weekly hours cap.',
    changes: [
      'Warnings sit under the employee row; several collapse to “2 warnings”. Selecting one selects its assignment, which also gets a ⚠ in the list.',
      'Grid cells with a warning get a small ⚠ in their corner, in every view density. The legend explains it.',
      'Warnings never block a change, and they follow edits at once.',
      'New demo days: A. Johnson and J. Anderson on Wed, C. Lee on Fri, Y. Cohen and O. Petrov on Tue. The odd extra assignment in the mock data no longer overlaps the main one.',
      'New section: Warnings.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Assign in the details panel now works: it copies the selected assignment, and every cell you click or drag across gets it.',
    changes: [
      'A bar over the grid shows what you’re assigning, where it came from, and Done. Escape stops too.',
      'A click assigns one cell; a drag or Shift-click assigns a range in one step, which one Undo reverts.',
      'It replaces the clicked cell and anything it overlaps that day. Work at another precinct is skipped, and the status line says why.',
      'Open shifts and live posts fill one place per person on their day, and leave the grid when filled.',
      'New section: Assigning a shift.',
    ],
  },
  {
    date: '2026-11-26',
    page: '/patterns/workforce-scheduling',
    summary: 'Work Scheduling moved to a new Work in Progress group at the bottom of the navigation.',
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'The panel adds leave, and shows work for another unit or precinct.',
    changes: [
      'Leave opens a short form: leave type, then part of the day (a partial leave inside the assignment) or all day (replaces the day’s assignments, with Undo).',
      'A leave segment shows only its times and leave type.',
      'Out of unit: a banner names the unit, and the assignment stays editable.',
      'Out of branch: a banner with “Open in 84th Precinct”, the values as plain text, and nothing can be changed. The grid shows the cell muted with “↗ 84th”, and it no longer counts towards staffing.',
      'Partial leave lowers the staffing hours. New demo days: E. Rodriguez and J. Anderson on Wed, L. Garcia on Tue, D. Patel on Thu.',
      'New sections: Adding leave, and Out of unit and branch. The legend adds Partial leave and Out of branch.',
    ],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'The page is grouped into The grid, The details panel and Reference, and the panel has its own sections, including Typing times.',
    changes: [
      'New sections: What it shows, Assignments and segments, Editing and saving, and Typing times (with fields to try the formats).',
      'Long pages can now group their sections; the table of contents indents the sections under each group.',
    ],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'The details panel shows a person’s whole day, and changes now save and update the grid.',
    changes: [
      'One list of the day’s segments: each assignment’s first segment is the root and the segments that touch it are indented. A segment whose times no longer touch moves to its own line, with a note and Undo.',
      'One form below the list edits the selected segment: scheduled day, times and actual times, then its own shift code, activity, location, customer, hours modifier, time bank (Bank this time), unit and acting rank.',
      'Changes save as you go. Undo in the toolbar and Ctrl/⌘ Z revert them; Reset demo restores the schedule.',
      'Times are typed in plain 24-hour fields, no time picker and no AM/PM: 0830, 830, 8:30 and 17 all work.',
      'Ends before the start run to the next day (“+1”); overlapping or zero-length times aren’t saved; spans over 16h ask “Is that right?”.',
      'An assignment can move to another day (its first segment’s menu, or Scheduled) or be deleted. Add segment works on empty days too.',
      'The title is the person (or “Open shift · Swing Patrol”) with the date below. Notes will join Attachments, so there are two tabs. Branch has its label on top.',
    ],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'The right-click menu has “Add new ruler”, which will add a schedule ruler for the selected days.',
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'The grid’s right-click menu has the real entries: Copy, Paste, Load from template, Pre-fill, Leave, Post, Fill and History.',
    changes: ['Paste is disabled until something is copied.', 'The menu has no title; its accessible name says what it acts on.'],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'Mini cells (narrow columns, e.g. a month) show a clock for overtime, so it no longer relies on color alone.',
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'Right-click a name, a date or selected cells for a menu: Copy, Paste, Fill, Clear and Add new rule.',
    changes: [
      'A right-click selects the row, day or cell first unless it is already selected, so a larger selection stays as it is.',
      'The menu’s title says what it acts on, e.g. “Wed, Jun 3” or “3 days”. The items are preview only.',
      'The Understaffed button uses the error colors.',
    ],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'Renamed Workforce Scheduling to Work Scheduling.',
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'Approvals opens on top of the schedule. Approve requests, then “Back to Scheduling” returns instantly to where you were.',
    changes: [
      'Approvals covers the page below the top bar and opens on the Activity tab.',
      'A “Back to Scheduling” link sits before the Approvals title. It only shows when Approvals is opened from the schedule.',
      'The Approvals button shows the live count of requests still waiting for a decision.',
    ],
  },
  {
    date: '2026-11-25',
    page: '/patterns/workforce-scheduling',
    summary: 'Selected cells stand out more: a thick primary outline over the grid lines, as in a spreadsheet.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/approvals',
    summary: 'Only timesheets link to their source now. Activity and trade requests no longer show “View in Team View”, and leave no longer shows “View in Calendar”.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/approvals',
    summary: 'The Activity, Leave, Timesheets and Trade tabs now match the Unit / Location tabs on Team View: same size, regular weight, and no outline on the active tab.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/team-view',
    summary: 'Expired employees are now called inactive employees. The cell label reads “Inactive”, and the mobile row name adds “Inactive since Jun 3”.',
    changes: [
      'The section is now Inactive employees; its link (?section=expired) still works.',
      'The cell pattern and the Colors page row are labeled Inactive. Variable names stay --schedule-expired-*.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/calendar',
    summary: 'Calendar colors now come from the shift cell colors on the Colors page, with no literal values.',
    changes: [
      '--calendar-task points at --base8 (dark) and --soft8 (light). Light tasks are a little paler.',
      'Pending, sign-ups and holiday variables point at the Pending, Sign-ups and All-day event cells: --background-warning-light, --border-warning-default, --background-primary-light, --background-info-light.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/team-view',
    summary: 'Expired employees and cell patterns are confirmed, including --schedule-expired-hatch and --schedule-expired-text.',
  },
  {
    date: '2026-11-24',
    page: null,
    summary: 'Schedule colors now come from the shift cell colors on the Colors page, with no literal values. Team View has a new Cell patterns section with Copy CSS for each pattern.',
    changes: [
      'Team View: --schedule-regular, --schedule-leave, --schedule-overtime, --schedule-hatch and --schedule-expired-hatch point at cell tokens (dark: --base3, --base5, --deep6, --soft3, --base8; light: --soft3, --soft5, --deep7, --base3, --deep8). Light-mode fills change to match the Colors page.',
      'Team View: Cell patterns shows the mixed-day split, out-of-unit stripes and expired stripes. Copy CSS gives each pattern with the variables it reads.',
      'Colors: Shift cell colors adds stripe tokens to Activity (out of unit/branch) and a new Expired row, for every theme.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/team-view',
    summary: 'New expired state: from an employee’s expiry day on, their cells are hatched in gray with one “Expired” label, in every range and on mobile.',
    changes: [
      'Added the Expired employees section with a demo. Detective Tanaka in Patrol Alpha expires on Wednesday, June 3.',
      'Added --schedule-expired-hatch and --schedule-expired-text (draft).',
      'ScheduleRow and ScheduleMember take an optional expiresOn day.',
    ],
  },
  {
    date: '2026-11-24',
    page: null,
    summary: 'Removed tooltips from the Team View, Location View and Calendar demos: shift cells, toolbar buttons, the phone controls and the navigation rail.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Legend button in the title row: a popover that explains each kind of cell, drawn with the real cells in the current view density.',
    changes: [
      'Scheduled shift, two or more assignments, overtime, runs into overtime, leave, out of unit, open and live shifts.',
      'Names and meanings are draft tokens (legendItems in src/tokens/workforce.ts).',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Understaffed opens Coverage alerts: every watch and day below the minimum in the range, with Post this shift and Find-Fill · Mandatory OT.',
    changes: ['The list comes from the same counts as the watch badges, so it always matches the button’s number. The actions are preview only.'],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'The unit picker (Patrol) lists every unit as an indented tree, with search and recently used units. The employee filter button loses its funnel icon.',
    changes: [
      'Units with sub-units are bold and show how many they have; each level is indented 14px. Recently used units show their parent unit.',
      'Preview only: the demo has data for Patrol, so other units show a hint.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'The employee filter is now a Saved filters menu: All employees, then filters set up in Employee Settings, each with a description and a head count.',
    changes: ['Preview only: All employees stays selected, and the other filters show a hint.'],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'The range menu uses numerals: 1 Day, 1 Week, 2 Weeks, 3 Weeks, 1 Month.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'More ways to sort, and Collapse all / Expand all for the watches.',
    changes: [
      'Sort adds Rank then effective date, Rank then precedence, Precedence, and Precedence then rank, next to Watch order, Name and Rank.',
      'Collapse all (next to Sort) closes every watch and its staffing rows. When all are closed, the button becomes Expand all.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Target resolution button on the desktop demo: full screen, but no wider than 1512px (a 14-inch MacBook), for screenshots at the size we design for.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'One Day view: a single centered column, at most 800px wide, as in the calendar’s day view.',
    changes: [
      'Replaces the “Day view is coming” placeholder. Compact, Detailed and Stacked all work, and the panel and selection work as in the other ranges.',
      'The date header gives the full date, e.g. “Friday, June 5, 2026”.',
      'New token --workforce-day-max-width (800px). The One Day range is a draft until it is approved.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Workforce Scheduling is confirmed, with its tokens: ranges, cell layouts, view densities and --workforce-* variables.',
    changes: [
      'The One Day range is still coming, so it stays a draft.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Stacked view density: every assignment as a plain 16px bar, at any range.',
    changes: [
      'No names, times, codes, tags or icons in the cells. Overtime is a red bar of its own, leave is yellow, out of unit striped and cancelled struck through.',
      'Rows with one assignment are 28px high. More assignments make the row taller; separate assignments still go on the extra line.',
      'Open shifts keep the Open or Live icon in a small dashed outline.',
      'New tokens --workforce-stacked-chip-height (16px) and --workforce-stacked-row-height (28px).',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Detailed view: cells with three assignments, and text that fits narrow days.',
    changes: [
      'K. Brennan (Thu, Jun 4) and P. Fitzgerald (Tue, Jun 2) have three assignments in one cell. The row gets taller to fit them.',
      'On narrow days, stacked lines show hours without minutes (“08–12”), so codes and the OT icon are no longer cut off.',
      'Open shifts drop the activity name when days are narrow, and times shrink just above the 96px minimum.',
      'The views table marks where Detailed shows Compact cells because the days are too narrow.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'View densities: Compact is the new default, and Detailed shows activity names and times.',
    changes: [
      'Compact is the grid as it was: shift codes in every cell.',
      'Detailed shows each assignment’s activity and times, as in the calendar. Overtime gets its own red container with an OT tag instead of a diagonal; two or more assignments stack as one-line containers.',
      'Detailed needs days at least 96px wide (usually one week). Narrower days show Compact cells.',
      'New tokens --workforce-detailed-chip-height (44px) and --workforce-detailed-row-height (56px). Stacked is still coming.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Employee search moved from the toolbar to the “Employee” header, and clicking “Employee” no longer selects everything.',
    changes: [
      'The search icon after “Employee” swaps the label for a search field; X or Escape closes it. Filtering comes later.',
      'Ctrl/⌘+A still selects every cell in view.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Names and dates now select, as in a spreadsheet: a name selects the person’s row, a date the whole day, and “Employee” everything. Names no longer open the employee details.',
    changes: [
      'Shift-click, Ctrl/⌘-click and dragging along names or dates select several rows or days.',
      'Space or Enter on a name or date selects it; Ctrl/⌘+Space selects the active cell’s day.',
      'Headers of fully selected rows and days are highlighted.',
    ],
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Tue, Jun 2 now has three open shifts in the demo: Swing Patrol (open), Day Patrol (live) and Night Patrol (open, 2 needed).',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Removed the Today badge from the date row. Today is still shown by its highlighted column header.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Open shifts are no longer pinned: they scroll with the grid. The date row and names stay pinned.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'New Sizing for screens section: how the grid fits every range on screen and when cells switch to Compact or Mini, with examples at 1280, 1512 and 1920px.',
  },
  {
    date: '2026-11-24',
    page: '/patterns/workforce-scheduling',
    summary: 'Mini cells (very narrow days, e.g. a month) are now 32px high, with 44px rows, so more people fit on screen.',
  },
  {
    date: '2026-11-23',
    page: '/patterns/workforce-scheduling',
    summary: 'Every range now fits the width with no sideways scrolling.',
    changes: [
      'Cells pick a layout from the column width: Full, Compact, or Mini (fill, out-of-unit stripes and arrow, no codes).',
      'The name column narrows for very narrow days; rank badges and supervisor icons hide if they don’t fit.',
    ],
  },
  {
    date: '2026-11-23',
    page: '/patterns/workforce-scheduling',
    summary: 'New Workforce Scheduling page (draft): a scheduler’s grid with open shifts, Day, Swing and Night watches and their staffing, cells you can select like a spreadsheet, and a details panel beside the grid.',
    changes: [
      'Click, drag, Shift-click, Ctrl/⌘-click and the keyboard select cells; the panel shows one activity, a new activity or several cells.',
      'Five ranges (Day is coming) and a view density menu (Compact and Stacked are coming).',
      'Added the PatS (Swing patrol) and C-PM (Court, afternoon) shift codes.',
    ],
  },
  {
    date: '2026-11-23',
    page: '/patterns/approvals',
    summary: 'On a phone, Configure visibility and Sort now open full screen below the status bar, with Cancel and Apply at the bottom.',
  },
  {
    date: '2026-11-23',
    page: '/patterns/keyboard-shortcuts',
    summary: 'Keyboard Shortcuts is confirmed again, including the shortcuts panel and its groups.',
  },
  {
    date: '2026-11-23',
    page: '/patterns/keyboard-shortcuts',
    summary: 'The shortcuts modal and panel now share one demo, with a button for each. Removed the Touch devices and Guidelines sections.',
  },
  {
    date: '2026-11-20',
    page: '/patterns/keyboard-shortcuts',
    summary: 'New shortcuts panel for discovering the most used shortcuts. The page is back in review.',
    changes: [
      'Docks to the bottom of the window, with a tab for each place shortcuts work and related shortcuts in columns.',
      'Opens on the current page’s tab, shows the user’s keys and doesn’t block the page.',
      'Ctrl/⌘ / and the user menu now open the panel. Its Customize button opens the shortcuts modal.',
    ],
  },
  {
    date: '2026-11-20',
    page: '/patterns/keyboard-shortcuts',
    summary: 'Keyboard Shortcuts is confirmed, including the default shortcuts.',
  },
  {
    date: '2026-11-20',
    page: '/patterns/keyboard-shortcuts',
    summary: 'New Keyboard Shortcuts page: a modal in Preferences to look up, change and turn off shortcuts.',
    changes: [
      'Search by action or keys, shortcuts grouped by where they work, and a switch to turn them all off.',
      'Recording new keys, with the reason when keys aren’t allowed and a Replace step when another action uses them.',
      'Rules for allowed keys (WCAG 2.1.4), the browser and system keys that are blocked, and the default shortcuts.',
      'Key hints in tooltips and menus with aria-keyshortcuts, and hidden on touch-only devices.',
    ],
  },
  {
    date: '2026-11-20',
    page: null,
    summary: 'Team View and Location View explain the coverage drawer in its own section.',
    changes: [
      'New Coverage drawer section on both pages: an example drawer, its parts and how it opens and closes.',
      'Team View’s Coverage and employee details section is now Employee details.',
    ],
  },
  {
    date: '2026-11-19',
    page: null,
    summary: 'Light background tokens are translucent again. The Figma export had dropped their opacity.',
    changes: [
      'background-*-light is 16% opacity and background-*-light-hover is 20%, in every theme. background-transparent is fully transparent.',
      'The Theme Export downloads include the corrected values.',
      'Alerts, status badges, Approvals and the cell colors use the tokens directly instead of mixing their own tint.',
      'Temporary until the Figma export keeps opacity.',
    ],
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Restored --text-warning-default (#e5b953) and --text-info (#5fb5ff) in Dark, Dusk and Miami Vice to the Figma export values.',
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Miami Vice: --background-info-light now matches Dark (#228be6). Temporary until the next Figma export.',
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Shift cell colors are confirmed.',
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Text warning and text info now match across all six themes. Shift cell labels for pending and all-day events use them.',
    changes: [
      'Dark, Dusk and Miami Vice: --text-warning-default is #8a4700 and --text-info is #075599, the same as the light themes. Temporary until the next Figma export.',
      'Pending cells use --text-warning-default for their label; all-day events use --text-info.',
    ],
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Added the Shift cell colors table: which soft, base and deep token fills each schedule and calendar cell in every theme.',
    changes: [
      'Covers activity, out of unit, leave, overtime, task, sign-ups, all-day event and leave, schedule ruler and pending cells.',
      'Sign-ups, all-day events and pending cells add a border or text token.',
    ],
  },
  {
    date: '2026-11-18',
    page: '/foundations/colors',
    summary: 'Re-imported all six themes from Figma. Each theme adds 24 categorical colors.',
    changes: [
      'New tokens: --soft1 to --soft8, --base1 to --base8 and --deep1 to --deep8, in every theme.',
      'They are listed in the All color tokens table and included in the Theme Export downloads.',
      'Existing theme values are unchanged.',
    ],
  },
  {
    date: '2026-11-18',
    page: '/components/feedback',
    summary: 'Alerts use the theme’s error, warning and info colors.',
    changes: [
      'The background uses the tone’s light color, and the title and icon use the tone color.',
      'Applies to the alert examples and the alert in the delete confirmation.',
      'Removed the alert props table.',
    ],
  },
  {
    date: '2026-11-18',
    page: '/components/status-badges',
    summary: 'Each status group has its own icon shape, so badges stay clear for people who are color blind.',
    changes: [
      'Rejected: cross (was a ban sign). Expired: timer off (was the clock, same as Pending). Missed: calendar with a cross (had no icon). Submitted: paper plane (was a check).',
      'Every status now has an icon, and the table shows each status’s group.',
      'Gray badges (Closed, Full) use the gray text color instead of dimmed text.',
    ],
  },
  {
    date: '2026-11-18',
    page: null,
    summary: 'New theme colors from Figma for status text and borders, in all six themes.',
    changes: [
      'Warning, success, error, info and gray text and borders now use one value per tone: the same in all dark themes and the same in all light themes.',
      'Status badge text reaches 4.7:1 or more in every theme (was as low as 1.9:1 in the light themes).',
      'Dimmed text changes too: #c5d2e0 in dark themes, #3a4753 in light themes.',
    ],
  },
  {
    date: '2026-11-17',
    page: null,
    summary: 'In the full-screen desktop demos (Team View, Location View, Approvals), dialogs and drawers keep their normal size.',
  },
  {
    date: '2026-11-17',
    page: '/patterns/calendar',
    summary: 'Add and the + on a day open a menu: Activity, Leave, Timesheet or Trade Request, or Task.',
    changes: ['In the demo, every item opens the Add task form.'],
  },
  {
    date: '2026-11-17',
    page: '/patterns/calendar',
    summary: 'Busy month cells show two items and a “+N more” button that lists everything on that day.',
  },
  {
    date: '2026-11-17',
    page: '/patterns/team-view',
    summary: 'New Extra rows section: assignments outside a member’s block go to a lighter row under them.',
  },
  {
    date: '2026-11-17',
    page: '/patterns/team-view',
    summary: 'The desktop Sort button opens the Sort dialog, as on Approvals, instead of a dropdown.',
    changes: ['Pick ascending or descending, then a field, and confirm with Apply.'],
  },
  {
    date: '2026-11-17',
    page: '/resources/theme-export',
    summary: 'Theme Export approved and confirmed.',
  },
  {
    date: '2026-11-17',
    page: '/foundations/colors',
    summary: 'Dusk, Miami Vice, Terra and Candy are confirmed. All six themes are now confirmed.',
  },
  {
    date: '2026-11-17',
    page: '/resources/theme-export',
    summary: 'New Theme Export page: copy or download all six themes for Mantine.',
    changes: [
      'Dusk, Miami Vice, Terra and Candy added from Figma as Draft. They also show on the Colors page.',
      'One theme.ts for all themes; colors per theme in intime-themes.css, switched with data-intime-theme on <html>.',
      'Each theme block sets Mantine\'s body, text, border and primary-color variables, so components follow the theme.',
    ],
  },
  {
    date: '2026-11-16',
    page: '/resources/color-vision',
    summary: 'Patterns are quieter and no longer cover the text.',
    changes: [
      'Dots, lines and out-of-unit stripes now have the same strength, so overtime lines no longer look fainter.',
      'A halo in the fill color keeps codes and titles readable on top of a pattern.',
      'One pattern per cell: out-of-unit stripes replace the dots or lines.',
      'Cancelled events have no pattern, so the line through the text stays clear.',
      'OU and OT tags in the calendar have space between them.',
    ],
  },
  {
    date: '2026-11-16',
    page: '/resources/color-vision',
    summary: 'Out-of-unit stripes use a tint of the text color with color-blind friendly colors on, so they show on the blue regular fill.',
  },
  {
    date: '2026-11-16',
    page: '/resources/color-vision',
    summary: 'Color Vision approved.',
  },
  {
    date: '2026-11-16',
    page: '/resources/color-vision',
    summary: 'New Color Vision page: how Team View, Location View and Calendar work for people who are color blind.',
    changes: [
      'Two user settings on top of all themes: color-blind friendly colors and patterns on shift fills.',
      'The user’s setting wins over agency colors. Icons, tags and line styles carry the meaning in every case.',
      'Static Team View and Calendar mocks with the changes applied, and a simulated side-by-side comparison.',
      'Steps, tokens and suggested CSS for developers. Current pages are unchanged.',
    ],
  },
  {
    date: '2026-11-16',
    page: null,
    summary: 'On phones, the sliders button on Team View and Location View opens a filter sheet.',
    changes: [
      'Team View: start date, team, and sort (ascending or descending by team order, name or rank).',
      'Location View: date and location. Posts keep the location’s setup order, so there is no sort.',
      'Changes apply on Done. Cancel or the handle keeps the previous filters.',
    ],
  },
  {
    date: '2026-11-16',
    page: null,
    summary: 'The date buttons on Team View, Location View, Calendar and Approvals open a date picker.',
    changes: [
      'Team View and Location View: one to three weeks pick a start week, and the whole range highlights as you hover. One month picks a month.',
      'Calendar: Month picks a month, Week a week, Agenda a start day for seven days, and Day a single day.',
      'Approvals: pick a start and an end day on a two-month calendar, or a preset such as This week or Last 30 days.',
      'The demo’s “today” (June 5, 2026) is ringed in every picker.',
    ],
  },
  {
    date: '2026-11-16',
    page: '/patterns/approvals',
    summary: 'Approvals approved.',
  },
  {
    date: '2026-11-16',
    page: '/patterns/approvals',
    summary: 'Activity and trade approvals follow their frames, and Sort is a dialog.',
    changes: [
      'Activity: “Surname · Activity” with the location in the list, and one details list with hours modifier, time bank and banked time. Visibility adds Premium and Time Bank.',
      'Trades: “Surname ⇄ Surname” with both shifts in the list, sender and receiver cards with their own tags and assets, and a notes thread from both employees and the approvers.',
      'A warning icon marks activity and trade requests with alerts. Approvers read “Approved · date”, and your own approval is marked “(you)”.',
      'Sort opens a dialog with ascending or descending and one field. Hidden properties cannot be sorted by. Visibility is kept per tab.',
      'Tabs are in the order Activity, Leave, Timesheets, Trade.',
    ],
  },
  {
    date: '2026-11-16',
    page: '/patterns/approvals',
    summary: 'Leave approvals follow the leave frames.',
    changes: [
      'List items read “Type · Surname” and show the rank. Visibility adds Precedence, and the toolbar adds All Leave Types.',
      'Details: leave request (ID, type, date, hours), employee (unit, branch, rank, precedence), Critical and Warnings alerts, and tracking tags, flat or grouped by label.',
      'Rejected requests show the rejection reason in red at the top. A note written while rejecting becomes the reason.',
      'Pending leave offers Approve and Reject, without Clear.',
    ],
  },
  {
    date: '2026-11-16',
    page: '/patterns/approvals',
    summary: 'New Approvals page: timesheet, leave, trade and activity approvals on desktop and on a phone.',
    changes: [
      'Desktop demo with a list, the open request and an action panel in a Mantine Splitter, so each pane can be resized.',
      'Pending, approved, rejected and unsubmitted states, required approvals, alerts, multi-select with bulk actions, visibility and sort.',
      'Phone demo: list, full-screen details and the actions in a bottom sheet.',
      'New components in src/components/approvals and tokens in src/tokens/approvals.ts. DesktopDemoFrame takes tabs.',
    ],
  },
  {
    date: '2026-11-16',
    page: null,
    summary: 'The desktop demos on Team View, Location View and Calendar use the full width of the page, up to 1920px.',
  },
  {
    date: '2026-11-16',
    page: null,
    summary: 'Code and Figma references are hidden across the guide for now.',
    changes: [
      'The "Using the components" and "Usage in code" sections and the "Show code" toggles are hidden. They can be turned back on with one flag.',
      'The "Figma reference" sections are hidden. They have their own flag.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/calendar',
    summary: 'The map button toggles the legend, on desktop and on the phone.',
    changes: ['The legend is hidden by default and can be shown in any view. On desktop it sits under the toolbar. MapButton takes pressed and label for toggle use.'],
  },
  {
    date: '2026-11-13',
    page: '/patterns/team-view',
    summary: 'Shift cells open the day details.',
    changes: [
      'Clicking a cell in the desktop grid, a mobile week cell or a mobile day bar opens that person’s day on a timeline.',
      'New onChipClick prop on ScheduleGrid and MobileSchedule, and chipDayEvents to build a rough day from a cell.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/day-details',
    summary: 'Day Details approved.',
  },
  {
    date: '2026-11-13',
    page: '/patterns/day-details',
    summary: 'New Day Details page: one person’s day on a timeline, and how leave takes precedence.',
    changes: [
      'Three scenarios from the design: back-to-back activities, leave on one activity that overlaps another, and all-day leave.',
      'New resolveDay helper and DayDetailsModal in src/components/day-details. A 600px modal on desktop, full screen on a phone.',
      'PhoneFrame takes bare to leave out the app header.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/components/status-badges',
    summary: 'Added Missed, dot badges (Live, Closed) and the outline role badge.',
  },
  {
    date: '2026-11-13',
    page: '/resources/changelog',
    summary: 'Changelog approved.',
  },
  {
    date: '2026-11-13',
    page: '/components/status-badges',
    summary: 'Status Badges approved.',
    changes: ['Page and request status tokens are now confirmed.'],
  },
  {
    date: '2026-11-13',
    page: '/components/status-badges',
    summary: 'Status Badges page is now visible, with the new pill badges from the design.',
    changes: [
      'Eleven states: Queued, Pending, Approved, Your Turn, Available, Rejected, Expired, Taken Down, Submitted, Closed and Full.',
      'Each pairs an icon with a label, grouped by color: yellow waiting, teal positive, red negative, blue submitted, gray closed.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/location-view',
    summary: 'Time-of-day cells open the coverage drawer, as in Team View.',
    changes: [
      'The drawer shows the location breadcrumb, the date and the day’s coverage hour by hour. A bottom sheet on a phone.',
      'New useCoverageDrawer hook in src/components/schedule, used by Team View and Location View.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/team-view',
    summary: 'Team View opens coverage details and employee details.',
    changes: [
      'Select a time-of-day cell to open the day’s coverage hour by hour: a side drawer on desktop, a bottom sheet on a phone.',
      'Select a name to see the employee’s rank, team, first day, contact details and employee ID.',
      'ScheduleGrid and MobileSchedule take onRowClick and onCoverageClick. New CoverageDrawer and EmployeeDetailsModal in ScheduleDetails.tsx.',
      'New --schedule-hour-under, --schedule-hour-met and --schedule-hour-over variables.',
    ],
  },
  {
    date: '2026-11-13',
    page: null,
    summary: 'Calendar and Overview approved and set to Confirmed.',
    changes: [
      'Patterns: Calendar. Its --calendar-* tokens are Confirmed too.',
      'Getting started: Overview.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/calendar',
    summary: 'New Calendar pattern, built from the Figma calendar frames.',
    changes: [
      'Month, week, day and agenda views on desktop and on a phone, with today, the current time and pay-period lines.',
      'Event types: activity, overtime, leave and task fills, plus pending, out-of-unit and cancelled. Holidays and sign-ups sit in the all-day area.',
      'Details dialogs for assignments, leave, tasks from a scheduler and sign-ups, and a form to add or edit your own tasks.',
      'New --calendar-* CSS variables. The app frame (DesktopDemoFrame, PhoneFrame) is now shared with Team View.',
    ],
  },
  {
    date: '2026-11-13',
    page: null,
    summary: 'Ten pages approved and set to Confirmed.',
    changes: [
      'Foundations: Typography, Icons, Spacing & Layout, Radius & Elevation and Motion. Their spacing, radius, shadow, breakpoint, z-index and motion tokens are Confirmed too.',
      'Components: Buttons, Forms and Feedback.',
      'Patterns: Empty & Loading States.',
      'Resources: Accessibility.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/location-view',
    summary: 'New Location View pattern, built on the Team View components.',
    changes: [
      'Posts down the side with their hours, one line per position, and surnames in the cells.',
      'Location headers as breadcrumb paths, with coverage above each location.',
      'Co-worker search dims other people and hides posts they are not on.',
      'Mobile week (posts and positions) and day (people on duty), plus a coverage alert for the location furthest below target.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/team-view',
    summary: 'Schedule components generalized for Location View.',
    changes: [
      'ScheduleGrid and MobileSchedule take `sections` (build them with teamSections) instead of `groups`.',
      'The Unit and Location tabs in the demos now open the other page.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/team-view',
    summary: 'New Team View pattern with reusable schedule components and CSS variables.',
    changes: [
      'Desktop grid for one, two or three weeks or a month, with pinned names and dates, a today header, schedule period lines and co-worker search.',
      'Shift cells: regular, leave and overtime fills, diagonal split for mixed days, OT and OU tags, hatching for out of unit, strikethrough for cancelled, overflow rows.',
      'Coverage above each team: bodies, hours and a time-of-day bar.',
      'Mobile week strips and a 24-hour day timeline.',
      '`--schedule-*` CSS variables in src/tokens/schedule.ts.',
    ],
  },
  {
    date: '2026-11-13',
    page: '/patterns/navigation',
    summary: 'New Navigation pattern with a reusable component and CSS variables.',
    changes: [
      'Four variants by role: Scheduler, Administrator, Employee (and Scheduler), Employee only. The role switcher appears only for users with more than one role.',
      'Collapsed rail: icon-only items with tooltips, and dots instead of count badges.',
      'Pinned (page shifts) and overlay (floats over the page) behavior, with a live demo.',
      '`--nav-*` CSS variables in src/tokens/navigation.ts, published on :root and aliased to the theme tokens.',
    ],
  },
  {
    date: '2026-11-12',
    page: '/foundations/typography',
    summary: 'Typography updated to the production typefaces and type scales.',
    changes: [
      'Font families: Roboto (variable; Regular 400, SemiBold 600, ExtraBold 800) as the primary typeface and Cousine (Regular, Bold) for numerical display in the scheduling view.',
      'Heading type scale h1–h6: 25/34, 22/32, 18/28, 12/24 uppercase, 13/20 uppercase, 12/16.',
      'Body type scale xxs–xl (10/13 to 20/32) in Regular, Semi Bold and Semi Bold & Uppercase, with copyable Mantine and CSS snippets.',
      'Guide theme now renders in Roboto and Cousine (replacing Inter and JetBrains Mono).',
    ],
  },
  {
    date: '2026-11-12',
    page: '/foundations/colors',
    summary: 'Colors page streamlined. The Figma token export is now the single source of truth.',
    changes: [
      'Removed the "Figma vs export" comparison: exported values are authoritative.',
      'Removed the draft Department accents, Shift states and Usage in code sections, plus the Patch Notes block.',
      'Primitive palettes no longer carry a "Needs review" status. Page status set to Confirmed.',
    ],
  },
  {
    date: '2026-11-12',
    page: '/foundations/colors',
    summary: 'Imported the dark and light theme tokens from Figma and rebuilt the Colors page after the "Colors (default theme)" frame.',
    changes: [
      'Theme exports stored verbatim in src/tokens/themes/dark.css and light.css; re-exports can be pasted over them.',
      'Theme registry with a page-level theme switcher (Dark, Light). Color-blind safe and High contrast themes are listed as planned.',
      'Sections follow the frame: Main UI colors, Signalling colors (CTA, Success, Warning, Error, Info, plus Indigo and Gray), Signalling colors with example, Text and Borders.',
      'Added Gray scale & neutrals, Primitive palettes and a searchable All color tokens table with per-theme values and WCAG contrast on body.',
      'Swatches copy either var(--token) or the hex value; tooltips show the referenced primitive.',
      'Primitive references (primary, cyan, gray, teal, yellow, red, blue, indigo) resolve to Mantine defaults with primary = cyan.',
    ],
  },
  {
    date: '2026-11-12',
    page: null,
    summary: 'Guide now uses the real InTime tokens and Figma typography.',
    changes: [
      'All exported color tokens are available as CSS variables in both color schemes; guide surfaces, borders and text map to them.',
      'Mantine primary color switched to the cyan CTA ramp; semantic colors mapped to teal, yellow, red and blue.',
      'Page headers restyled to match Figma: red overline, 44px title, 17px description.',
      'Loaded the exact Figma font faces (Inter, Roboto, Inconsolata, Cousine).',
    ],
  },
  {
    date: '2026-11-12',
    page: null,
    summary: 'Scaffolded the InTime design guide.',
    changes: [
      'Dark-first Mantine + Lucide app with a light-mode preview toggle.',
      'Grouped sidebar, ⌘K / "/" search across pages and sections, on-page table of contents and previous/next links.',
      'Draft pages for Foundations, Components, Patterns and Resources, with copy chips, code snippets, live previews, do/don\'t guidance and Figma placeholders.',
      'Draft tokens: public-safety palette, Inter / JetBrains Mono, spacing, radius, elevation, motion, icons and shift states.',
    ],
  },
  {
    date: '2026-11-12',
    page: null,
    summary: 'Project set up for Figma Make: install, dev server, preview and static deploy scripts verified.',
  },
]

/** Entries for this build's site: guide-wide ones, and those whose page is on it. */
export const siteChangelog = changelog.filter((entry) => {
  const page = entry.page ? findPage(entry.page) : undefined
  return !page || inSite(page)
})
