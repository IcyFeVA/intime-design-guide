# InTime new web app: project brief

For designers, developers and product people joining the project. Last updated 2026-12-03.

## What this is

InTime ([intime.com](https://www.intime.com)) makes workforce scheduling software for police, fire and EMS agencies. We are designing its **new web app**, called "newweb" internally.

This repository is the app's **design guide**. It's a website that shows how the new app should look and behave. It doesn't describe the screens in static specs. It shows them as live, clickable demos built with the product's own stack (React, Mantine 9 and Lucide icons). Developers can copy tokens, components and behavior straight into the app, and designers and product people can try a flow before anyone builds it.

- Live guide: https://glowing-bassoon-3612o84.pages.github.io/ (updates on every push to `master`)
- Q2 preview: https://glowing-bassoon-3612o84.pages.github.io/preview/ (the Q2 pages only, updated with the guide)
- Both need a sign-in with a GitHub account that can read Intime-Application/OneClient-DesignGuide.
- Every name, schedule and number in it is made up. Nothing is saved, and the guide makes no network calls and has no sign-in.

## Who the app is for

The app has three roles. One person can hold several of them and switch between them from the navigation:

- **Employees** (officers, firefighters, dispatchers): see their own shifts, calendar and pay, bid for vacation and shifts, and send requests.
- **Schedulers** (supervisors): build rosters, fill open shifts, keep watches staffed and approve requests.
- **Administrators**: manage org settings, users, roles, connectors and logins.

Schedulers are power users who live in dense grids all day. That's why the guide covers spreadsheet-style selection, keyboard shortcuts, densities and a target screen size of 1512px (a 14-inch MacBook). Employees often use the app on a phone, so most employee patterns have a mobile layout.

## What the guide covers

The guide is published as two sites. The main guide has five groups; the MVP group follows the release plan. The Q2 pages are on a separate Q2 preview.

**Getting started**: the Overview and this brief (also in the guide as The Brief).

**Foundations**: colors and six themes exported from Figma (Light, Terra, Candy, Dark, Dusk, Miami Vice), typography (Roboto and Cousine), icons, spacing and layout, radius and elevation, motion.

**Components**: buttons, forms, status badges and feedback (alerts, notifications, confirmation dialogs, tooltips).

**MVP patterns**

| Page | What it shows |
| --- | --- |
| Navigation | The main sidebar: role-based variants, a collapsed rail, and pinned or overlay behavior. |
| Team View | The schedule by unit: people down the side, days across, coverage under each team. Desktop and mobile. |
| Location View | The schedule by location: posts and positions down the side, people in the cells. |
| Calendar | An employee's own calendar: month, week, day and agenda, with event details, sign-ups and tasks. |
| Day Details | One person's day on a timeline, and how leave takes precedence over the activities it overlaps. |
| Approvals | How schedulers approve timesheets, leave, trades and activity, one at a time or several at once. |
| Vacation Bidding | How employees bid for time off: wait for their turn, rank leave requests, submit. |
| Shift Bidding | The same flow for shifts on offer. |
| Keyboard Shortcuts | A quick reference panel, and a modal to change or turn off shortcuts. |

**Q2 patterns**

| Page | What it shows |
| --- | --- |
| Work Scheduling | The scheduler's main grid: open shifts, watches with their staffing, and people's shifts. You select cells as in a spreadsheet and edit them in a details panel beside the grid. |
| Employee View | One person's schedule as a calendar, a week per row, with weekly hours. Edits work as in Work Scheduling. |
| Activity View | Who works each activity, by location and day. You fill an empty place by picking someone. |

**Resources**: accessibility requirements, color vision (how the schedule views work for people who are color blind), Theme Export (download the themes as a Mantine theme and CSS variables), X-ray Mode (how to inspect the components in a demo) and the changelog.

Some pages are hidden until their content is ready: Data Tables, Calendar & Shift Cells, Schedule Views, Empty & Loading States, and Tokens & Code.

## How it's built

- **Stack**: Vite, React 19, TypeScript, Mantine 9, lucide-react and react-router 7. Links use hash URLs, so a link can point to one section of a page (`/#/patterns/navigation?section=pinning`).
- **Tokens are the single source of truth.** Colors, type, spacing, shift states, navigation and schedule values live in `src/tokens/`. The Mantine theme is built from them (`src/theme.ts`). Theme colors are raw Figma variable exports in `src/tokens/themes/`. Pages use CSS variables only, so every theme works.
- **The page registry** (`src/content/pages.ts`) drives the sidebar, the ⌘K search, the table of contents and the previous/next links. Adding a page means registering it and writing one file in `src/pages/`.
- **Reusable product pieces** live in `src/components/`: the app navigation, schedule grids, calendar, workforce grid and panel, bidding, sort, shortcuts and date pickers. Pages put them together into demos.
- The guide is **dark-first**, with a light toggle and the other themes.

## How design and code stay in sync

- **Figma to guide.** A designer shares a Figma frame or screenshot. We update the tokens and the demo, and save the screenshot in `public/figma/`. When a page is approved, it's marked `confirmed` (`draft`, `review` and `confirmed` exist in the data only and aren't shown in the guide) and gets a changelog entry.
- **Guide to Figma.** `npm run figma:capture` and `npm run figma:build` copy a live demo, in any state, into a Figma frame as editable layers bound to the file's color variables. The workflow is in `scripts/figma-capture/README.md`. In Claude Code you can just ask for it (the `figma-push` skill).
- **For developers**, X-ray mode (the scan button in the header, or Ctrl/⌘ Shift X) shows which Mantine component or Lucide icon each part of a demo is: point at it for its name, props and size, click it for the import, its props as code and its spacing, then point at something else to measure the distance. The panel also lists every component on the page and where it's used. Theme Export gives the themes as ready-to-use code. The guide's code snippets and Figma reference sections are hidden for now (`src/content/flags.ts`). They are still written and come back when the flags are turned on.

## Where things stand

- **MVP patterns** are confirmed.
- **Work Scheduling**: every step in its plan is built: the details panel, leave, out-of-unit and locked assignments, warnings, the bulk panel, attachments, the employee row, copy and paste, and Fill. **Employee View** and **Activity View** were added in December 2026.
- **What's next** is listed in `plans/workforce-scheduling.md` under "Later" and "Open questions". Examples: filtering by saved filters, a Day view, a mobile layout for the grid, the real hours cap and rest rules, and how InTime's Find Lists and Auto Fill rank people.

## Where to start

1. Open the live guide and try Team View, Work Scheduling and Vacation Bidding.
2. Run it locally: `npm install`, then `npm run dev` (http://localhost:5173).
3. Read these:
   - `README.md`: structure, and how to update themes from Figma.
   - `CLAUDE.md` (and `.github/copilot-instructions.md`): the project rules for adding pages, styling and copy, written for AI assistants but useful for anyone.
   - `plans/workforce-scheduling.md` and `plans/workforce-panel-review.md`: decisions and open questions for the Q2 views.
   - `src/content/changelog.ts` (Changelog page in the guide): what changed and when.
