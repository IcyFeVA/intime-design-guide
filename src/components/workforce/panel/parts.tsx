import { ActionIcon, Alert, Anchor, Button, Menu, Tabs, Text, Tooltip } from '@mantine/core'
import { ArrowUpRight, CopyPlus, Ellipsis, History, Lock, PlaneTakeoff, Plus, StickyNote, Trash2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type { Chip } from '../../schedule/data'
import { NoteText } from './AttachmentsTab'
import classes from '../WorkforcePanel.module.css'

type Preview = (action: string) => void

/**
 * The panel's footer: Assign, Leave, Copy to other cells and more. Assign and Copy show only where they can be used:
 * Assign saves blank cells' new assignment; Copy (one filled cell or open shift) starts copy mode, where each cell
 * clicked or dragged across gets the assignment. While copy mode is on, the button shows pressed and ends it.
 */
export function PanelFooter({ onPreview, onAssign, assignLabel = 'Assign', canAssign = true, onCopy, copying = false, onLeave, onDelete, deleteLabel = 'Delete', canLeave = true, withLeave = true, moreItems }: {
  onPreview: Preview
  /** Saves the new assignment. Missing: no Assign button. */
  onAssign?: () => void
  /** "Assign to 3" for several cells */
  assignLabel?: string
  /** False: Assign is disabled (a segment has no Activity yet) */
  canAssign?: boolean
  /** Starts copy mode, or ends it while `copying`. Missing: no Copy button. */
  onCopy?: () => void
  copying?: boolean
  /** Opens the leave entry. Missing: Leave is preview only. */
  onLeave?: () => void
  /** Missing: Delete is disabled */
  onDelete?: () => void
  deleteLabel?: string
  canLeave?: boolean
  /** False: no Leave button (an empty place in Activity View, which has nobody to give leave to) */
  withLeave?: boolean
  /** Extra ⋯ items, above History (e.g. the bulk panel's Load from template and Paste) */
  moreItems?: ReactNode
}) {
  return (
    <div className={classes.footer}>
      {onAssign && (
        <Button color="intime" className={classes.grow} leftSection={<Plus size={16} aria-hidden="true" />} onClick={onAssign} disabled={!canAssign}>
          {assignLabel}
        </Button>
      )}
      {withLeave && <Button variant="default" className={onAssign ? undefined : classes.grow} leftSection={<PlaneTakeoff size={16} aria-hidden="true" />} onClick={onLeave ?? (() => onPreview('Leave'))} disabled={!canLeave}>Leave</Button>}
      {onCopy && (
        <Tooltip label={copying ? 'Stop copying (Esc)' : 'Copy to other cells'}>
          <ActionIcon
            variant={copying ? 'filled' : 'default'}
            color={copying ? 'intime' : undefined}
            size={36}
            aria-label="Copy to other cells"
            aria-pressed={copying}
            onClick={onCopy}
          >
            <CopyPlus size={18} />
          </ActionIcon>
        </Tooltip>
      )}
      <Menu position="top-end" offset={6}>
        <Menu.Target>
          <Tooltip label="More actions">
            <ActionIcon variant="default" size={36} aria-label="More actions"><Ellipsis size={18} /></ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          {moreItems}
          <Menu.Item leftSection={<History size={16} aria-hidden="true" />} onClick={() => onPreview('History')}>History</Menu.Item>
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<Trash2 size={16} aria-hidden="true" />} onClick={onDelete} disabled={!onDelete}>{deleteLabel}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  )
}

/**
 * Details and Attachments (tags, assets, tasks and the note; `count` covers all four). The note also shows,
 * read-only, at the end of Details, with a link to edit it.
 */
export function PanelTabs({ details, attachments, count, note }: {
  details: ReactNode
  attachments: ReactNode
  count: number
  note?: string
}) {
  const [tab, setTab] = useState<string | null>('details')
  const root = useRef<HTMLDivElement>(null)
  /** Edit: open Attachments and put the cursor in the note */
  const editNote = () => {
    setTab('attachments')
    requestAnimationFrame(() => root.current?.querySelector<HTMLTextAreaElement>('textarea[data-note]')?.focus())
  }
  return (
    <Tabs ref={root} value={tab} onChange={setTab} classNames={{ root: classes.tabs, list: classes.tabList, panel: classes.tabPanel }}>
      <Tabs.List>
        <Tabs.Tab value="details">Details</Tabs.Tab>
        <Tabs.Tab value="attachments">Attachments <Text span c="dimmed" inherit className="tabular">({count})</Text></Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="details">
        {details}
        {note?.trim() && (
          <section className={classes.latestNote} aria-label="Note">
            <div className={classes.latestNoteHeading}>
              <h5 className={classes.attachHeading}><StickyNote size={14} aria-hidden="true" />Note</h5>
              <Anchor component="button" type="button" size="xs" aria-label="Edit note" onClick={editNote}>Edit</Anchor>
            </div>
            <NoteText text={note} />
          </section>
        )}
      </Tabs.Panel>
      <Tabs.Panel value="attachments">{attachments}</Tabs.Panel>
    </Tabs>
  )
}

/**
 * About the selected assignment. Locked (set outside scheduling, e.g. a court date): read-only. Out of branch (another
 * precinct) and out of unit (another unit here): where it's worked; both stay editable.
 */
export function AssignmentBanner({ chip }: { chip: Chip | null }) {
  if (chip?.locked) return <Banner icon={Lock}>Set by {chip.locked}. You can’t change it here.</Banner>
  if (chip?.branch) return <Banner icon={ArrowUpRight}>Working out of branch</Banner>
  if (chip?.outOfUnit) return <Banner icon={ArrowUpRight}>{chip.unit ? `Working for ${chip.unit} (out of unit)` : 'Working out of unit'}</Banner>
  return null
}

/** All assignment banners share one look: info light background, info icon and text */
function Banner({ icon: Icon, children }: { icon: typeof Lock; children: ReactNode }) {
  return (
    <Alert variant="light" color="intime" icon={<Icon size={18} aria-hidden="true" />} classNames={{ root: classes.banner, icon: classes.bannerIcon, message: classes.bannerMessage }}>
      {children}
    </Alert>
  )
}
