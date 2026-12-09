import type { ReactNode } from 'react'
import { ActionIcon, Badge, Button, Code, Group, Kbd, List, Menu, Table, Text, TextInput, Tooltip } from '@mantine/core'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ScanEye, Search } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Section from '../../components/Section'
import Preview from '../../components/Preview'
import { openXRay } from '../../components/xray/events'

/** A small toolbar to practice on: buttons with icons, a tooltip, a menu and a field. */
function PracticeToolbar() {
  return (
    <Group gap={8} wrap="wrap">
      <Menu position="bottom-start">
        <Menu.Target>
          <Button variant="default" rightSection={<ChevronDown size={16} aria-hidden="true" />}>Day Patrol</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Team</Menu.Label>
          <Menu.Item>Day Patrol</Menu.Item>
          <Menu.Item>Night Patrol</Menu.Item>
          <Menu.Item>Engine 12</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Tooltip label="Previous week">
        <ActionIcon variant="default" size={36} aria-label="Previous week"><ChevronLeft size={18} /></ActionIcon>
      </Tooltip>
      <Button variant="default" fw={400} leftSection={<CalendarDays size={18} aria-hidden="true" />}>Jun 1 – Jun 7, 2026</Button>
      <Tooltip label="Next week">
        <ActionIcon variant="default" size={36} aria-label="Next week"><ChevronRight size={18} /></ActionIcon>
      </Tooltip>
      <TextInput placeholder="Search co-workers" aria-label="Search co-workers" leftSection={<Search size={16} aria-hidden="true" />} w={200} />
      <Badge variant="light" color="intime">99th Precinct</Badge>
    </Group>
  )
}

const keys: { keys: string[]; action: ReactNode }[] = [
  { keys: ['Ctrl/⌘', 'Shift', 'X'], action: 'Turn X-ray on or off' },
  { keys: ['Alt'], action: 'Hold it to click through to the demo (or, with “Click uses demo”, to inspect)' },
  { keys: ['↑'], action: 'Select the component around the selection' },
  { keys: ['↓'], action: 'Select the first component inside it' },
  { keys: ['Esc'], action: 'Deselect (an open menu or dialog stays open)' },
]

export default function XRayModePage() {
  return (
    <>
      <PageHeader />

      <Section id="try" title="Try it" description="X-ray works on every demo in the guide, and on the menus, popovers and dialogs they open. Turn it on, then point at the toolbar below.">
        <Group gap="sm" mb="md">
          <Button leftSection={<ScanEye size={16} aria-hidden="true" />} onClick={openXRay}>Turn on X-ray</Button>
          <Text size="sm" c="dimmed">or use the scan button in the header, or <Kbd size="xs">Ctrl/⌘</Kbd> <Kbd size="xs">Shift</Kbd> <Kbd size="xs">X</Kbd></Text>
        </Group>
        <Preview title="Practice toolbar">
          <PracticeToolbar />
        </Preview>
      </Section>

      <Section id="inspect" title="Inspect a component" description="Point at anything for its name, main props and size. Click it to see the rest in the panel.">
        <List size="sm" spacing={6}>
          <List.Item><strong>Props as code.</strong> Copy the JSX to rebuild the component. Icons show by name: <Code>{'leftSection={<CalendarDays size={18} />}'}</Code>.</List.Item>
          <List.Item><strong>Import.</strong> One click copies <Code>{"import { Button } from '@mantine/core'"}</Code>.</List.Item>
          <List.Item><strong>“In …”</strong> names the guide components around it, e.g. <Code>RangeStepper</Code>, so you know which file to open.</List.Item>
          <List.Item><strong>Parts.</strong> The tag names the part under the pointer (<Code>label</Code>, <Code>section</Code>). Style it with <Code>classNames</Code>.</List.Item>
          <List.Item><strong>Any element.</strong> Switch on <strong>Inspect every element</strong> to point at spans, divs and cells too (outlined in blue). You get the CSS module classes by name (<Code>.code</Code>), the props as written (<Code>{'className={classes.code}'}</Code>), the text and the component that renders it. Up and Down then move one element at a time.</List.Item>
          <List.Item><strong>Spacing and color.</strong> Margin, border and padding in a diagram (tinted on the page too), plus font, colors, radius, gap and the CSS variables Mantine sets.</List.Item>
        </List>
      </Section>

      <Section id="measure" title="Measure" description="Select a component, then point at another one. Red lines show the distance in pixels.">
        <List size="sm" spacing={6}>
          <List.Item>Side by side: the gap between them.</List.Item>
          <List.Item>One inside the other: the space on each side, e.g. an icon’s distance to its button’s edges.</List.Item>
          <List.Item>To check a gap or a padding against the spacing scale, compare it with <Code>--mantine-spacing-*</Code> on Spacing & Layout.</List.Item>
        </List>
      </Section>

      <Section id="census" title="Find every use" description="With nothing selected, the panel lists every component and icon on the page, with how often and in which sections.">
        <List size="sm" spacing={6}>
          <List.Item>Point at a name to light up every place it’s used. Click it to select the first one, then step through the rest with the arrows.</List.Item>
          <List.Item>Pick a section to see what one demo is made of.</List.Item>
          <List.Item>Switch on <strong>Outline every component</strong> to outline them all at once.</List.Item>
        </List>
      </Section>

      <Section id="keys" title="Keys">
        <Table.ScrollContainer minWidth={560} className="doc-table">
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <Table.Tbody>
              {keys.map((row) => (
                <Table.Tr key={row.keys.join('+')}>
                  <Table.Td w={180}><Group gap={4} wrap="nowrap">{row.keys.map((key) => <Kbd key={key} size="xs">{key}</Kbd>)}</Group></Table.Td>
                  <Table.Td><Text size="sm">{row.action}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" mt="md">To inspect a menu or dialog, open it with <Kbd size="xs">Alt</Kbd>-click, let go of Alt, then click inside it. Try it on Day Patrol above.</Text>
      </Section>

      <Section id="good-to-know" title="Good to know">
        <List size="sm" spacing={6}>
          <List.Item>Props are what the component was given. Theme defaults don’t show there; check the computed values for what you see.</List.Item>
          <List.Item>Props a Tooltip or Menu.Target adds to its child are left out, so the code matches what was written.</List.Item>
          <List.Item>By default X-ray picks the nearest Mantine component, so a plain <Code>div</Code> lights up the component around it. Switch on Inspect every element to get the element itself.</List.Item>
          <List.Item>An icon imported under an older name (<Code>Code2</Code>) shows its current name, with the old one under “Also imported as”.</List.Item>
          <List.Item>The panel covers a corner of the screen. Move it to the other side with the button in its header.</List.Item>
        </List>
      </Section>
    </>
  )
}
