import type { ReactNode } from 'react'
import { Anchor, Code, List, Stack, Table, Text } from '@mantine/core'
import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'
import { findPage, inSite } from '../content/pages'
import Section from '../components/Section'
import classes from './Brief.module.css'

/** Mirrors `intime-newweb-brief.md` at the repo root. Keep the two in sync. */

/** A link to a guide page. Pages that live on the other site (Q2 on the main site, and the reverse) show as plain text. */
function PageLink({ to, children }: { to: string; children: ReactNode }) {
  const page = findPage(to)
  if (page && !inSite(page)) return <>{children}</>
  return <Anchor component={Link} to={to} inherit>{children}</Anchor>
}

function PatternTable({ rows }: { rows: [string, string, string][] }) {
  return (
    <Table.ScrollContainer minWidth={560} className="doc-table">
      <Table verticalSpacing="sm" horizontalSpacing="md">
        <Table.Thead>
          <Table.Tr><Table.Th>Page</Table.Th><Table.Th>What it shows</Table.Th></Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(([path, title, text]) => (
            <Table.Tr key={path}>
              <Table.Td className={classes.pageCell}><PageLink to={path}>{title}</PageLink></Table.Td>
              <Table.Td>{text}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}

const mvpPatterns: [string, string, string][] = [
  ['/patterns/navigation', 'Navigation', 'The main sidebar: role-based variants, a collapsed rail, and pinned or overlay behavior.'],
  ['/patterns/team-view', 'Team View', 'The schedule by unit: people down the side, days across, coverage under each team. Desktop and mobile.'],
  ['/patterns/location-view', 'Location View', 'The schedule by location: posts and positions down the side, people in the cells.'],
  ['/patterns/calendar', 'Calendar', 'An employee’s own calendar: month, week, day and agenda, with event details, sign-ups and tasks.'],
  ['/patterns/day-details', 'Day Details', 'One person’s day on a timeline, and how leave takes precedence over the activities it overlaps.'],
  ['/patterns/approvals', 'Approvals', 'How schedulers approve timesheets, leave, trades and activity, one at a time or several at once.'],
  ['/patterns/vacation-bidding', 'Vacation Bidding', 'How employees bid for time off: wait for their turn, rank leave requests, submit.'],
  ['/patterns/shift-bidding', 'Shift Bidding', 'The same flow for shifts on offer.'],
  ['/patterns/keyboard-shortcuts', 'Keyboard Shortcuts', 'A quick reference panel, and a modal to change or turn off shortcuts.'],
]

const q2Patterns: [string, string, string][] = [
  ['/patterns/workforce-scheduling', 'Work Scheduling', 'The scheduler’s main grid: open shifts, watches with their staffing, and people’s shifts. You select cells as in a spreadsheet and edit them in a details panel beside the grid.'],
  ['/patterns/employee-view', 'Employee View', 'One person’s schedule as a calendar, a week per row, with weekly hours. Edits work as in Work Scheduling.'],
  ['/patterns/activity-view', 'Activity View', 'Who works each activity, by location and day. You fill an empty place by picking someone.'],
]

export default function Brief() {
  return (
    <>
      <PageHeader />

      <Section id="what-this-is" title="What this is">
        <Stack gap="md" className={classes.prose}>
          <Text>
            <Anchor href="https://www.intime.com" target="_blank" rel="noreferrer" inherit>InTime</Anchor> makes workforce scheduling software for police, fire and EMS agencies. We are designing its <strong>new web app</strong>, called “newweb” internally.
          </Text>
          <Text>
            This guide is the app’s <strong>design guide</strong>. It shows how the new app should look and behave. It doesn’t describe the screens in static specs. It shows them as live, clickable demos built with the product’s own stack (React, Mantine 9 and Lucide icons). Developers can copy tokens, components and behavior straight into the app, and designers and product people can try a flow before anyone builds it.
          </Text>
          <List spacing="xs">
            <List.Item>Live guide: <Anchor href="https://glowing-bassoon-3612o84.pages.github.io/" target="_blank" rel="noreferrer" inherit>glowing-bassoon-3612o84.pages.github.io</Anchor> (updates on every push to <Code>master</Code>).</List.Item>
            <List.Item>Q2 preview: <Anchor href="https://glowing-bassoon-3612o84.pages.github.io/preview/" target="_blank" rel="noreferrer" inherit>glowing-bassoon-3612o84.pages.github.io/preview</Anchor> (the Q2 pages only, updated with the guide).</List.Item>
            <List.Item>Both need a sign-in with a GitHub account that can read Intime-Application/OneClient-DesignGuide.</List.Item>
            <List.Item>Every name, schedule and number in it is made up. Nothing is saved, and the guide makes no network calls and has no sign-in.</List.Item>
          </List>
        </Stack>
      </Section>

      <Section id="who-its-for" title="Who the app is for">
        <Stack gap="md" className={classes.prose}>
          <Text>The app has three roles. One person can hold several of them and switch between them from the navigation:</Text>
          <List spacing="xs">
            <List.Item><strong>Employees</strong> (officers, firefighters, dispatchers): see their own shifts, calendar and pay, bid for vacation and shifts, and send requests.</List.Item>
            <List.Item><strong>Schedulers</strong> (supervisors): build rosters, fill open shifts, keep watches staffed and approve requests.</List.Item>
            <List.Item><strong>Administrators</strong>: manage org settings, users, roles, connectors and logins.</List.Item>
          </List>
          <Text>
            Schedulers are power users who live in dense grids all day. That’s why the guide covers spreadsheet-style selection, keyboard shortcuts, densities and a target screen size of 1512px (a 14-inch MacBook). Employees often use the app on a phone, so most employee patterns have a mobile layout.
          </Text>
        </Stack>
      </Section>

      <Section id="what-it-covers" title="What the guide covers" description="The guide is published as two sites. The main guide has five groups; the MVP group follows the release plan. The Q2 pages are on a separate Q2 preview.">
        <Stack gap="lg" className={classes.prose}>
          <Text><strong>Getting started</strong>: the <PageLink to="/">Overview</PageLink> and this brief.</Text>
          <Text>
            <strong>Foundations</strong>: <PageLink to="/foundations/colors">colors</PageLink> and six themes exported from Figma (Light, Terra, Candy, Dark, Dusk, Miami Vice), <PageLink to="/foundations/typography">typography</PageLink> (Roboto and Cousine), <PageLink to="/foundations/icons">icons</PageLink>, <PageLink to="/foundations/spacing-layout">spacing and layout</PageLink>, <PageLink to="/foundations/radius-elevation">radius and elevation</PageLink>, <PageLink to="/foundations/motion">motion</PageLink>.
          </Text>
          <Text>
            <strong>Components</strong>: <PageLink to="/components/buttons">buttons</PageLink>, <PageLink to="/components/forms">forms</PageLink>, <PageLink to="/components/status-badges">status badges</PageLink> and <PageLink to="/components/feedback">feedback</PageLink> (alerts, notifications, confirmation dialogs, tooltips).
          </Text>
          <div>
            <Text fw={600} mb="xs">MVP patterns</Text>
            <PatternTable rows={mvpPatterns} />
          </div>
          <div>
            <Text fw={600} mb="xs">Q2 patterns</Text>
            <PatternTable rows={q2Patterns} />
          </div>
          <Text>
            <strong>Resources</strong>: <PageLink to="/resources/accessibility">accessibility</PageLink> requirements, <PageLink to="/resources/color-vision">color vision</PageLink> (how the schedule views work for people who are color blind), <PageLink to="/resources/theme-export">Theme Export</PageLink> (download the themes as a Mantine theme and CSS variables), <PageLink to="/resources/x-ray-mode">X-ray Mode</PageLink> (how to inspect the components in a demo) and the <PageLink to="/resources/changelog">changelog</PageLink>.
          </Text>
          <Text c="dimmed">
            Some pages are hidden until their content is ready: Data Tables, Calendar & Shift Cells, Schedule Views, Empty & Loading States, and Tokens & Code.
          </Text>
        </Stack>
      </Section>

      <Section id="how-its-built" title="How it’s built">
        <List spacing="sm" className={classes.prose}>
          <List.Item><strong>Stack</strong>: Vite, React 19, TypeScript, Mantine 9, lucide-react and react-router 7. Links use hash URLs, so a link can point to one section of a page (<Code>/#/patterns/navigation?section=pinning</Code>).</List.Item>
          <List.Item><strong>Tokens are the single source of truth.</strong> Colors, type, spacing, shift states, navigation and schedule values live in <Code>src/tokens/</Code>. The Mantine theme is built from them (<Code>src/theme.ts</Code>). Theme colors are raw Figma variable exports in <Code>src/tokens/themes/</Code>. Pages use CSS variables only, so every theme works.</List.Item>
          <List.Item><strong>The page registry</strong> (<Code>src/content/pages.ts</Code>) drives the sidebar, the ⌘K search, the table of contents and the previous/next links. Adding a page means registering it and writing one file in <Code>src/pages/</Code>.</List.Item>
          <List.Item><strong>Reusable product pieces</strong> live in <Code>src/components/</Code>: the app navigation, schedule grids, calendar, workforce grid and panel, bidding, sort, shortcuts and date pickers. Pages put them together into demos.</List.Item>
          <List.Item>The guide is <strong>dark-first</strong>, with a light toggle and the other themes.</List.Item>
        </List>
      </Section>

      <Section id="design-and-code" title="How design and code stay in sync">
        <List spacing="sm" className={classes.prose}>
          <List.Item><strong>Figma to guide.</strong> A designer shares a Figma frame or screenshot. We update the tokens and the demo, and save the screenshot in <Code>public/figma/</Code>. When a page is approved, it’s marked <Code>confirmed</Code> (<Code>draft</Code>, <Code>review</Code> and <Code>confirmed</Code> exist in the data only and aren’t shown in the guide) and gets a changelog entry.</List.Item>
          <List.Item><strong>Guide to Figma.</strong> <Code>npm run figma:capture</Code> and <Code>npm run figma:build</Code> copy a live demo, in any state, into a Figma frame as editable layers bound to the file’s color variables. The workflow is in <Code>scripts/figma-capture/README.md</Code>. In Claude Code you can just ask for it (the <Code>figma-push</Code> skill).</List.Item>
          <List.Item><strong>For developers</strong>, X-ray mode (the scan button in the header, or Ctrl/⌘ Shift X) shows which Mantine component or Lucide icon each part of a demo is: point at it for its name, props and size, click it for the import, its props as code and its spacing, then point at something else to measure the distance. The panel also lists every component on the page and where it’s used. <PageLink to="/resources/theme-export">Theme Export</PageLink> gives the themes as ready-to-use code. The guide’s code snippets and Figma reference sections are hidden for now (<Code>src/content/flags.ts</Code>). They are still written and come back when the flags are turned on.</List.Item>
        </List>
      </Section>

      <Section id="where-things-stand" title="Where things stand">
        <List spacing="sm" className={classes.prose}>
          <List.Item><strong>MVP patterns</strong> are confirmed.</List.Item>
          <List.Item><strong><PageLink to="/patterns/workforce-scheduling">Work Scheduling</PageLink></strong>: every step in its plan is built: the details panel, leave, out-of-unit and locked assignments, warnings, the bulk panel, attachments, the employee row, copy and paste, and Fill. <strong><PageLink to="/patterns/employee-view">Employee View</PageLink></strong> and <strong><PageLink to="/patterns/activity-view">Activity View</PageLink></strong> were added in December 2026.</List.Item>
          <List.Item><strong>What’s next</strong> is listed in <Code>plans/workforce-scheduling.md</Code> under “Later” and “Open questions”. Examples: filtering by saved filters, a Day view, a mobile layout for the grid, the real hours cap and rest rules, and how InTime’s Find Lists and Auto Fill rank people.</List.Item>
        </List>
      </Section>

      <Section id="where-to-start" title="Where to start">
        <List type="ordered" spacing="sm" className={classes.prose}>
          <List.Item>Try <PageLink to="/patterns/team-view">Team View</PageLink>, <PageLink to="/patterns/workforce-scheduling">Work Scheduling</PageLink> and <PageLink to="/patterns/vacation-bidding">Vacation Bidding</PageLink>.</List.Item>
          <List.Item>Run it locally: <Code>npm install</Code>, then <Code>npm run dev</Code> (http://localhost:5173).</List.Item>
          <List.Item>
            Read these:
            <List spacing={4} mt={6} withPadding>
              <List.Item><Code>README.md</Code>: structure, and how to update themes from Figma.</List.Item>
              <List.Item><Code>CLAUDE.md</Code> (and <Code>.github/copilot-instructions.md</Code>): the project rules for adding pages, styling and copy, written for AI assistants but useful for anyone.</List.Item>
              <List.Item><Code>plans/workforce-scheduling.md</Code> and <Code>plans/workforce-panel-review.md</Code>: decisions and open questions for the Q2 views.</List.Item>
              <List.Item><Code>src/content/changelog.ts</Code> (the <PageLink to="/resources/changelog">Changelog</PageLink> page): what changed and when.</List.Item>
            </List>
          </List.Item>
        </List>
      </Section>
    </>
  )
}
