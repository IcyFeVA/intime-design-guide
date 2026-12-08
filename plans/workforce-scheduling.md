# Workforce Scheduling demo: plan

> **Living plan.** Read this first when working on the Workforce Scheduling page. Tick the progress checklist,
> and add to "Later" and "Open questions" instead of starting over. Reference screenshots: `public/figma/workforce-scheduling-*.png`. The details panel's scenarios and review: see "Details panel scenarios" and `plans/workforce-panel-review.md`.

## Start here: remaining steps

**"Continue with the next step" means: build the first unchecked step below.** Each step names where its spec is.
The decisions there are final unless the user changes them; ask only about the open questions a step lists.

Done: 1. panel core · 2. scenarios (leave, out of unit/branch) · 3. assign mode · 4. warnings, plus locked
court dates, out of branch editable and the always-visible employee search · 5. bulk panel · 6. attachments tab · 7. employee row · 8. smaller gaps (reassign, Branch, copy/paste, Fill, follow a move). Details in the "Step N as built"
sections and the 2026-11-26 sections below.

- [x] **5. Bulk panel** (several cells selected). Spec: "Details panel scenarios" → **Bulk**; `plans/workforce-panel-review.md` item 12; screenshot `public/figma/workforce-scheduling-panel-bulk.png`. Replace today's `BulkItems` (list of cells + "Apply to all") in `WorkforcePanel.tsx`:
  - [x] No list of the selected cells. The selection help line ("Shift-click or drag to select several cells") moves to the Blank (`none`) empty state.
  - [x] A shift code picker + "Assign to N": gives every selected person-day the shift in one save (reuse `assignDay`; locked cells and open shifts are skipped, the status line says why).
  - [x] A collapsed "Change fields" section (Activity, Location, Hours modifier, Unit…) that autosaves to every selected cell's segments.
  - [x] Footer: Assign + Leave + ⋯ (Load from template, Paste, History, Delete all with a confirm). Leave adds leave to every selected day; Delete all is one Undo step.
- [x] **6. Attachments tab.** Spec: "Details panel scenarios" → **Tabs and Attachments**, the "Attachments tab (2026-11-25, user)" section; review items 1 and 13; screenshots `-panel-attachments.png` (its free-text inputs are wrong) and `-add-task.png`. Replace the placeholder in `PanelTabs` (`panel/parts.tsx`):
  - [x] Tabs "Details · Attachments (n)", n = all four sections.
  - [x] Four sections, always shown with their count (~~"None yet."~~ dropped 2026-11-27): Tags, Assets, Tasks, Note.
  - [x] Tags and Assets: one grouped, searchable picker ("Vehicle › Lambo 05"); tags only get "Custom…" (turns it into a text input). Added items are removable chips ("Vehicle · Lambo 05 ✕"). Mock categories: tags (Vehicle, Radio, Court file, Custom…), assets (Vehicle, Radio, Body camera…), 3–6 police/fire values each.
  - [x] Tasks: "+ Add task" opens the calendar's `TaskFormModal` (`calendar/CalendarModals.tsx`), which first needs a `contained` option to stay in the demo frame. Added tasks list with their time and reminder count.
  - [x] ~~Notes: add and list notes~~ **One note per assignment** (user, 2026-11-27): just a textarea with a placeholder, saved when the scheduler leaves it; no adding or removing notes. It also shows read-only at the end of the Details tab.
  - ~~Open question~~ Answered 2026-11-27 (user): attachments belong to the **block** (one grid cell); the same asset on two people at once is **allowed, no warning**.
- [x] **7. Employee row** (`panel/EmployeeRow.tsx`). Spec: "Details panel scenarios" → **Employee row**; review item 8.
  - [x] Hours: a popover with this week and this period, overtime and time bank balances (the source of "16 avail." in Bank this time, `bankAvailable` in `panel/options.ts`). Use `workedHours` / `WEEKLY_HOURS_CAP` from `workforce/warnings.ts`.
  - [x] Crosshair = Find in schedule: scrolls the grid to the person's row and highlights it.
  - [x] Chevron menu: Notify (was Message and Call), View profile (opens `EmployeeDetailsModal` with `workforceProfile`, `contained`), View schedule.
- [x] **8. Smaller gaps** (from the "Not yet" lines of steps 1–3; see "Step 8 as built"):
  - [x] Picking another employee in the panel moves the assignment to them (today "Preview only").
  - [x] Save the Branch field.
  - [x] Context menu: Copy/Paste and Fill ~~(could reuse assign mode)~~ (Fill = pick a candidate for an open shift, user 2026-11-27); the others stay preview.
  - [x] Reopen a moved single assignment in the panel after "Move to another day".

All steps are done (plus Employee View, 2026-12-01, and Activity View, 2026-12-03: see their sections). Next: ask the user, or pick from "Later" and "Open questions".

**After each step:** `npx tsc -b` and `npx eslint src` print nothing; check it in the browser (dark and light,
see CLAUDE.md); tick it here; add a "Step N as built" section (what changed, decisions made without the user,
"Not yet"); add a changelog entry at the top of `src/content/changelog.ts` and a page section if users need
to know; update the Workforce row in CLAUDE.md and `.github/copilot-instructions.md`; move new deferred
items to "Later" and new questions to "Open questions".

Open questions that block nothing yet (ask when the step touches them): see "Open questions" below, e.g. leave
approval states, whether all-day leave frees an open shift, the real hours cap and rest minimum.

## Context

InTime needs a desktop demo of the **Workforce Scheduling** view: an advanced Team View for schedulers.
Reference: two user screenshots (the week grid with Day/Swing/Night watches and staffing rows, and the right
"Editing" panel), saved in step 0 as `public/figma/workforce-scheduling-desktop.png` and `-panel.png`.
This first pass is a static, interactive demo page. Cells can be selected like in Excel (single, range, several),
a docked right panel shows the selected activity, and time-of-day cells open the coverage drawer as in Team View.
View densities, the Day view, attachments, notes and most toolbar actions come later, so the code must leave room for them.

## Decisions (confirmed with the user, 2026-11-23)

- **Page**: Patterns group, right after Location View. `/patterns/workforce-scheduling`, "Workforce Scheduling", status `draft`. **Confirmed 2026-11-24** (user approved; tokens confirmed too, except the Day range placeholder and the hidden `panelPlacements`).
- **Frame**: reuse `DesktopDemoFrame` (collapsed AppNav, top bar, title row, toolbar, Target resolution, Full screen, Reset demo). Target resolution (`targetWidth={TARGET_WIDTH}`, 1512px) opens full screen but caps the width, for screenshots at the 14-inch MacBook size. Leave out the screenshot's breadcrumb bar and its "Layout 1 2" control.
- **Visuals**: Mantine + Lucide only. Cells use Team View's `ShiftChip` design, **not** the screenshot's cells. Coverage uses Team View's `BodiesValue` / `HoursValue` / `TimeOfDayBar` and `CoverageDrawer`.
- **Mock dates**: Team View's. Weeks start Monday, `MOCK_TODAY` = Fri, Jun 5, 2026.
- **Grid rows**: (1) a pinned Open shifts row under the dates; (2) collapsible DAY / SWING / NIGHT watch groups with officer count and a daily bodies badge (▼8/9); (3) a collapsible Staffing block per group (Bodies, Supervisors, Hours, Time of day) that shows "▼ 7 days under" when collapsed; (4) rank badge (Cpl, Sgt, Lt) and a supervisor icon by names, plus a highlight on the active cell's row and column headers.
- **Selection** works like Excel on employee cells and filled open-shift cells. Coverage and group rows can't be selected. Empty employee cells can be selected and show a **+ on hover**.
- **Open-shift cells**: Team View chip shape, no fill, dashed border, an icon plus label before the code: `CircleDashed` "Open", `Radio` "Live".
- **Panel**: docked right, so the grid shrinks. Opens on a cell click (on pointer up), closes with its X, and the toolbar toggle does both. It has five modes (see Panel spec).
- **Form**: ~~inputs can be edited locally and reset when the selection changes. **The grid data never changes.**~~ Replaced 2026-11-25 by autosave (see "Details panel scenarios" → Save model and "Step 1 as built"). Assign, Leave, Add segment, Set actual and the icon buttons show a "Preview only" hint (`role="status"` demo bar).
- **Bulk panel**: summary line, a list of the selected cells, shared fields, footer actions.
- **Ranges**: 5 views: 1 Day, 1 Week, 2 Weeks, 3 Weeks, 1 Month (numerals since 2026-11-24, user). ~~**Day is a placeholder** (empty state "Day view is coming")~~ (built 2026-11-24, see "Day view"); the stepper moves one day at a time.
- **View density menu**: ~~Detailed (active); Compact and Stacked disabled, marked "Coming soon".~~ Since 2026-11-24 see "View densities" below. Kept in state, applied as `data-view` on the grid. 5 ranges × 3 densities = 15 combinations eventually. View density (row layout) is separate from chip density, which still follows the range.
- **Toolbar**: mostly visual. Working: range menu, date stepper, Sort (`SortModal`), density menu, panel toggle. Under staffed (5), Posts (2), Mandate and Undo render and show a "Preview only" hint.
- **Employee search** (2026-11-24; changed 2026-11-26, user): the corner header is always the "Search employees…" input (no "Employee" label or search button, one click less). X (shown once there's text) or Escape clears it. The input doesn't filter yet.
- ~~Clicking a name opens `EmployeeDetailsModal`~~ (replaced 2026-11-24: a name selects its row). Clicking a time-of-day cell opens `CoverageDrawer` (`contained`, as in Team View).

## Panel spec (from the panel screenshot)

Width `--workforce-panel-width` (380px) by default, resizable from `--workforce-panel-min-width` (380px) to `--workforce-panel-max-width` (720px) by dragging its left edge (Mantine `Splitter`, no grip; double-click resets), full height of the workspace, left border `--border-default`. A shell with header, body and pinned footer slots. Content is keyed by the selection signature, so the form resets.

1. **Header**: "Editing: Tue, Jun 2, 2026 · Swing Patrol" (open shift) or "Editing: Fri, Jun 5, 2026 · B. Haddad" (assigned), with a dimmed subtitle ("Open shift · 1 of 1 still needed" / "Patrol · Swing watch"). Close `ActionIcon` (X, tooltip "Close panel").
2. **Tabs** (Mantine `Tabs`): Details · Attachments (0) · Notes. Attachments and Notes show short empty states for now.
3. **Details tab**:
   - Employee row: a searchable `Select` employee picker. With no employee it shows a dashed-circle `UserPlus` and "Select employee"; when assigned it shows an initials avatar, name and rank. Next to it: `Button` "Hours" (`Clock`), `ActionIcon` `Crosshair` and `ActionIcon` `ChevronDown`. All have tooltips and are preview-only.
   - Branch `Select`, label inline on the left: "99th Precinct - Brooklyn".
   - Segment card, outlined `--text-primary-default`: a code badge with the `--schedule-regular` fill ("PatS"), the time in mono ("12:00–22:00"), then `Radio` (Post as live), `UserSearch` (Find an employee), `Ban` (Cancel segment) and `Ellipsis`. Below it, a subtle "+ Add segment" button.
   - Times card (bordered): Scheduled (date `Select` "Jun 2"), Start and End (`TimeInput`, `@mantine/dates`), and Hours (read-only, computed). Below it, "+ Set actual".
   - Fields in two columns: Activity (Patrol) | Location (Sector B); Hours modifier (None) + `Checkbox` "Bank this time"; Unit (Swing Patrol) | Rank (acting) (None); Customer (City of New York) at full width.
4. **Footer** (top border): `Button` "Assign" (`Plus`, primary), `Button` "Leave" (default, `Plane`, assigned mode only), and an `Ellipsis` menu (Copy, Swap, Delete; preview-only).

**Modes** (from `derivePanelMode(selection, model)`):

| Mode | What the panel shows | Footer |
| --- | --- | --- |
| `open-shift` | As in the screenshot | Assign, more |
| `assigned` | Employee filled in | Assign, Leave, more |
| `new` (empty cell) | Title "New activity: Fri, Jun 5, 2026 · B. Haddad", employee filled in, a shift code `Select` + times instead of the segment card | Assign, more |
| `bulk` | No tabs. "6 cells selected · 4 activities, 2 empty", a scrollable list (initials, name, date, code chip or "Empty"), shared fields Activity / Location / Hours modifier / Unit | Assign, Leave, more |
| `none` (toggled open, nothing selected) | "Select a cell to see its details." | none |

## Architecture

New folder `src/components/workforce/`. Don't extend `ScheduleGrid`: it is a static `role="table"` used by two confirmed pages.

| File | Role |
| --- | --- |
| `data.ts` | Mock watches, members, open shifts, coverage (see Mock data) |
| `model.ts` | `buildGridModel({ watches, days, collapsed, staffingCollapsed, sort, direction }): GridModel`: a flat `GridRow[]` union (`open`, `group`, `staffing-toggle`, `staffing`, `member`) with the per-day `cells` worked out once, plus `isSelectable(row, day)`. Memoised on the structure, never on the selection. |
| `useGridSelection.ts` | A generic selection and roving-focus hook (below). Knows nothing about workforce data. |
| `WorkforceGrid.tsx` + `Workforce.module.css` | `role="grid"` rendering. Memoised `MemberCell` / `OpenCell` get only primitive props (`chip`, `selected`, `active`, `edges`, `tabStop`, `density`). CSS uses `composes: cell from '../schedule/Schedule.module.css'` (and `dayHeader`, `label`, `coverageCell`, `coverageLabel`, `groupTitle`, `scroller`) to reuse Team View styles. |
| `OpenShiftChip.tsx` | The dashed open/live chip |
| `WorkforcePanel.tsx` | Panel shell, the five modes, `derivePanelMode` |
| `WorkforceChrome.tsx` | Toolbar, density menu, preview-only buttons, panel toggle (`PanelRightOpen`/`PanelRightClose`, `aria-pressed`) |
| `useWorkforceDemo.ts` | Page state + `reset()` (range, anchor, density, sort, collapsed sets, panel, selection, hint) |

**Small changes to shared code** (no behaviour change on existing pages):
- `schedule/ShiftChip.tsx`: add `interactive?: boolean` (default `true`). When false it renders a `span`, `aria-hidden`, and keeps the tooltip. Add `tooltip?: boolean` to turn the tooltip off while dragging.
- `schedule/Coverage.tsx`: add `noun` to `BodiesValue` (for "supervisors").
- `schedule/data.ts`: export `rand`. `rangeDays` / `shiftRange` accept `ScheduleRange | 'day'`.
- `schedule/ScheduleChrome.tsx`: `RangeStepper` gets a day mode (`PeriodPicker {kind:'day'}`, ±1 day, "Previous day"/"Next day"). `PickerMenu` options get an optional `disabled` and `description`; don't set `display:block` on items (CLAUDE.md gotcha).
- `schedule/profiles.ts`: export `build` as `buildProfile` for workforce members.
- `tokens/schedule.ts`: add `PatS` (Swing patrol, 12–22) and `C-PM` (Court, afternoon, 12–16).

**Grid structure and ARIA**
- Columns: `var(--workforce-label-width) repeat(N, minmax(colMin, 1fr))`. Rows use `display: contents`, as in `ScheduleGrid`.
- Order: header, open shifts (up to 2 lines), then per watch: group header, the Staffing toggle and its four rows when expanded, then members (extra lines via `rowLines`). Collapsed rows are not rendered.
- Sticky: corner (top + left, z 5), open-row labels (top offset `calc(var(--workforce-header-height) + line * var(--schedule-row-height))` + left, z 4), day headers (top, z 3), open-row cells (top, z 3), member labels (left, z 1). The header gets an exact `height`. The scroller gets `scroll-padding-top` and `scroll-padding-left` so `scrollIntoView` never hides a cell under the pinned parts.
- ARIA:
  - The grid is `role="grid" aria-multiselectable="true" aria-label="Workforce schedule"`.
  - Day headers are `columnheader` with the full date plus ", today". Each row has a `rowheader` and gridcells.
  - Selectable cells get `aria-selected`. Cells that can't be selected leave it out.
  - Group and Staffing headers contain a button with `aria-expanded`. Names are buttons with `aria-haspopup="dialog"`. Time-of-day cells get `aria-haspopup="dialog"`.
  - A visually hidden `role="status"` announces "6 cells selected".

**Selection model (`useGridSelection`)**
- **State**: `useReducer` holding `{ selected: Set<"row@day">, base, anchor, focus, active }`.
  - `selected = base ∪ rect(anchor, focus)`, filtered by `isSelectable`.
  - The rectangle is measured in rendered-row × day-index space.
- **Mouse**:
  - Click selects one cell.
  - Ctrl/⌘+click toggles a cell and makes it the new anchor.
  - Shift+click extends from the anchor.
  - Drag selects a rectangle: start on `pointerdown`, follow with delegated `pointerover` on `data-row`/`data-day`, end on a window `pointerup`. The grid has `user-select: none`.
  - The panel opens on pointer up, never in the middle of a drag.
- **Keyboard**: one tab stop (roving tabindex), as in the ARIA grid pattern.

  | Keys | Action |
  | --- | --- |
  | Arrows | Move and select, as in Excel |
  | Shift+Arrows | Extend |
  | Home / End | First / last day |
  | Ctrl+Home / End | First / last selectable cell |
  | PageUp / PageDown | Previous / next watch |
  | Ctrl/⌘+A | Select all visible (`preventDefault`) |
  | Space | Toggle the cell |
  | Shift+Space | Select the row |
  | Enter | Open the panel and focus its heading |
  | Escape | First reduces the selection to the active cell, then closes the panel (`stopPropagation` only when handled, so Full screen stays open) |

- Moving with the keyboard never opens the panel. If the panel is already open, its content follows the selection.
- **When the structure changes** (range, date, collapse), compare a row/day signature during render and prune cells that are no longer visible. Don't `setState` in an effect: the `react-hooks` lint rule flags it.
  - Week → month keeps the selection.
  - Next/Previous clears it.
  - Collapsing a group drops that group's cells.
- **Visuals**:
  - A selected cell gets the `--workforce-selected-bg` tint around the chip.
  - `::after` borders driven by `data-edges` draw one outline around each range.
  - The active cell gets a 2px `--workforce-active-outline`.
  - The `Plus` icon fades in on empty cells on hover or when active.
  - The active row and column headers get `--workforce-header-active-*`.
  - Transitions are 220ms `cubic-bezier(0.2, 0, 0, 1)`, turned off under `prefers-reduced-motion`.

**Layout**: inside `DesktopDemoFrame`, a `.workspace` flex row (`min-height: 0`) holds a Mantine `Splitter` (`withHandle={false}`, `lineSize={0}`) with two panes: `.gridArea` (flex `1`) and `WorkforcePanel` (controlled `${panelWidth}px`, `0px` once closed, so the handle hides). The handle is a 0px line with an 8px invisible hit strip and a primary line on hover, focus and drag. Mantine caches the drag handler from the first render, so `onSizeChange` reads no state.
- Only the panel animates (Mantine `Transition`: opacity + `translateX(16px → 0)`, 0ms when `useReducedMotion()`).
- After the panel opens, scroll the active cell into view on the next frame.
- Overlays (`CoverageDrawer` called directly with a `CoverageSelection`, `EmployeeDetailsModal`, `SortModal`) render inside the workspace so they stay contained.

**Tokens: `src/tokens/workforce.ts`** (status `draft`), merged into `cssVariablesResolver` in `src/theme.ts` like the schedule tokens:
- `WorkforceRange = ScheduleRange | 'day'`.
- `workforceRanges`: day is a placeholder; week is 120px / comfortable; 2weeks, 3weeks and month are 56px / compact.
- `ViewDensity = 'detailed' | 'compact' | 'stacked'`.
- `viewDensities`: `{ key, label, description, available }`.
- `--workforce-*` variables (all scheme-independent `var()` aliases, so they go in `variables`):

  | Variable | Value |
  | --- | --- |
  | `--workforce-label-width` | 232px |
  | `--workforce-header-height` | 56px |
  | `--workforce-panel-width` | 380px |
  | `--workforce-selected-bg` | `var(--background-primary-light)` |
  | `--workforce-selected-border` | `var(--border-primary-default)` |
  | `--workforce-active-outline` | `var(--background-primary-filled)` |
  | `--workforce-header-active-bg` | `var(--background-primary-light)` |
  | `--workforce-header-active-text` | `var(--text-primary-default)` |
  | `--workforce-add-icon` | `var(--text-dimmed)` |
  | `--workforce-open-border` | `var(--border-default)` |

**Mock data (`workforce/data.ts`)**
- `Watch { id: 'day'|'swing'|'night'; title; code: PatD|PatS|PatN; members; coverage(day): WatchCoverage }`, where `WatchCoverage` is `DayCoverage` plus `supervisors {have, need}`.
- `WorkforceMember { id, first, last, initials, rank: PO|Cpl|Sgt|Lt, supervisor, chips(day) }`.
- `OpenShift { id, day, watch, code, start, end, status: 'open'|'live', needed }`.
- Day has 12 officers, Swing 10 and Night 10, with realistic names: T. Nguyen, B. Haddad (Swing, with an activity on Fri, Jun 5), Sgt M. Alvarez, and so on.
- Rotation is deterministic, using the exported `rand`, plus a curated week of Jun 1–7. Include leave, overtime, out of unit, Court, Train and two-chip days.
- `bodies.have` and `supervisors.have` are worked out from the chips (not leave, not cancelled), so the badges match the grid. `need` comes from a weekday table. `hours` and `timeOfDay` come from the existing `coverage(seed)`.
- Open shifts: 0–2 a day; Tue Jun 2 is PatS 12:00–22:00, 1 needed.
- Helpers: `daysUnder(watch, days)` and `workforceProfile(id)`.

## Page: `src/pages/patterns/WorkforceScheduling.tsx`

Registry entry after Location View: icon `Grid3x3` (or `TableProperties`), `draft`, `updated` set to today, keywords (workforce, scheduling, select, bulk edit, assign, open shifts, staffing, density).

| Section | id | Content |
| --- | --- | --- |
| Desktop | `desktop` | `.page-wide` > `Preview flush` > the demo |
| Selecting cells | `selection` | Mouse and keyboard table using `ShortcutKeys` |
| Details panel | `panel` | The five modes, what opens and closes it |
| Groups and staffing | `rows` | Open shifts, watch groups, Staffing block, rank marks |
| Views and densities | `views` | 5 × 3 matrix; Day, Compact and Stacked marked "Coming soon" |
| Using the components | `component` | Hidden by `SHOW_CODE`; write it anyway |
| Tokens | `tokens` | `--workforce-*` with `CopyValue` |
| Guidelines | `guidelines` | `DoDont` |
| Figma reference | `figma` | Hidden by `SHOW_FIGMA`; both screenshots, `import.meta.env.BASE_URL` |

Add a changelog entry at the top of `src/content/changelog.ts`.

## Steps and progress (tick as you go in `plans/workforce-scheduling.md`)

- [x] 0. Copy this plan to `plans/workforce-scheduling.md`. Copy the screenshots (`…/images/1.png`, `2.png` from this session) to `public/figma/workforce-scheduling-desktop.png` and `-panel.png`. Add a pointer line to CLAUDE.md "Repo state" and `.github/copilot-instructions.md` ("`plans/workforce-scheduling.md` is the living plan for the Workforce Scheduling page; read it first and update its checklist"). Add a project memory pointing to the plan.
- [x] 1. Tokens: `PatS`, `C-PM`, `src/tokens/workforce.ts`, the `theme.ts` merge.
- [x] 2. Shared changes (ShiftChip, Coverage, data, RangeStepper, PickerMenu, profiles).
- [x] 3. `workforce/data.ts` + `model.ts`. Check headcounts and "days under".
- [x] 4. Static `WorkforceGrid`: sticky rows, collapse, staffing, open shifts, drawer, employee modal.
- [x] 5. `useGridSelection` + memoised cells + selection visuals.
- [x] 6. Workspace layout + `WorkforcePanel` (all five modes, local form state).
- [x] 7. Toolbar, density menu, Day placeholder, `useWorkforceDemo` + Reset demo.
- [x] 8. Page, registry, changelog. Add the component row to the CLAUDE.md building-blocks table and the copilot instructions.
- [x] 9. Verify (below).

## As built (2026-11-23), differences from the plan above

- Demo state and composition live in `workforce/WorkforceDemo.tsx` (no separate `useWorkforceDemo.ts`); the page just renders `<WorkforceDemo />`.
- Search, Sort, View density, Undo and the panel toggle sit on the right of the **title row** (`DesktopDemoFrame` `actions`), so the filter toolbar fits on one row. Below 1300px of toolbar width Approvals/Posts/Mandate show icons only; below 1150px "understaffed" shows only its count (container queries in `Workforce.module.css`).
- No `PickerMenu` or `profiles.ts` changes were needed: the density menu is its own `DensityMenu`, and `workforceProfile(id)` in `workforce/data.ts` builds the employee details.
- B. Haddad is in the **Day** watch (as in the screenshot), PatD Mon–Fri in the week of Jun 1.
- `BodiesValue` got `minimum` (supervisors above need count as on target) besides `noun`.
- `openStatus`, `describeOpenShift` and `workforceTeams` live in `workforce/data.ts` (react-refresh lint: component files export components only).
- Escape: Mantine modals listen on the window in the capture phase, so the grid spreads `selection.escapeProps` (`data-mantine-stop-propagation`) on its focus targets while it needs Escape (several cells selected or panel open). The panel also closes on Escape unless a field or dropdown has focus.
- PageUp/PageDown move 10 rows (not by watch).
- A drag or click reveals the clicked cell after the panel opens (double rAF + `scrollIntoView`); a double click no longer selects page text.
- Page sections: desktop, selection, panel, rows, views, component (hidden), tokens, guidelines, figma (hidden).

## Fit to width and panel placement (2026-11-23, confirmed with user)

Requirement: schedulers see every day of every range without a horizontal scrollbar. Target resolution **1512 × 982** (14-inch MacBook, overlay scrollbars).

- [x] Day columns are `minmax(0, 1fr)` and the grid is `width: 100%`; no minimum column width. `workforceRanges` no longer carries `density`/`columnMin`.
- [x] The grid measures its scroller (`useElementSize`) and picks the **cell layout from the column width**, not the range (`cellLayouts` / `cellLayoutFor` in `src/tokens/workforce.ts`): Full ≥ 96px, Compact 48–96px, Mini < 48px.
- [x] Mini (`ShiftChip` density `mini`, shared): no codes; keeps the fill (incl. diagonal splits), out-of-unit hatching and OU arrow, and a bar for cancelled. Overtime shows a centered clock (`.miniOt`, 2026-11-25, user: color alone isn't enough); above the bar when cancelled. Open shifts show the icon only. Coverage values drop to 11px; hours lose decimals (`HoursValue digits`); the group badge drops its arrow.
- [x] When columns would be < 48px with the 232px name column, the name column switches to `--workforce-label-width-narrow` (168px, set inline on the scroller). Rank badges and the supervisor shield hide via a container query when the name column is under 200px (user: OK to hide them).
- [x] Mini date headers stack the weekday over the date.
- [x] Mini cells are 32px high and rows 44px (`--workforce-mini-chip-height` / `--workforce-mini-row-height`, set as `--schedule-chip-height` / `--schedule-row-height` on the scroller), 2026-11-24.
- Panel placement (docked or drawer) was tried and is **hidden for now** (2026-11-24, user): the panel is always docked and the pin button isn't shown. The code stays for later: `WorkforcePanel` `placement` / `onPlacementChange` (the pin only renders with `onPlacementChange`), `panelPlacements` in `src/tokens/workforce.ts`, `.panel[data-placement='drawer']` CSS. It's not mentioned on the page.
- [x] Page section `sizing` ("Sizing for screens") explains the rule for developers; its example table is computed with `fitColumns` (now in `src/tokens/workforce.ts`, shared with the grid), 2026-11-24.
- Measured at 1512 × 982 in Full screen: week 174px (docked 120), 2 weeks 87 (60), 3 weeks 58 (43, Mini), month 43 (30), all Mini for the month; overflowX = 0 in every case.

Ideas not built yet: collapse the name column to initials; a per-user setting that remembers docked vs drawer; show the drawer over the grid without covering the selected cell (e.g. scroll or flip side).

- Open shifts are **not pinned** (2026-11-24, user): they are the first rows and scroll with the grid. Only the date row and the name column stay pinned.

- Row and column selection (2026-11-24, user): a click on a name selects the person's row (all their lines, via `model.rowGroup`), a click on a date selects that day, the "Employee" corner selects nothing (since 2026-11-24; it holds the search), Open shifts selects all open shifts. Shift/Ctrl/drag extend or add, Space/Enter on a header select it, Ctrl/⌘+Space selects the active cell's day. The date row is part of keyboard navigation (`HEADER_ROW` first in `model.navRows`). Fully selected rows/days highlight their headers. **Names no longer open `EmployeeDetailsModal`**; `workforceProfile` stays in data.ts for when employee details come back (open question where: maybe the panel's chevron button).

## View densities (2026-11-24, confirmed with user)

- [x] **Compact** = the grid as it was (shift codes). It is the default (`DEFAULT_VIEW_DENSITY`) and Reset demo goes back to it.
- [x] **Detailed** = `DetailedChip`: each assignment's activity name (`shiftCodeMap` label) and times, as in the calendar month cells. `chipParts(chip)` (`schedule/data.ts`) splits a cell into parts in time order; a partly-overtime segment becomes the regular part plus an overtime part for its last `PARTIAL_OVERTIME_HOURS` (2). Overtime parts are red (`--schedule-overtime`) with the Clock + OT tag (user: red, not the activity color). Leave covering 24h says "All day".
- [x] One part: two lines (name + tags, times). Two or more parts: one-line bordered containers stacked (name, times, tags). Containers aren't clickable; the cell is the target.
- [x] A separate assignment on the same day still goes to the extra line (user: keep the extra line), not into the same cell.
- [x] Detailed only where the column is Full (≥ 96px, `showsDetailed`, now `cellViewFor`); narrower days show Compact cells (user: fall back). Scroller gets `data-cells="detailed"`, which sets `--workforce-detailed-chip-height` 44px / `--workforce-detailed-row-height` 56px and taller open-shift rows.
- [x] Container queries on `.detailed` (its width ≈ day column − 15px): < 190px stacked lines show codes and tag icons only; < 150px single parts' tags icon only; < 135px stacked lines tighter with 11px times; < 125px stacked lines show hours only ("08–12", `formatHours(…, true)`); < 100px (columns just above 96px) everything tighter. Open chips (`open-chip` container): name hides < 130px, 11px times < 85px. Fixed after review (2026-11-24): codes, the OT icon and times were clipped at 96–120px columns.
- [x] Three assignments in one cell (2026-11-24, user): K. Brennan Thu Jun 4 (C-AM, PatD 12–17, ExP OT) and P. Fitzgerald Tue Jun 2 (Train 08–11, C-PM, PatS 16–22 partly overtime → four containers). The row grows to fit. In the Compact view, Full-layout cells show all codes side by side and Compact-layout cells show two and "…".
- [x] Open shifts in Detailed: icon, Open/Live, activity name over the times (`OpenShiftChip density="detailed"`).
- [x] Page: "Detailed cells" specimens and notes in `views`; tokens; guideline; changelog.
- [x] **Stacked** density (2026-11-24, user): `StackedChip`, the same parts as Detailed (`chipParts`) as plain bars, no text, tags or icons. Each bar 16px (`--workforce-stacked-chip-height`), gap 2px; one-bar rows 28px (`--workforce-stacked-row-height`); more bars make the row taller. Separate same-day assignments stay on the extra line (user). Applies at every width, month included (user; `cellViewFor`). Open shifts keep the Open/Live icon (user). Cancelled = a bar across, as Mini. Kinds show by color and stripes only, no OT/OU marks (confirmed by user, 2026-11-24). Every bar stays 16px, so two bars make a 45px row; most month rows end up 45px (confirmed by user, 2026-11-24). In Stacked the name column has no vertical padding and the cells 5px, so rows stay 28px.

## Day view (2026-11-24, user)

- [x] One Day replaces the placeholder: the same grid with one day column, at most `--workforce-day-max-width` (800px, names included) wide and centered with side borders, like the calendar's day view (user). `WorkforceGrid` fits the columns to `min(width, DAY_MAX_WIDTH)` and sets `data-single-day` on the scroller. The header shows the full date. All three densities work. The Day range token stays `draft` until approved.
- Not built: an hour timeline inside the day (see the prototype screenshot and `calendar/TimeGridView`).

## Sort fields and collapse all (2026-11-24, user, from a screenshot of the current app's sort menu)

- [x] Sort fields: Watch order, Name, Rank, Rank then effective date, Rank then precedence, Precedence, Precedence then rank (`WorkforceSort`, `sortKeys` in `data.ts`). The name breaks remaining ties; Descending reverses the whole list. Members got mock `rankEffective` (day number) and `precedence` (1–5, shared by several people).
- [x] Collapse all / Expand all: an icon button after Sort in the title row (`ChevronsDownUp` / `ChevronsUpDown`, tooltip). It collapses or expands every watch and its staffing block at once. It is a separate button, not part of the Sort modal, because it acts at once while the modal applies on Apply. The title-row icon buttons now have tooltips.

## Saved filters menu (2026-11-24, user, from a screenshot of the current app)

- [x] The Employees picker is `SavedFiltersMenu` (`WorkforceChrome.tsx`): a funnel button "All employees", then "Saved filters" with All employees (dot) and six saved filters (label, description, count) from `savedFilters` in `data.ts`, and a footnote. **No functionality** (user): All employees stays selected; the others show a "Preview only" hint. The old All / Scheduled in range / Supervisors options are gone; `buildGridModel` keeps its `filter` input (the demo passes `'all'`).

- [x] No funnel icon on the saved filters button (user).

## Unit picker (2026-11-24, user, from screenshots of the current app)

- [x] `workforce/UnitPicker.tsx`: a Mantine `Combobox` opened from a "Patrol" button. `Combobox.Search` ("Search units…"), a "Recently used" group (History icon, parent unit dimmed) and "All units" as an indented tree (`unitTree` in `data.ts`; 14px per level; units with sub-units bold with their count; check on the current unit). Hover highlights like the arrow keys. Search filters the list (matches plus their parents; hides Recently used). **No functionality** (user): picking any unit but Patrol shows a "Preview only" hint. Replaces the old Team `PickerMenu` and `workforceTeams`.

## Coverage alerts (2026-11-24, user, from screenshots of the current app)

- [x] The Understaffed button opens `workforce/CoverageAlerts.tsx`, a Mantine `Popover` (`trapFocus`, Escape closes): "Coverage alerts", "Days below the section minimum for Patrol · full unit", then one row per watch-day below the bodies minimum (`model.underAlerts`, by watch then day; `underCount` is its length): red triangle, "Day · Mon, Jun 1, 2026", "6 of 8 minimum scheduled", and two icon buttons with tooltips: Post this shift (`Radio`) and Find-Fill · Mandatory OT (`UserSearch`), filled primary on hover. **No functionality** (user): the actions close the popover and show a "Preview only" hint. Scrolls past 360px (month view).

## Legend (2026-11-24, user, from a screenshot of the current app)

- [x] `workforce/WorkforceLegend.tsx`: a `BookOpen` icon button (tooltip "Legend") between Undo and the panel toggle opens a `Popover` (bottom-end, 440px, `trapFocus`). Each row draws the **real cell for the current view density** (`ShiftChip` / `DetailedChip` / `StackedChip` / `OpenShiftChip`, Full layout) next to its name and meaning. Rows and copy are draft tokens: `legendItems` in `src/tokens/workforce.ts`.
- Only cells the grid shows today are listed (my default; the user didn't pick between leaving them out and "Coming soon" rows). Left out from the current app's legend until the grid shows them: Officer in charge (cross-hatched, shield), On-Call (dashed, phone), Trainee pairing (graduation cap, "Train Meet"), Pending leave request (hourglass badge in the corner), Pre-fill with OT (red border + OT tag), Statutory holiday (Hol badge in the day header), Leave over shift (diagonal stripes, leave icon + label).

## Approvals overlay (2026-11-25, user)

The toolbar's Approvals button opens the Approvals screen on top of the schedule (`DesktopDemoFrame` `overlay` + `overlayOpen`, built with `FramePage`). It covers everything below the top bar, opens on the Activity tab and stays mounted while hidden, so the schedule and the approvals keep their state and switching is instant. A "← Back to Scheduling" link (`FramePage` `back`) sits before the title, only in this case. Focus moves to the back link on open and back to the Approvals button on close; the schedule is `inert` meanwhile. The button's count is the live number of open requests across all tabs. Reset demo closes it.

## Context menu (2026-11-25, user)

- [x] Right-click (or the Menu key / Shift+F10) on a row header, a date header or a selectable cell opens `workforce/GridContextMenu.tsx`, a Mantine `Menu` with `Menu.ContextMenu` around the grid (opens at the cursor). `useGridSelection`'s `onContextMenu` option first selects the row, day or cell unless it is already fully selected (spreadsheet behavior), then reports the target; elsewhere in the grid it suppresses the browser menu. No visible title; the dropdown's `aria-label` says what it acts on ("Wed, Jun 3", "3 days", "M. Alvarez", "4 rows", "12 cells"). Items (from the user's screenshot, 2026-11-25): Copy (Ctrl C), Paste (Ctrl V, disabled until Copy), Load from template…, Pre-fill | Leave, Post, Fill | Add new ruler (a schedule ruler for the selected days; user, menu entry only), History. **No functionality**: each shows a "Preview only" hint.

## Details panel scenarios (2026-11-25, user)

Spec only; nothing built yet. The UI review session (`plans/workforce-panel-review.md`) comes first, then the build.
Prototype screenshot: `public/figma/workforce-scheduling-panel-blocks.png` (J. Anderson, one cell with touching PatD + Spe OT, panel editing three segments, "Over weekly hours cap" banner). More screenshots are coming; add each one to the Screenshot column.

**Assignment rules** (user):
- An assignment is made of **segments**. Segments that **touch** (one ends when the next starts, e.g. PatD 08–16 + Spe OT 16–17) form one **block** = one grid cell (`Chip.segments`).
- A segment that **doesn't touch** (Spe 18–19 after 08–16) is a separate block = an extra grid line (a second `Chip` on that day).
- Segments can be typed into the panel, so the panel has to work out the blocks too.

**Decisions** (user, 2026-11-25):
- **Blank** = panel open with nothing selected (the `none` mode). The empty-cell `new` mode stays as an extra state.
- **Same-day assignments**: the panel shows the person's **whole day as blocks**, whichever grid line was clicked. The clicked block is expanded; the others are collapsed to a summary line.
- **Typed times that no longer touch**: the segment **moves into a new block right away** with an inline note ("Doesn't touch 08:00–16:00. It shows on its own line.") and Undo. Nothing is blocked.
- **Partial leave**: a leave segment **inside the block**, overlapping the base (PatD 08–16 + Sick 13–16). The panel says "5h worked · 3h leave"; the grid keeps the diagonal split (`Chip.partialKind`).
- **Out of unit** (another unit, same precinct): **editable**, with a banner ("Working for Special Ops · out of unit"); the Unit field shows the other unit.
- **Out of branch** (another precinct): **read-only**, with a banner naming the precinct and an "Open in 84th Precinct" link (preview only).
- **Notes** move into the Attachments tab (one tab). Its name is decided in the review session.
- **Field scope** (review item 3):
  - Employee and Branch are shared at the top.
  - Every other field is **per segment**: times, Activity, Location, Hours modifier, Bank, Customer, Unit, Rank (acting). ~~They live inside the selected segment, which expands like an accordion.~~ They're in **one form below the segment list** (changed 2026-11-25, see "Step 1 as built").
  - Checking **Bank this time** reveals a Time bank `Select` (Overtime, Comp Time, Holiday) and "Amount (h) · 16 avail.".
- **Blocks UI** (review item 4; **replaced 2026-11-25** by the indented list, see "Step 1 as built"):
  - One card per block, with a header showing the times and total; collapsed blocks shrink to the header.
  - One "+ Add segment" at the end of the day; the new segment touches the last one, and the times decide the block.
  - Partial leave is an indented row under the segment it overlaps, and the header reads "5h worked · 3h leave".
- **No Times card** (review item 2; **reversed 2026-11-25**: the Times card is back in the form):
  - Times are edited in the expanded segment's row.
  - The date belongs to the block: "Move to another day" moves all its segments, and "+1 day" marks times past midnight.
  - Set actual is per segment: Actual start/end, with the scheduled times dimmed.
- **Save model** (review item 9). This **replaces** "The grid data never changes" from the 2026-11-23 decisions.
  - **Autosave**: a field saves when you leave it. The demo keeps an editable copy of the mock data, so the grid re-splits cells and lines live, toolbar Undo works, and Reset demo restores it.
  - Invalid times aren't saved: the field shows an error and the last valid value is kept.
  - ~~The footer is the same everywhere: **Assign + Leave + ⋯ (History, Delete)**, with buttons that don't apply disabled.~~ Changed 2026-11-30: only the actions that apply show (see "Assign saves a draft, copy to cells").
  - ~~**Assign** on a filled cell copies the shift into an assign mode~~ Moved to the copy button 2026-11-30: click cells to give them the shift, Escape ends it.
  - **Leave** opens an inline leave entry (type, All day or from–to, defaulting to the expanded block).
  - Assign mode replaces a filled cell's assignment (Undo reverts), and a drag assigns a range.
- **Warnings** (review item 7):
  - Four kinds: hours cap, minimum rest, missing qualification, double booked / on leave.
  - They form one stack under the employee row ("2 warnings ›" when there are several), and the block's header gets a ⚠ mark.
  - They never block saving; the grid cell gets a small ⚠ mark.
  - Mock data needs a few people who trigger each one.
- **Out of unit / branch** (review item 10):
  - Out of branch in the grid is a muted cell with a "↗ 84th" tag; out of unit keeps its hatching.
  - The out-of-branch panel shows plain label + value pairs.
  - Banners: "Working for Special Ops (out of unit)" and "Working at 84th Precinct. Only 84th Precinct can change this." + "Open in 84th Precinct".
  - This needs a new legend item (`legendItems`).
- **Bulk** (review item 12):
  - No list of the selected cells.
  - ~~A shift code picker + "Assign to N", then~~ a collapsed "Change fields" section that autosaves to every selected cell. (2026-11-30: all-blank selections get the new-assignment form and "Assign to N" in the footer instead; others only Change fields.)
  - Footer: ~~Assign +~~ Leave + ⋯ (Load from template, Paste, History, Delete all with a confirm).
  - The selection help line moves to the Blank empty state.
- **Tabs and Attachments** (review items 1 and 13). These override the free-text and two-dropdown descriptions in "Attachments tab" below.
  - Two tabs: Details · Attachments (n); the latest note also shows read-only at the end of Details.
  - Tags and assets use one grouped, searchable picker (category › value, Custom… for tags only) and show as removable chips.
  - All four sections are always shown, with "None yet.".
- **Small items** (review items 5, 6 and 11):
  - Segment icons (live, find, cancel) show only on the expanded segment; other rows show just ⋯.
  - Durations read "8h" / "7h 30m", ends past midnight show "+1", and a span over 16h gets a field warning.
  - The header title is the name (or "Open shift · Swing Patrol"), with "Wed, Feb 18, 2026 · Day watch" as the subtitle; "Editing:" is gone.
  - Branch's label goes on top.
- **Employee row** (review item 8):
  - **Hours** opens a popover with the person's hours (week, period, overtime, bank balances, the source of "16 avail.").
  - **Crosshair** = Find in schedule (scrolls to the person's row and highlights it).
  - **Chevron** = a menu of actions: Notify, View profile (`EmployeeDetailsModal`), View schedule.

| # | Scenario | Mock trigger (week of Jun 1–7) | Panel | Screenshot |
| --- | --- | --- | --- | --- |
| 1 | Blank | Panel toggle, no selection | Hint (exists) | |
| 2 | Assignment | B. Haddad, Fri Jun 5, PatD (exists) | One block, one segment. Footer Save, Leave, ⋯ | |
| 3 | Leave | T. Nguyen, Tue Jun 2, Vac (exists) | Leave type, all day or times, approval state. No Activity, Location or Customer. Footer: Cancel leave | |
| 4 | Open shift | Tue Jun 2, PatS 12–22 (exists) | As today: no employee, "1 of 1 still needed" | `-panel.png` |
| 4b | Live post | Tue Jun 2, PatD 07–17 live (exists) | Title names the unit ("Special Ops" in the prototype), subtitle "Live post · 2 of 4 still needed". One segment; fields carry the post's values (Special Event, Barclays Center, OT) | `-panel-live.png` |
| 5 | Partial leave | **new**: E. Rodriguez, Wed Jun 3, PatD 08–16 + Sick 13–16 | Leave segment nested under the base, "5h worked · 3h leave" | |
| 6 | Multiple blocks | **new** (replaces the curated day): J. Anderson, Wed Jun 3, PatD 08–16 + Spe OT 16–17 (block 1), Spe 18–19 (block 2) | Two blocks, touching segments chained; shows the "doesn't touch" note | `-panel-blocks.png` |
| 7 | Out of unit | **new**: L. Garcia, Tue Jun 2, PatD for Special Ops | Banner, editable, Unit = Special Ops | |
| 8 | Out of branch | **new**: D. Patel, Thu Jun 4, at 84th Precinct - Brooklyn | Banner, read-only, "Open in 84th Precinct" | |
| + | New (empty cell) | Any empty member cell | As today | |
| + | Bulk | Several cells | **Built in step 5** (see "Step 5 as built"). Before: list of cells + "Apply to all" fields. Prototype: a hint line, a Shift `Select` + "Assign to 2", then Load from template, Paste, Delete all. Which one wins is review item 12 | `-panel-bulk.png` |

**Block rules**
- Touching = the end time equals the next start time. Sort the segments by start, then chain them.
- A leave segment that overlaps a working segment stays in that block (partial leave).
- A day can have any number of blocks; they're listed by start time.
- A segment whose end is before its start runs overnight (20:00–04:00) and gets a "+1 day" mark.

**Validation states to design**
- End before start where an overnight shift isn't likely. The screenshot shows "20:00–18:00" computed as 22h.
- Working segments that overlap, inside a block or across blocks.
- A zero-length segment.
- Warnings such as the weekly hours cap (see the review doc).

**Model changes for the build**
- `PanelItem 'assigned'` carries all of the day's chips (`blocks`) and the clicked index, so either grid line opens the same panel.
- A `leave` kind for cells that are leave only.
- `Chip` gets optional `unit` (out of unit) and `branch` (out of branch).
- A pure `groupBlocks(segments)` helper in `workforce/model.ts`, shared by the panel and the mock data.
- Out of branch needs its own mark in the grid; only out of unit is hatched today (review item).

### Step 1 as built (2026-11-25): panel core

- [x] Editable data: `applyEdits(edits)` + `ScheduleEdits` / `OpenShiftEdit` / `SegmentDetails` / `WorkforceSegment` in `data.ts`; `openShifts(day, edits)`; `useScheduleEdits` (commit, undo, reset, 50 steps). The demo builds the grid from the edited watches; staffing and alerts follow.
- [x] `groupBlocks` / `flattenDay` / `regroupDay` in `model.ts`. `PanelItem` is now `day` (all blocks + clicked `line` + that line's `chip`) or `open-shift`; the panel is keyed by person and day.
- [x] Panel split into `workforce/panel/`: `DayEditor`, `OpenShiftEditor`, `BlockCard` (block header, rows, expanded segment), `SegmentFields`, `EmployeeRow`, `parts` (footer, tabs), `options`, `format`.
- [x] Times are saved when focus leaves the start/end pair (or on Enter), so changing both doesn't save a half-edit. Changed 2026-11-30: each time saves when focus leaves its own field (one cell and several), so a new start saves before moving on to End.
- [x] Split/join note ("Doesn't touch …" / "Touches …, so it joins that line.") with Undo. Overlap and zero length aren't saved (field error); > 16h warns ("Longer than 16h. Is that right?").
- [x] Block ⋯: Move to another day… (DatePicker popover; the block regroups with that day, an overlap refuses the move) and Delete block. Footer Delete deletes the open block.
- [x] Toolbar Undo works (disabled when there's nothing to undo); Ctrl/⌘+Z outside inputs. Status line copy updated.
- [x] `useGridSelection` got `fallbackRow` (`model.fallbackRow`): when an edit removes or empties a person's extra line, the selection moves to their first line, so the panel stays.
- [x] `formatHour` prints real minutes; `formatDuration` ("7h 30m") in `schedule/data.ts`.
- **Changed after trying it (2026-11-25, user):** the block cards with fields inside the segment were hard to read. Now: **one list** of the day's segments, each block's first segment as the **root** and touching segments **indented** (`CornerDownRight`); a non-touching assignment starts a new root. The root row shows the block total under its times ("12h total · 07:00–19:00") and its ⋯ has Move to another day… / Delete assignment. **One form below the list** for the selected segment: the **Times card is back** (Scheduled = moves the assignment, Start, End, Hours, Set actual), then Shift code, Activity, Location, Customer, Hours modifier + Bank, Unit, Rank. Icons (live, find, cancel) only on the selected row. Files: `panel/SegmentList.tsx`, `panel/TimesCard.tsx` (BlockCard removed). This overrides review items 2 and 4 and the "fields inside the segment" part of item 3.
- **Typed times** (2026-11-25, user): no time picker and no AM/PM. `panel/TimeField.tsx` is a plain `TextInput` (mono, `inputMode="numeric"`, selects on focus) that accepts 8, 0800, 830, 1730, 8:30, 8.30 and 8h30 (`parseTime` in `panel/format.ts`) and tidies to `HH:MM` on blur. Used for Start/End and the actual times.
- **Page regrouped** (2026-11-25, user): Desktop, then groups **The grid** (selection, rows, views, sizing), **The details panel** (`panel` "What it shows", `assignments`, `editing`, `times` "Typing times" with a try-it field) and **Reference** (component, tokens, guidelines, figma). Group headings are registry sections with `'group'` (`s()` in `pages.ts`), rendered as `Section size="display"`; the TOC indents the sections under them.
- Not yet: Branch isn't saved (local state, per day). The employee picker on a day says "Preview only" (reassigning is assign mode, step 3). A collapsed single block isn't reopened automatically after a move. (All done in step 8.)

### Step 2 as built (2026-11-25): scenarios

- [x] `Chip` (`schedule/data.ts`) has `unit` (out of unit) and `branch` (out of branch); `describeChip` names them, `branchShort` gives "84th". `regroupDay` keeps both, and refuses a block that would mix another branch's segments with ours.
- [x] Mock days (week of Jun 1–7): T. Nguyen Tue Vac all day (3), E. Rodriguez Wed PatD 08–16 + Sick 13–16 (5), J. Anderson Wed PatD 08–16 + Spe OT 16–17 and Spe 18–19 (6), L. Garcia Tue PatD for Special Ops (7), D. Patel Thu PatD at 84th Precinct - Brooklyn (8). Random out-of-unit cells name a unit (Special Ops, K9 Unit, Training). `HOME_BRANCH`/`OTHER_BRANCH` in `data.ts`; `branches` in `panel/options.ts` lists both.
- [x] Coverage: out-of-branch cells don't count; a partial leave takes its hours off the working segment (`workingSpans`).
- [x] Grid: out of branch is muted (`--schedule-branch-bg`/`-text`, draft) with "↗ 84th" in ShiftChip, DetailedChip and StackedChip; no OU or OT tag on it. Legend adds Partial leave and Out of branch.
- [x] Panel: `AssignmentBanner` (parts.tsx) for the selected block. Out of unit: "Working for Special Ops (out of unit)", editable, Unit defaults to the chip's unit. Out of branch: "Working at 84th Precinct. Only 84th Precinct can change this." + "Open in 84th Precinct" (preview), `ReadOnlyFields` (label + value pairs), Branch shows the other precinct read-only, rows have no actions, Delete is off. Each block's root row names where it's worked under its times ("↗ Special Ops", "↗ 84th Precinct").
- [x] Leave entry (`panel/LeaveEntry.tsx`), from the footer's Leave: type (leave codes), Part of day (from–to, defaults to the selected block; nests as a partial leave) or All day (replaces this branch's blocks with one 00:00–24:00 leave cell, "Replaces … Undo brings it back."). Cancel/Escape close it; Enter adds.
- [x] A selected leave segment: Times card (no Set actual, no 16h warning) + Leave type only; no live/find/cancel icons. Footer Delete reads "Delete leave" for a leave-only block. 00:00–24:00 shows "All day" (24:00 in the End field; `endValue`, `TimeField` keeps 24:00).
- [x] Page: new sections `leave` "Adding leave" and `elsewhere` "Out of unit and branch"; scenario days listed under Assignments and segments.
- Decided without the user (check): All day **replaces** the day's assignments (Undo restores) rather than nesting a 24h leave in each block. Out of unit is a cell flag, so changing a segment's Unit field doesn't make it out of unit, and Branch still isn't saved (changing it to another precinct would lock the day).
- Not yet: leave approval states (open question); the freed shift after all-day leave doesn't become an open shift.

### Step 3 as built (2026-11-26): assign mode

- [x] Footer **Assign** copies the selected block (all its segments and its out-of-unit flag; never another branch's, Assign is disabled there) into assign mode. On an empty day it first gives that day the watch's regular shift (`watch.code`, `start`–`end`), then starts. While on, the footer button reads **Done assigning** (every panel state, bulk included).
- [x] `workforce/AssignBar.tsx`: a bar floating over the bottom of the grid (`.assignBar` in `WorkforceDemo.module.css`): "Assigning [codes] 07:00–17:00", "From B. Haddad, Fri, Jun 5. Click or drag cells to assign it. Esc stops.", Done. The scroller gets `data-assigning`: people's cells show `cursor: copy` and a dashed outline on hover.
- [x] Cells get the shift through the normal selection: a click, a drag, Shift-click or Enter ends with `onActivate(via, target)`; `useGridSelection` now passes `GridActivation` (`kind` cells/rows/columns and the cells selected then, kept in a layout-effect ref for the end of a drag). Only `cells` activations assign; name and date headers select as usual. One commit per click or drag = one Undo step.
- [x] `assignDay(chips, lines, source)` (`model.ts`): replaces the clicked lines and any of this branch's cells the copy overlaps; another branch's cells stay, and overlapping one skips that day ("works at 84th Precinct then"). Days that already hold exactly this are skipped (`changed: false`), so Ctrl-clicking more cells doesn't re-save earlier ones.
- [x] Open shifts and live posts: `AssignSource.openShift` (`{ id, day }`). Only person-days on the shift's day take it; each fills one place (`OpenShift.filled`, `stillNeeded()` in `data.ts`; `openShifts` drops it at 0, the heading reads "1 of 2 still needed"). When it's filled, assign mode stops.
- [x] Escape ends assign mode first (a window capture listener while it's on), unless a field, dropdown, menu or dialog has focus. Reset demo ends it.
- [x] The status line reports each assign ("Assigned PatD 07:00–17:00 to B. Haddad, Sat, Jun 6. Undo reverts it.", or "to 4 cells") and why cells were skipped.
- [x] Page: new section `assigning` "Assigning a shift" (The details panel group); changelog.
- Decided without the user (check): clicking any person's cell while assigning gives it the shift, so you stop to look around; name/date headers don't assign a whole row or day; an empty day's Assign uses the watch's regular shift rather than asking for a code.
- Not yet: the employee picker in the panel (reassigning a day, or picking who gets an open shift) is still preview only; the context menu's Fill/Paste don't use assign mode; bulk Assign (code picker + "Assign to N") is the bulk step. (Picker, Fill and Paste done in step 8.)

### Step 4 as built (2026-11-26): warnings

- [x] `workforce/warnings.ts`: `dayWarnings(member, day)` returns `ScheduleWarning[]` (`kind`, `title`, `detail`, `blocks` = the day's cells it's about), most serious first: **double booked** (working segments in two cells at once; "Double booked with 84th Precinct", "PatD 07:00–17:00 overlaps Spe 15:00–19:00"), **already on leave** (leave covers all of a working segment; "Already on Vac"), **minimum rest** (< `MIN_REST_HOURS` 8h between the latest work on the two days before and the day's first work; "Only 7h rest after PatS on Mon, Jun 1", "8h minimum · Spe 06:00–10:00"), **not certified** (`WorkforceMember.lacks`, matched against each segment's activity field or its code's activity), **over weekly hours cap** (> `WEEKLY_HOURS_CAP` 60h Monday–Sunday, counted wherever worked, minus leave; shows from the day the week goes over, on days with work; "Week of Jun 1 · 70h of 60h"). `workedHours(chips)`; `subtract`/`Span` now exported from `data.ts`.
- [x] Grid: `buildGridModel` gives member rows `warnings` (per day, this line's warning titles or null). `MemberCell` draws a 16px `TriangleAlert` (was 12px; user, 2026-11-26) in the cell's top-left (`.warnMark`, warning-filled fill, black stroke) in every density and adds "Warning: …" to its label. Legend row "Warning" (`legendItems` key `warning`, draft).
- [x] Panel: `panel/Warnings.tsx` `WarningStack` under the employee row (`--background-warning-light`, `--border-warning-default`). One warning shows as is; several collapse to "N warnings" (toggle). Rows about an assignment are buttons that select its root segment (›); the hours cap row isn't. The block's root row gets a ⚠ before its duration (`BlockInfo.warning`).
- [x] Warnings never block; they're derived from the edited schedule, so they follow saves and Undo at once (e.g. assign B. Haddad's Friday to Sat + Sun → Sun "70h of 60h").
- [x] Mock days: A. Johnson Wed (PatD + Spe at 84th 15–19, double booked), C. Lee Fri (PatD + Vac 07–17), Y. Cohen Mon PatN then Tue Train 06–10 + PatN (rest), J. Anderson lacks Special detail (Wed), O. Petrov Mon PatS to 23:00, Tue Spe 06–10 at Barclays Center with activity Special event + PatS, lacks Special event (two warnings). The rotation's random extra assignment now only lands on working days without overlapping the main one (it made spurious double bookings).
- [x] Page: section `warnings` (table of the five, how they show, try-it); changelog.
- Decided without the user (check): the cap is 60h (50h flagged almost every weekend overtime); the hours cap marks only days from the crossing on, not the whole week (the prototype shows it on a Wednesday); a split shift within one day (J. Anderson 17:00 → 18:00) doesn't count as rest; double booked and leave are one warning kind (`conflict`).
- Note: a mock day that is already double booked can't save other edits until the overlap is fixed (`regroupDay` refuses overlaps: "Overlaps … Not saved."). Deleting or moving either assignment works.

### Step 5 as built (2026-11-26): bulk panel

- [x] `panel/BulkEditor.tsx` replaces `BulkItems` in `WorkforcePanel.tsx`; the pure logic is in `panel/bulk.ts`. `bulkSelection(items)` groups the selected cells by person-day (two lines of one day are one day) plus open shifts. Every action is **one commit** (one Undo step) and reports through the new `WorkforcePanel` prop `onStatus` (the demo's status line): "Assigned PatS 12:00–22:00 to 7 cells. Undo reverts it. Skipped 2 locked days."
- [x] Header: "9 cells selected", subtitle "3 people · 7 filled, 2 empty". No list of cells.
- [x] **Shift** `Select` (working codes only, `workingCodeOptions` in `options.ts`; searchable, "PatD · Day patrol" in the list) + **Assign to N**. N = person-days that can take it (`assignableDays`: not the days where only locked cells are selected). It gives each day a copy with the code's default hours (`shiftCodeMap`) via `assignDay` on the day's selected, unlocked lines. A help line under it: "Day patrol · 07:00–17:00. Replaces what the selected cells hold. Locked cells are skipped." The picker starts on the selected cells' shared working code, else the first person's watch code.
- [x] **Change fields** (collapsed card, `.bulkSection`/`.bulkToggle`): Activity (no Leave), Location, Hours modifier, Unit. Each shows the shared value or "Mixed" (`fieldValues` + `commonValue`) and saves on pick (`changeField`) to every working segment of the selected unlocked cells, and to selected open shifts' `details`. Leave segments and locked cells stay; empty cells are skipped (said in the status line). Segment ids are filled in as `s{block}.{index}`, as `flattenDay` does, so the single-cell form keeps the same mock defaults.
- [x] **Change fields, full form** (2026-11-27): the card starts open and holds the single-cell form for all selected working segments (`panel/BulkFields.tsx`): a times card (Scheduled: picking a date moves every selected unlocked cell there with `moveCells`, a person whose cells would clash keeps them, open shifts stay; Start, End, hours; Set actual / actual row with Mixed, an actual date picker and remove) and `SegmentFields` with its new `mixed` prop (empty + "Mixed"; Bank this time indeterminate; time bank and amount Mixed), working codes only and no Leave activity. `bulkSegments` lists the segments, `changeSegments(selection, change)` applies any per-segment change (one commit), `changeTimes` sets start and/or end (the other stays each cell's own, `applyTimes`), regrouping each day and skipping split assignments and clashing days. Bank on gives cells without a bank one; a type or amount change keeps each cell's other value. Footer Leave opens its own collapsible section ("Add leave to N days", `LeaveEntry framed={false}`) and folds Change fields; Cancel or Add leave reopens it.
- [x] **Footer** = `PanelFooter` with a new `moreItems` prop: Assign starts assign mode with the picked shift ("From the shift picker"); Leave opens `LeaveEntry` ("Add leave to 9 days", new props `title`, `defaultCode` Vac, `defaultAllDay`) and `addLeave` applies it to every person-day (All day replaces the day's unlocked cells; part of the day nests or skips days where it clashes); ⋯ = Load from template (preview), Paste (disabled), History (preview), **Delete all…** (red) → an inline confirm card in the panel ("Delete 9 cells? … Locked cells stay. Undo brings them back.", Cancel focused, Escape cancels) → `deleteAll` (open shifts get `deleted`).
- [x] Blank empty state: "Shift-click or drag selects a range, Ctrl/⌘-click adds or removes cells. Right-click for more."
- [x] Page: new section `bulk` "Editing several cells" (The details panel group); the panel modes table updated; changelog.
- Decided without the user (check): the shift picker lists working codes only (leave has the Leave button); Assign to N uses the code's default hours, not the person's watch hours; Delete all also deletes selected open shifts, while Assign to N skips them; Change fields applies to open shifts too; the footer's Assign starts assign mode with the picked shift (so it differs from Assign to N); the delete confirm is inline in the panel, not a modal; "Change fields" opens again when the selection changes.
- Not yet: Load from template and History are preview only; Paste is disabled until copy/paste exists (step 8).
- **Times and fields in Assign to N: not now** (2026-11-26, user). Assign to N keeps the code's default hours and no fields. For other hours or fields, set up one cell as wanted, then use the footer's Assign (assign mode) to copy it to other cells.

### Step 6 as built (2026-11-27): attachments tab

- [x] Data: `workforce/attachments.ts`: `Attachments` (tags, assets, tasks, `note: string`), `WorkforceChip = Chip & { attachments? }`, `OpenShift.attachments` (saved through `OpenShiftEdit`), `attachmentCount` (the note counts 1 when filled), `mergeAttachments`, mock `tagCategories` / `assetCategories`. Mock: B. Haddad Fri Jun 5 (2 tags, 3 assets, 1 task, a note); each court date has its court file tag and the court's note.
- [x] `regroupDay`: a block's attachments go to the new block holding its first segment (a split segment leaves them behind); blocks that join merge them (notes joined with a blank line). `assignDay` copies drop them. All-day leave replaces the day, attachments included.
- [x] `panel/AttachmentsTab.tsx`: four sections (icon, uppercase title, count). Tags/assets: one searchable `Select` grouped by category, picking adds at once (words match the category or the value; taken values are hidden). Tags end with "Custom…", which turns the field into a text input carrying over what was typed (Enter adds, Escape goes back). Chips are Mantine `Pill`s with ✕. Tasks: rows (title; date if not the day, time or All day, recurrence, reminders) that open `TaskFormModal` to edit/delete; "Add task" opens it empty. Note: one textarea with a placeholder, saved on blur (user, 2026-11-27: one note per assignment, nothing to add or remove). Every save is one commit (one Undo step).
- [x] `PanelTabs` (`panel/parts.tsx`) takes `attachments`, `count`, `note`: the note shows read-only at the end of Details with "Edit", which opens Attachments and focuses the textarea.
- [x] `DayEditor`: the tab follows the selected segment's block; with several blocks, an "Assignment" select at the top switches it. Empty day: "No assignment yet" empty state. Locked: gray banner, everything read-only (the note as text). `OpenShiftEditor`: same tab, saved on the open shift.
- [x] `TaskFormModal` takes `contained` (no portal, no scroll lock, overlay `inner` at `left: 0`). For it to cover the demo frame from inside the panel, the panel's slide-in now ends on `transform: none` (a transform would make the panel the modal's containing block). The panel ignores Escape from inside a dialog.
- Decisions made without the user: asset values drop the category word ("Radio · R-208", court files "#PKXD402"); the Assignment select (not tabs) for several blocks; recurrence shown on the task row; the note has no author or time.
- Not yet: assign copies and bulk actions don't touch attachments; no asset availability.
- Grid mark (user asked, 2026-11-27): a cell with attachments gets a folded corner on its chip's bottom right (moved from top right at the user's request, clear of the lock/OT/OU tags), like a spreadsheet comment (`AttachmentMark.tsx`, `.attachMark`, `--workforce-attachment-size` 10px / `-size-mini` 9px / `-color` = `--text-default`). Every density and layout, people's cells and open shifts, inside the overnight wrapper too. The cell's aria-label adds "Attached: 2 tags, 1 task and a note" (`attachmentSummary`). Legend row `attachments`. Rejected: a paperclip beside the ⚠ (a second 16px icon would cover a Mini chip).
- OT/OU tags (user, 2026-11-27, "for now"): icons only, no "OT"/"OU" text in Work Scheduling (`SHOW_TAG_LABELS` in `src/tokens/workforce.ts` → `ShiftChip tagLabels`, `DetailedChip`). Team View and Location View unchanged. The legend popover is capped to the space left (`middlewares.size`, padding 16) and its list scrolls.
- Follow-up (user, 2026-11-27): no "None yet." in empty sections (the count says it); "Add …" text buttons (Add task, Add segment, Set actual, and the task form's Add reminder / Add note) use the primary color with the primary-light hover. Fixed globally by mapping Mantine's `--mantine-color-intime-light*` vars to the theme tokens (`mantineAliases`).

### Step 7 as built (2026-11-27): employee row

- [x] `workforce/hours.ts`: `hoursSummary(member, day)` → `week` (Monday–Sunday) and `period` (the grid's 7-day schedule period, `periodStartOf` / `PERIOD_DAYS` now exported from `schedule/data.ts`), each `{ from, to, scheduled, overtime, leave }`, plus `cap` (`WEEKLY_HOURS_CAP`) and `banks` (`{ bank, balance, available }`). Scheduled = `workedHours` (work minus leave, as the cap counts it); overtime = the overtime parts of `chipParts` (whole OT assignments and the last 2h of partly-OT ones); leave = leave segments, a whole day counting as the person's watch length (PatD 10h). Bank `available` is `bankAvailable` (the "16 avail."); `balance` is mock, per person.
- [x] Hours: a `Popover` (300px) from the Hours button: "Hours · B. Haddad", a table (This week / This period with their dates × Scheduled, Overtime, Leave; "–" for none), a progress bar "50h of 60h weekly cap" (warning fill and "· 10h over" past the cap), then Time banks (Balance, Can bank). No explanation line under it (user, 2026-11-27). The tooltip hides while it's open; Escape on the button closes just the popover (`aria-expanded` keeps the panel's Escape away).
- [x] Find in schedule: `WorkforcePanel` takes `people` (`panel/people.ts`: `member(id)` = the edited person, `onFind`), provided to the editors through a context so `OpenShiftEditor`'s picked employee gets edited hours too. The demo opens the person's watch if collapsed and sets `found`; `WorkforceGrid`'s `found` centers the person's first line in the scroller (smooth unless reduced motion) and puts `data-found` on their labels and cells: a primary-light tint (registered `--found-tint`, layered over the cell's own background, so active/selected headers keep theirs) that holds then fades over 2.4s; the demo clears it after `FOUND_MS` (2.6s). Pressing it again flashes again. Status line: "B. Haddad is in the Day watch. Their row is highlighted."
- [x] Chevron menu: Notify (replaced Message and Call on 2026-12-02), View profile (`EmployeeDetailsModal` with `workforceProfile`, `contained`, rendered in the employee row), View schedule. Only View profile is built.
- [x] Page: the panel's "What it shows" section describes the employee row; changelog.
- Decided without the user (check): "this period" is the grid's 7-day schedule period (the vertical lines, starting Tuesdays), so it's one day off the week; leave days count as the watch length; balances are invented per person; Find doesn't change the selection (the panel stays on what it shows); the flash fades instead of staying.
- Not yet: Notify and View schedule are preview only; Find in schedule doesn't change the range when the person's row is in another unit (every mock person is in Patrol).

### Step 8 as built (2026-11-27): smaller gaps

**Fill** (user, 2026-11-27): "Fill" assigns an employee to an existing open (unfilled) shift. The scheduler picks from candidates based on availability, qualifications and operational needs; Find Lists and Auto Fill help choose, but Fill's core is giving the shift to a suitable person.

- [x] `workforce/FillModal.tsx` (`contained`): "Fill open shift", a summary card (code, time, date, unit, location, "1 of 1 still needed"), search, a **Find list** `Select` (Best match = same watch, then fewest hours this week; Fewest hours; Precedence) and **Auto Fill** (picks the first available people for every place still needed). The list has three groups: Available, Available with warnings (what filling it would warn about: rest, hours cap, certification, from `dayWarnings` on the day as it would be), and Not available (works, is on leave or has a locked assignment at that time, with the reason), folded away behind "Show N not available". Each row: radio (1 needed) or checkboxes (up to the places left), avatar, name, rank, watch ("other watch" when it isn't the shift's), hours this week, and "Day off" or their other work that day. Footer: who's picked, Cancel, Assign / Assign N people.
- [x] Logic in `workforce/fill.ts`: `openShiftChip` (the shift's segment with its fields and branch), `fillCandidates`, `sortCandidates`, `findLists`, `autoFill`, `fillOpenShift` (one save; skips busy people; returns the new `filled` count).
- [x] Entry points: right-click › Fill (enabled when the selection has an open shift; the first one), the open-shift panel's ⋯ › Fill… and its Find an employee icon (`SegmentHandlers.onFind`). Picking someone in the open shift's employee field gives them a place at once (`PanelPeople.onFill`). Once the shift is filled, the panel follows the first person who got it.
- [x] **Copy / Paste** (`workforce/clipboard.ts`, demo clipboard, not the system one): right-click › Copy / Paste, Ctrl/⌘ C / V while focus is in the grid, and the bulk panel's More › Paste. Copy skips open shifts and locked cells. One copied person-day pastes into every selected cell (its selected lines replaced); a larger area keeps its shape from the selection's top-left person-day, rows = people in grid order, and what falls outside the grid is skipped. Each pasted cell goes through `assignDay` (replaces what it overlaps; a locked clash skips the day). One commit = one Undo.
- [x] **Reassign**: the day editor's employee picker moves the selected assignment to the picked person on the same day (`moveBlock(index, day, toMember)`, which "Move to another day" uses too). Overlaps are refused with the inline note ("Can't move to E. Rodriguez: it overlaps PatD 07:00–17:00."). Read-only on an empty day or a locked assignment. Attachments and cell flags go along.
- [x] **Follow a move**: after a reassign or Move to another day, `PanelPeople.onMoved` says so in the status line and the demo selects the new cell (`useGridSelection().select`, done during render once the model has the change), changes the date if the day is out of range, opens a collapsed watch, flashes the row and focuses the panel heading.
- [x] **Branch saves** per assignment (`Chip.branch`; `HOME_BRANCH` clears it), so another branch makes it out of branch (muted, not counted). Open shifts save it as `OpenShift.branch` and fills carry it.
- [x] Fixed: `assignDay` and Move errors lowercased the whole message ("overlaps patd"); now only the first letter.
- Decided without the user (check): Copy skips locked cells and open shifts; empty copied cells change nothing (a spreadsheet would clear them); Paste replaces what it overlaps, like assign mode. Reassign and Move refuse an overlap rather than replace. Fill's "not available" = any cell at the same time, including leave. Auto Fill only picks people without warnings. The panel follows a moved assignment every time, not only when it was the day's only one.
- Not yet: Find lists are sort orders (the real ones are configured lists, e.g. an OT rotation); Auto Fill doesn't weigh overtime cost; Load from template, Pre-fill, Leave, Post, Add new ruler and History in the context menu stay preview; no multi-cell Fill (several open shifts at once).

### Locked assignments; out of branch editable (2026-11-26, user)

- **Out of branch is editable** (user: the scheduler can change another precinct's assignment). It keeps its grid look (muted, "↗ 84th") and still doesn't count towards staffing. Banner: "Working at 84th Precinct (out of branch)" + "Open in 84th Precinct" (preview). This overrides "Out of branch: read-only" in the 2026-11-25 decisions and step 2.
- **Locked** replaces it as the read-only case: `Chip.locked` = who set it (e.g. "Kings County Court"), for assignments set outside scheduling such as court dates. Grid: the same muted cell as out of branch with a `Lock` icon instead of the arrow (ShiftChip, DetailedChip, StackedChip via `data-branch`). Panel: gray banner "Set by Kings County Court. You can’t change it here.", `ReadOnlyFields`, no row actions, Assign and Delete off; the root row's tag reads "🔒 Set by Kings County Court". `regroupDay` refuses joining a locked block ("Touches an assignment set by …"); `assignDay` skips a day whose locked cell it would overlap; all-day leave keeps locked cells. Counts towards staffing like any assignment. Legend row Locked (draft).
- Mock: Court 08–12 T. Nguyen Wed, Court 13–17 S. Kowalski Tue and L. Garcia Fri (`court()` in `data.ts`), near the top of the Day watch.
- Page: `elsewhere` is now "Out of unit, out of branch and locked" (three columns).
- **Out of branch simplified** (2026-11-26, user): cells show only the ↗ arrow (no "84th"; `branchShort` removed); the banner is just "Working out of branch" (no "Open in 84th Precinct" link); the root row's tag reads "Out of branch". Screen-reader labels still name the precinct (`describeChip`). Earlier mentions of "↗ 84th" in this plan are outdated.

### Attachments tab (2026-11-25, user)

Prototype: `public/figma/workforce-scheduling-panel-attachments.png` (S. Kowalski). It has three sections, Tags, Assets and Tasks, each with a count and an empty state ("None yet."). **The prototype's free-text inputs are wrong** (user). The correct behavior:

- **Tags**: two dropdowns. Pick a **category** first (e.g. Vehicle), then a **value** from that category (e.g. "Lambo 05"), then Add. The category **Custom** swaps the value dropdown for a text input, for free values like "Courtfile #PKXD393". Added tags show as removable chips ("Vehicle · Lambo 05").
- **Assets**: the same category → value dropdowns, with **no Custom category** (user). Assets come from a fixed inventory.
- **Tasks**: "+ Add task" opens the calendar's task modal (`TaskFormModal` in `calendar/CalendarModals.tsx`; screenshot `public/figma/workforce-scheduling-add-task.png`): Task name (required), Start date (the assignment's day by default), All day / Set time, Activity, Recurrence, reminders (Add reminder; Repeats, Every…, Until…) and an optional note, then Cancel / Submit. Added tasks are listed with their time and reminder count. The modal needs a `contained` option to stay inside the demo frame, which it doesn't have yet.
- **Notes**: the Notes tab moves in here as a fourth section (the user's decision). The tab's count covers all four sections.
- Mock data to add: tag categories (Vehicle, Radio, Court file, Custom…) and asset categories (Vehicle, Radio, Body camera…), each with 3–6 police/fire values (e.g. "Car 4417", "Engine 12", "Radio R-208").

### Attachments on empty and several cells (2026-12-01, user)

- **Empty cells** show the Attachments tab with **tasks and a note only** (no tags or assets: those need an assignment). Stored per person-day in `ScheduleEdits.dayAttachments` (`EditCommit.dayAttachments`; mock: `emptyDayAttachments` in `workforce/attachments.ts`, read through `WorkforceMember.dayAttachments(day)`). When a commit puts chips on such a day (Assign, leave, paste, copy, fill, move), the reducer in `useScheduleEdits` moves them onto its first unlocked block (`withDayAttachments`). Deleting the last assignment doesn't move its tasks and note back to the day (they go with it; Undo restores).
- **Several cells**: the bulk panel gets Details/Attachments tabs (`panel/BulkAttachments.tsx`, logic `bulkHolders`, `sharedAttachments`, `applyDiff` in `panel/bulk.ts`). The tab shows what every cell has (tags and assets: common to the cells with an assignment or open shift; tasks by id; the note when it's the same, else "Mixed"). Adding saves on each cell, removing takes it off all, one commit. Locked cells are skipped.
- **Cell proposal** (`DayNoteChip`, legend row `dayNote`): the muted court/out-of-branch look plus the folded corner. Instead of a code: an icon (ListChecks for tasks, StickyNote for a note) and the first task's title, else the note, in regular weight. Detailed: second line with the task's time and "+N tasks · + note", or a note wrapped to two lines. Compact: icons only. Mini and Stacked: muted cell and corner. Not counted in staffing; the cell's label says "no activity. Attached: …".

### Assign saves a draft, copy to cells (2026-11-30, user)

Decided with the user: **buttons that can't be used are hidden, not disabled.** Assign becomes a save button for blank cells; assign mode moves to its own button.

- [x] `PanelFooter` (`panel/parts.tsx`): `onAssign` (missing = hidden), `assignLabel`, `onCopy` (missing = hidden), `copying`. "Done assigning" is gone. When Assign is hidden, Leave takes the width.
- [x] **Blank cells** (`panel/DraftForm.tsx`, helpers `draftFor`/`draftChip` in `panel/draft.ts`): Branch + Shift (`workingCodeOptions`, "Choose…"). Once a shift is picked: `TimesCard` (no actual, no Move day; no date field for several days, `TimesCard`'s `day` is now optional) and `SegmentFields showCode={false}`. Activity and Location come from the shift; Customer, Hours modifier, Unit and Rank start empty ("Choose…"; `SegmentDetails` now allows null for those four, `ReadOnlyFields` shows "—"). Bank this time stays as it was. Nothing saves until Assign (one cell: "Assign"; several, all blank: "Assign to N", one commit via `assignDay`). The status line says what was assigned.
- [x] **Filled cells and open shifts**: no Assign; fields autosave as before.
- [x] **Copy to other cells**: footer `ActionIcon` (`CopyPlus`) on one filled cell (not locked) or one open shift. It starts what was assign mode; pressed (filled, `aria-pressed`) while on, click again ends it. `AssignBar` reads "Copying … Click or drag cells to copy it to them." (`aria-label` "Copy mode"). Internal names (`AssignSource`, `assignDay`, `assignCells`) stay.
- [x] **Several cells, not all blank**: Branch + Change fields, Leave, ⋯. The shift picker and inline "Assign to N" are gone (`assignCode`/`assignableDays` removed from `bulk.ts`).
- [x] Page: modes table (new "A blank day" row), `assigning` section rewritten, bulk section; changelog.
- [x] **Follow-up (2026-11-30, user):** blank cells show every field from the start (times empty, all selects "Choose…", Location too via `SegmentFields isNew`); `Draft` now has nullable `code`/`start`/`end` and `auto` flags: picking a shift fills times and Location unless they were set by hand (`withShift`, `isReady` in `panel/draft.ts`). `TimesCard` takes null times (no error until both are typed). **Activity is removed everywhere** (`SegmentDetails.activity` dropped; `SegmentFields`, `BulkFields`, `ReadOnlyFields`): it follows the shift code, and the not-certified warning uses `activityOf(code)` (O. Petrov now lacks Special detail instead of Special event). Shift code is full width above Location | Customer.
- [x] **Follow-up 2 (2026-11-30, user):** the draft's picker moved from under Branch to where a filled cell has it (under the times), and **"Shift code" is labeled "Activity"** everywhere (panel, bulk, read-only, bulk status "Activity set to …"). `SegmentFields` always shows it; `isNew` only means empty fields read "Choose…". `DraftForm` passes `onCode` = `withShift`.
- [x] **Follow-up 3 (2026-11-30, user):** a new draft starts as **PatD** with its times and Location (`DEFAULT_CODE`, `newDraft(seed)` in `panel/draft.ts`), so Assign shows at once.
- [x] **Follow-up 4 (2026-11-30, user):** several cells (not all blank) show the fields directly under Branch, no "Change fields" collapsible; Leave hides them and shows the framed `LeaveEntry`, as for one cell (the leave section's own collapsible is gone too; `LeaveEntry`'s `framed` prop and the `.bulk*` CSS removed).
- [x] **Follow-up 5 (2026-11-30, user):** blank cells get + Set actual (`DraftForm` passes `actual`/`onActual`; saved with the draft). `TimesCard`'s actual row works without a `day`: no date field, labels "Actual start"/"Actual end".
- [x] **Follow-up 6 (2026-11-30, user):** blank cells get the segment list: the draft is now `Chip[]` + `auto` (`newDraft`, `draftSegment`, `draftChips`, `draftLabel` in `panel/draft.ts`), `DraftForm` mirrors `DayEditor` (SegmentList, Add segment touching the last one, delete when more than one, selected segment's times and fields; regrouped with `regroupDay`). `TimesCard` takes numbers again. Several filled cells with the same activities in the same order (`segmentShape`, user: times may differ) show a shared list (`SharedSegments` in `BulkEditor`, row N = each cell's Nth segment by start time, `mixedTimes` in `SegmentList`); the fields edit only the selected row on every cell (user), via a `SegmentPick` (`rowPick`) on `changeSegments`, `changeTimes`, `bulkSegments`; Add segment (`addSegmentToCells`: after each cell's last segment, same activity, 1h), Delete (`deleteRow`, when more than one row) and Cancel/Restore act on all cells. Decided without the user (check): blank, locked or open-shift cells in the selection mean no list; a cell's segments must be one block; a leave row's fields aren't editable in bulk; Move to another day stays whole-assignment.
- [x] **Follow-up 7 (2026-11-30, user):** tags and assets use `TreeSelect` like Activity (categories as `group` folders, taken values hidden, empty categories dropped; `pickTree` in `AttachmentsTab`), replacing the grouped `Select`. Tags only get "Custom tag" as a row pinned at the top (`TreeSelect`'s `action`; it stays while searching and reads `Custom tag “typed text”`), which still swaps in the text input. `TreeSelect` also got `hideLabel`, `leftSection`, `width="target"`, and word-based search (every typed word in label or keywords; values carry their category as keywords).
- [x] **Fix (2026-11-30, user):** the panel and grid select the same assignment on a multi-line day. `DayEditor` is keyed per person-day, so it now follows `item.line` (derived state: a new grid line selects its block's first segment), and segment picks in the panel (list, warnings, Attachments' Assignment field, Add segment, leave) select that block's grid line via `PanelPeople.onSelectLine` (`selection.select` on `memberRowKey(member, line)`). Decided without the user (check): PatD on every watch, even Swing and Night (their own patrol code could be the default instead).
- [x] **Follow-up 8 (2026-12-01, user):** custom tags per category. The pinned "Custom tag" row (`TreeSelect`'s `action` prop, removed) became an action row at the top of each tag folder ("Custom vehicle…"): `TreeNode.action` + `TreeSelect`'s `onAction(value, search)`. The text input is labeled with the category (placeholder from `customTagExamples` in `attachments.ts`) and saves `{ category, value }`; `CUSTOM_CATEGORY` is gone, so every tag reads "Category · value". Searching: a folder with matches keeps its action row; when nothing matches, every folder shows with only its action row (`filterTree`'s `withActions`). The custom row sits first in its folder (user). Decided without the user (check): a custom tag equal to one already added adds nothing.
- Decided without the user (check): a draft is one segment (Add segment appears after Assign); selecting another cell drops the draft without asking; changing the draft's shift moves times and Location along unless they were set by hand; copy is hidden on locked cells and on blank cells; Leave stays shown (disabled) on open shifts; while copy mode is on and a drag selects several cells, the copy button isn't shown (the bar's Done and Esc still stop it).

### Leave precedence in the panel (2026-12-02, user, from a screenshot of the current app)
- The panel follows the Day Details page: leave always takes precedence over the activities it overlaps, in any block of the day.
- [x] **All-day leave** (00:00–24:00 leave, `isAllDayLeave` in `workforce/data.ts`) is the root of the day's first block that isn't locked (`groupBlocks`' `canHost`, from `regroupDay`), so it adds no grid line; with only locked blocks it gets one of its own. Adding it (one cell or bulk) no longer removes the day's assignments: they stay indented below it. Its Delete segment works even with segments below it (deleting it gives the activities back). **Panel (user, 2026-12-02):** shown apart (`SegmentList`: `.dayLeave` row with a 4px `--schedule-leave` left edge on `--background-body-alt`, then an "Activities on leave" divider); the block's own root stays second in the data (`groupBlocks`) so the activities keep their root and indents; `SegmentActions` and dragging ignore the leave. **Grid (user, 2026-12-02):** every cell that day keeps its codes in the full leave fill, not a diagonal: `GridRow.shown` (what the grid and Employee View draw; `cells` stays the data) uses `allDayLeaveOver` + `onLeaveChip`, which drop the leave's own code and set `Chip.onLeave` (`chipFills`, `chipParts`, `chipHasOvertime`, `describeChip` honor it). `LeaveEntry` says "Takes precedence over PatD 07:00–17:00, which stays listed, on leave."
- [x] `leaveCover(segments)` (`workforce/data.ts`): per segment, the scheduled hours leave leaves it (`remaining`), what it takes (`taken`), the leave code, its own and worked hours (`ownSpans` minus leave), and for a leave the working segments it covers.
- [x] `SegmentList` rows: an activity leave takes all of keeps its times, its code badge in the leave fill, and a tag "🌴 Vacation from: PatD"; one leave takes part of shows only the hours it keeps ("08:00–12:00", duration too) and "🌴 Vacation 07:00–08:00"; a leave row says "🌴 Replaces PatG, PatD". Block totals count worked and leave hours with the whole day's leave (`blockTotal`).
- [x] Staffing (`workingSpans`) takes the day's leave off every cell, not just its own, so an activity under all-day leave isn't counted.
- [x] Mock: T. Nguyen Tue Jun 2 = all-day Vac over PatD; R. Okafor Wed Jun 3 = PatG 03–08 + PatD 07–12 + Vac 03–08 (the Day Details example).
- Decided without the user (check): the cut-back row shows only the remaining hours (no struck scheduled times, as Day Details says; the form keeps the scheduled ones); a fully covered row keeps its full duration; the "Already on Vac" ⚠ stays on cells under all-day leave; overtime tags are hidden on them; the old app's separate leave field next to Alerts isn't copied (leave stays in the list).

### Employee View (2026-12-01, user, from screenshots of the current app)

One person's schedule as a calendar. First built as a second tab (Schedule / Employees) beside the title; **the tabs were removed the same day (user: the boss didn't like them)**. Now each view is its own page: Work Scheduling (`<WorkforceDemo />`) and Employee View (`<WorkforceDemo view="employees" />`). Decisions (user, 2026-12-01):
- **Weeks start Monday** (the screenshot had Sunday), so the Hours column matches the weekly cap.
- **Date button** names the months on screen ("May 2026 – Aug 2026") and opens a month picker; arrows = previous/next month; Today = this week at the top. (Jump to month removed 2026-12-02, user.)
- **Selection as on Schedule** (click, Shift, Ctrl/⌘, drag, keys, bulk panel, copy mode, copy/paste, right-click menu). Ranges run in date order across weeks; Up/Down move between a day's blocks, then a week.
- **Title-row actions**: Undo, Legend, panel toggle only (no Sort, Collapse all, Density).
- **Shared data** (while tabs existed): one edit history across tabs. Without tabs, View schedule (grid) and Find in schedule (Employee View) show a hint pointing to the other page.
- From the screenshot: left column month labels, the one on top sticky until the next month pushes it; months auto-load up to 6 months each way, then Load earlier / Load more (each allows 6 more); several assignments on a day = separate blocks; a summary line for the month on top ("J. Anderson · Police officer · Jun: 23 of 30 days scheduled · 228h"); holidays beside the date (calendar's `mockHolidays`).

Built without asking: chips show code + times ("PatD 07–17"; all-day leave just the code) at 28px; the employee picker groups by watch with the rank; Under staffed lists the person's watch for the months on screen; Reset demo goes back to J. Anderson.

Own page (2026-12-01, user): Employee View under Patterns (`src/pages/patterns/EmployeeView.tsx`), the same demo with `view="employees"`; it documented that Understaffed follows the months on screen. 2026-12-02 (user): Understaffed and Jump to month removed from its toolbar, the frame title reads Employee View.

Not yet: overnight tips and the attachments/warnings legend in Employee View; leave icons in chips (the screenshot has them); Ctrl/⌘ A; the employee search icon and Sort from the screenshot's toolbar.

### Activity View (2026-12-03, user, from screenshots of the current app and a mock-up)

A third view of the same demo: `<WorkforceDemo view="activities" />`, its own page `/patterns/activity-view` (Work in Progress, after Employee View, status `draft`). Rows are places, not people: for the kind of work picked in the toolbar, each activity (shift code, with its set times) is a collapsible group, then its locations, then lines. Code in `src/components/workforce/activity/`. Decisions (user, 2026-12-03):
- **Lines per location = staffing target** (`staffingTargets` in `activity/activities.ts`, per weekday): a location with a target always shows that many lines, more when more people are there. Empty needed places count in Under Staffed (`ActivityModel.alerts`, passed to `StatusButtons`' new `alerts` prop; `CoverageAlerts` takes generic `CoverageAlert`s, `watchAlerts` in `model.ts` maps Work Scheduling's).
- **Extra blocks stay in the base cell**: an assignment (block) shows once, under the activity and location of its first working segment; extra segments widen its span.
- **Activity picker = the panel's Activity tree** (corrected by the user after a first flat list; the current app's picker is the same tree): `activityFilterTree` = All › `workingActivityTree`, every folder pickable (the headings are `group: false` copies). A folder shows all its activities in tree order (`codesUnder`), one activity just itself; default Patrol shifts. `TreeSelect`'s new `target` render prop puts it behind a plain toolbar button like the other pickers (just "Patrol shifts", no icon or prefix); a single root (All) is always open.
- **Kept**: toolbar status buttons (Understaffed, Approvals, Posts, Mandate) and the View menu densities. **Dropped**: Open shifts row, Staffing rows (a Total hours row per group instead), Unit picker and saved filters.
- **Assign flow**: click an empty cell, pick the person where the name goes, then Assign. The activity's set times are the default; segments can be added (before Assign in the draft, or after on the filled cell). Cell: name + code; times on a second line when they differ from the set times.
- **Busy people can be assigned** (user, 2026-12-03): someone who works another assignment then is listed under "Moves from another assignment" with what they work; Assign moves them (`assignDay` drops overlapping unlocked chips) and that place opens up. Leave and locked assignments can't be moved: those people stay disabled under Busy (`slotCandidates`, `fixed` in `SlotEditor`).
- **No "Add line"** for a full location (user: not at the moment). Supervision, field training etc. stay in this demo's data only, not Work Scheduling's.
- **Same person highlight**: selecting a cell outlines that person's other cells (dashed `--workforce-same-person-border`). Styling from our system, not the screenshots.

Built without asking:
- **Same data as Work Scheduling, plus activity days** (`activityWatches` = `withDays(watches, …)` in `data.ts`; `applyEdits(edits, base)` takes it): sergeants and the lieutenant supervise (SupD/SupS/SupN, new codes), two field training pairs (FT/FTO, new codes) on Tue/Thu, N. Abara office days Mon/Fri, on call (OnC, new) on some days off, and each day's patrol people spread over Sectors A–D in turn. New codes are in `shiftCodes` and the panel's `activityTree` (Supervision heading under Shifts); `activityOf` knows Supervision, Field training, On call; `locationOf` puts special details at event sites.
- **Panel**: filled cells are the person's day (`activityPanel` builds `PanelContent` directly, no person model); empty ones are `ActivitySlot`s shown by `activity/SlotEditor` through `WorkforcePanel`'s new `custom` prop. One place: `EmployeeRow` (new `options`/`detail`/`placeholder` props) with candidates from `fillCandidates` (Available / With warnings / Moves from another assignment / Busy), `DraftForm` seeded with the activity, set times and location, Assign (no Leave: `PanelFooter`'s `withLeave`). Several places: one person, Assign to N, each place its own activity; moved where they work something else, skipped on leave or locked days or where this Assign already placed them. Mixed (filled + empty): the bulk editor for the filled ones.
- **Following**: after Assign the new cell is selected (reveal); after any panel edit the selection follows the assignment to its new line/location/activity group (`follow` in `WorkforceDemo`).
- Find in schedule flashes the person's cells; View schedule shows a hint. Copy, Paste and Copy to other cells show a preview hint.
- `ShiftChip` takes `content` (replaces the codes, keeps fill and tags). Cell text wraps out of sight so the code drops before the name is shortened. Tagged cells keep text at the top with room on the right for tags.
- `fitColumns` takes the label width (Activity + Location = `ACTIVITY_LABELS_WIDTH`).

**Other times, another group** (2026-12-08, user, from the current app's screenshots): an assignment whose first working segment isn't at the activity's set times moves to a group of its own below the set-times one ("11:00–16:00 Extra patrol"), same activity and location. Built: `ActivityGroup` (`id` = code, or `code@start-end`), groups sorted by start then end after the set one, no staffing target (needs 0; closed days still apply), shown only while someone works them; collapse and Collapse all use group ids; an empty cell there assigns at that group's times (`ActivitySlot.start/end`). Without asking: grouped by the first working segment's times, not the block's span, so extra segments (overtime after a shift) keep the cell in place and still show the span on a second line.

**Demand decides** (2026-12-08, user): only an assignment with a demand moves out of it when its times change; one without demand stays on its line and shows its times. For now the Total hours row is the demand: `demandHours` (hours per activity per weekday, 0 = none; `demandAt`) in `activity/activities.ts`, mock values 0 or 10–60. Built: `groupId` moves a cell only when `demandAt(code, own day) > 0`; the total row shows "worked / demand" (red when short), other-times groups have no demand. Without asking: on days without demand `needAt` is 0 (no needed places, nothing understaffed), and the mock spreads people over the open sectors then (`placesFor`); more closed days (Sector B PatD Sun, Sector D PatS Mon–Tue and PatN Mon–Thu, SupD weekends).

Not yet (Later): copy/paste and copy mode in Activity View; adding a line when a location is full every day; editing staffing targets; Sort; open shifts and posts tied to empty places (Post this shift from an empty cell).

## Show on another day (2026-12-08, user, from the current app's offset arrows)

The current app has two small arrows in the panel that show the selected cell one day later or earlier while the
shift stays on its day. Built as items in the root segment's ⋯ menu: Show on previous day, Show on next day (each with
"<date> · stays on <own day>"), and Show on its own day once it's offset.
- Data: `Chip.displayOffset` (1 or -1) on the block. `regroupDay` keeps it; `assignDay` copies (copy mode, paste,
  Fill) drop it. Move to another day keeps it.
- Grid: member rows carry `from` (per column, the source day and block); a column lists the cells shown there from the
  day before, its own, then those from the day after, so lines can shift. `GridModel.locate` finds where a block shows
  (reveal, `onSelectLine`). Assigning or pasting into a cell that shows another day's block adds to the column's day
  and leaves that block alone (`ownBlockAt`).
- The panel, hours, staffing and warnings stay on the own day; the panel's root row says "Shown on Tue, Jun 2".
- Mark: a round arrow in the cell's bottom-left corner pointing to the own day (`ShownElsewhereMark`), legend row.
- Employee View gets it from the same model. Activity View places its cells by the shown day and counts staffing
  alerts and hours on the own day.
- Decisions made without the user: one day either way only (not further); a blank cell left behind opens the day the
  block belongs to (so the panel shows it, with "Shown on …") rather than a new assignment form; at the edge of the
  range the cell leaves the grid until you page on.

## Later (out of scope now, keep room for them)

- Saved filters: actually filter the rows (members need language/certification/OT-list attributes so the counts match).
- Employee search: filter the member rows by the corner input (name, rank, badge).
- Tell the user when Detailed falls back to Compact cells (e.g. a note in the density menu); the grid knows (`cellViewFor` returns `codes`) but the demo doesn't.
- Day view (hour timeline; see `MobileSchedule` `DayView` and `calendar/TimeGridView` for prior art).
- Details panel scenarios: steps 1–5 built. What's left is tracked in **"Start here: remaining steps"** at the top.
- Assign / Leave / Add segment / Set actual actually changing the grid; Undo.
- Cells from the current app's legend that the grid doesn't show yet (see Legend), then add them to `legendItems`.
- Coverage alerts actions (Post this shift, Find-Fill), Search, Approvals, Posts, Mandate.
- Attachments: real tag and asset categories from settings; asset availability (who has Car 4417 now); tasks shown on the employee's Calendar; bulk Change fields for tags/assets.
- Keyboard shortcuts scope in `src/tokens/shortcuts.ts` (Ctrl/⌘ C and V in the grid are hard-coded for now); resizable panel.
- Fill: several open shifts at once; the coverage alerts' Find-Fill could open the Fill dialog with a new open shift for the gap.
- Mobile layout.
- Panel as a drawer over the grid (built, hidden): bring back the pin in the panel header and document it.

## Open questions (ask the user when relevant)
- Show on another day (2026-12-08): more than one day either way? Should it also be in the grid's right-click menu, or a keyboard shortcut? Should the own day's empty cell hint where the assignment shows?
- Activity View (2026-12-03): real staffing targets per activity and location, and do they come from the activity setup? Should moving a busy person warn first, or offer to fill the place they leave?
- Activity View other-times groups (2026-12-08): should someone at other times count toward the set group's staffing (11:00–17:00 still covers part of 07:00–17:00)? Group by the first segment's times or the whole block's span? Demand is per activity and day for now: should it be per location, and should needed places come from it instead of `staffingTargets`?
- Assign (2026-11-30): should leaving blank cells with an unsaved draft ask first? Should Leave be hidden (not disabled) on open shifts, like Assign? Should Assign require Customer, Unit etc. before it saves?

- Overnight overlap (proposal, 2026-11-26): some supervisors want a graveyard shift (22:00–08:00) to show on the day with most of its hours. The demo instead keeps it on its start day and adds a tip over the next day's cell (switch in the demo bar, 3 examples in the Night watch). Do stakeholders accept it? If yes: make it the default and drop the switch; decide whether the panel and Day view say "+1" too.

- Warnings (step 4): the real hours cap and rest minimum, and whether they vary by rank or contract. Should a warning ask for a reason (override) before saving? Which certifications exist, per activity?
- Assign mode (step 3): should a name or date header assign the whole row or day while assigning? ~~Should picking another employee in the panel move the assignment to them?~~ Built in step 8 (moves it).
- ~~All-day leave replaces the day's assignments (step 2). Should the freed shift become an open shift, or should the assignment stay, marked as on leave?~~ Answered 2026-12-02: the assignments stay, on leave (see "Leave precedence in the panel"). Still open: should the "Already on …" warning stay on cells under all-day leave?
- Should changing a segment's Unit to another unit make the assignment out of unit (striped), and Branch to another precinct make it out of branch (read-only)?

- Details panel: the open UI decisions are tracked in `plans/workforce-panel-review.md`, not here. Leave approval states (pending, approved, denied) and how they show in the panel are open too.
- ~~Attachments: whole day, block or segment? Same asset on two people?~~ Answered 2026-11-27: per block; shared assets are fine, no warning.
- Empty-day cell (proposal, 2026-12-01): is the first task's title or the note the right thing to show instead of a code, or should it be a fixed word ("Task", "Note")? Should deleting a day's last assignment leave its tasks and note on the empty day? Should Assign to N or paste ask before moving a day's tasks and note onto the new assignment?
- Attachments: do a court date's file and note come from the court system? Should Assign copies take tags or assets along (today they take none)? Does the note need an author and time?

- Schedule rulers ("Add new ruler" in the context menu): what a ruler shows on the grid and how it is edited.
- Bulk panel: should Delete all skip open shifts, as Assign to N does?
- Hours popover (step 7): what is "this period" in InTime: the grid's 7-day schedule period, or a pay period (14 or 28 days, e.g. the FLSA 7(k) 28-day period)? Real bank balances and caps per bank; how a leave day counts (watch length or a fixed 8h)?
- Employee menu: what Notify and View schedule open (a notification form with channels? the person's Calendar?).
- Context menu: what do Load from template, Pre-fill, Leave, Post and History open? ~~Fill~~ answered 2026-11-27 (pick a candidate for an open shift; built in step 8).
- Fill (step 8): what are InTime's real Find Lists (OT rotation, seniority, volunteers) and what does Auto Fill weigh (overtime cost, hours, rank)? Can a candidate with a warning be auto-filled? Should a reassign or a move that overlaps replace the other assignment instead of refusing?
- Paste (step 8): should empty copied cells clear the target cells, as in a spreadsheet?
- ~~Meaning of the employee-row icons~~ Answered 2026-11-25 (review item 8): Hours = hours summary popover, Crosshair = Find in schedule, Chevron = person actions menu.
- Real values for Customer, Hours modifier and Rank (acting).
- ~~Where should employee details open?~~ The chevron menu's "View profile" (2026-11-25).
- Naming: the view density "Compact" and the cell layout "Compact" (48–96px columns) share a name. Rename one?
- Precedence and the rank effective date aren't shown anywhere in the demo, so those sorts look arbitrary. What exactly is "precedence" in InTime, and should either value appear (e.g. in the name tooltip or employee details)?
- How much of a partly-overtime shift is overtime? The mock data has no hours, so the demo uses the last 2 hours.
- The coverage drawer's Req/Act numbers come from Team View's mock `coverageWindows`, so they don't match the watch's bodies count.

## Verification

- `npx tsc -b` and `npx eslint src` print nothing.
- `npm run dev`, then Playwright screenshots (see CLAUDE.md) of `/#/patterns/workforce-scheduling` in dark and light, and with `reducedMotion: 'reduce'`.
- Exercise these:
  - Click B. Haddad on Fri, Jun 5: `assigned` panel, grid shrinks, row and column headers highlighted.
  - Click an empty cell: + on hover, `new` mode.
  - Click the Tue, Jun 2 open shift: matches the panel screenshot.
  - Shift+click, Ctrl+click and a drag rectangle (`mouse.down/move/up`): `bulk` mode, panel opens only on mouse up.
  - Tab into the grid, then arrows, Shift+arrows, Home/End, Ctrl+A (page text not selected), Escape twice (focus returns to the cell; Full screen stays open).
  - Collapse a group that has selected cells: they drop out. Staffing collapsed shows "N days under".
  - Week → month keeps the selection; Next clears it. Day shows the placeholder. The density menu offers Compact (default), Detailed and Stacked.
  - Time-of-day cell opens the drawer inside the frame. A name selects its row, a date its day; the corner selects nothing. X and the toolbar toggle close the panel. Reset demo restores everything.
  - Scroll month view right and down: the header, open row and names stay pinned.
