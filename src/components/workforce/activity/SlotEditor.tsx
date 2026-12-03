import { useMemo, useState } from 'react'
import { Stack, Text } from '@mantine/core'
import { formatHeader, segmentHours, segmentKind, type Chip } from '../../schedule/data'
import { dayKey, HOME_BRANCH, shortName, type WorkforceMember, type WorkforceSegment } from '../data'
import { assignDay } from '../model'
import type { EditCommit } from '../useScheduleEdits'
import { fillCandidates, openShiftChip, type FillCandidate } from '../fill'
import { dayWarnings } from '../warnings'
import { EmployeeRow } from '../panel/EmployeeRow'
import { DraftForm } from '../panel/DraftForm'
import { PanelFooter } from '../panel/parts'
import { WarningStack } from '../panel/Warnings'
import { blankDetails, draftChips, draftLabel, draftReady, draftSegment, type Draft } from '../panel/draft'
import { formatSpan } from '../panel/format'
import { locationPath } from './activities'
import type { ActivitySlot } from './model'
import panel from '../WorkforcePanel.module.css'

type Preview = (action: string) => void

/** Where an assignment landed, to select its cell: the person, the day, and how to tell it from their other cells */
export interface Assigned {
  member: string
  day: number
  match: (chip: Chip) => boolean
}

/** A new assignment for an empty place: one segment of its activity, with the set times and the place's location */
const slotDraft = (slot: ActivitySlot): Draft => {
  const { start, end } = segmentHours({ code: slot.code })
  const segment: WorkforceSegment = { ...draftSegment(slot.code, start, end, slot.key), details: { ...blankDetails(slot.code, slot.key), location: slot.location } }
  return { chips: [{ segments: [segment] }], auto: { times: true, location: false } }
}

/** The draft's start and end, as an open shift the candidate list can check people against */
const asShift = (draft: Draft, slot: ActivitySlot) => {
  const hours = draft.chips.flatMap((chip) => chip.segments.map(segmentHours))
  const code = draft.chips[0].segments[0].code || slot.code
  return {
    id: slot.key, day: slot.day, watch: 'day' as const, code, status: 'open' as const, needed: 1, location: slot.location,
    start: Math.min(...hours.map((h) => h.start)), end: Math.max(...hours.map((h) => h.end)),
  }
}

/** A person's assignments at the same time as `start`–`end` */
const clashes = (chips: Chip[], start: number, end: number) => chips.filter((chip) => {
  const hours = chip.segments.map(segmentHours)
  return Math.min(...hours.map((h) => h.start)) < end && Math.max(...hours.map((h) => h.end)) > start
})
/** Leave and assignments set outside scheduling stay: someone on them can't be moved */
const fixed = (chip: Chip) => !!chip.locked || chip.segments.some((segment) => segmentKind(segment) === 'leave')
/** "PatS 12:00–22:00" */
const clashLabel = (chip: Chip) => {
  const hours = chip.segments.map(segmentHours)
  return `${chip.segments[0].code} ${formatSpan(Math.min(...hours.map((h) => h.start)), Math.max(...hours.map((h) => h.end)))}`
}

/** A candidate, and when they work something else then, what assigning them moves them from */
type SlotCandidate = FillCandidate & { moves?: string }

/**
 * Who could work the place. Someone who works another assignment then can still be picked: assigning moves them
 * (their other assignment goes). Someone on leave or on an assignment set outside scheduling can't.
 */
function slotCandidates(shift: ReturnType<typeof asShift>, people: WorkforceMember[]): SlotCandidate[] {
  return fillCandidates(shift, people).map((candidate) => {
    if (candidate.group !== 'busy') return candidate
    const { member } = candidate
    const chips = member.chips(shift.day)
    const other = clashes(chips, shift.start, shift.end)
    if (!other.length || other.some(fixed)) return candidate
    const result = assignDay(chips, [], openShiftChip(shift))
    if (result.error) return candidate
    const after: WorkforceMember = { ...member, chips: (day) => (day === shift.day ? result.chips : member.chips(day)) }
    return { ...candidate, moves: other.map(clashLabel).join(', '), warnings: dayWarnings(after, shift.day) }
  })
}

/** Picker groups: who is free, who would get a warning, who works something else then (moved), and who can't be picked */
function candidateOptions(candidates: SlotCandidate[]) {
  const groups: [string, (candidate: SlotCandidate) => boolean][] = [
    ['Available', (candidate) => candidate.group === 'available'],
    ['With warnings', (candidate) => candidate.group === 'warnings'],
    ['Moves from another assignment', (candidate) => !!candidate.moves],
    ['Busy', (candidate) => candidate.group === 'busy' && !candidate.moves],
  ]
  return groups.flatMap(([group, test]) => {
    const items = candidates.filter(test)
      .sort((a, b) => a.weekHours - b.weekHours || a.member.last.localeCompare(b.member.last))
      .map((candidate) => ({ value: candidate.member.id, label: shortName(candidate.member), disabled: candidate.group === 'busy' && !candidate.moves }))
    return items.length ? [{ group, items }] : []
  })
}

/**
 * The panel for empty places in Activity View. One place: pick someone (free people first; someone working another
 * assignment then is moved from it; leave and locked assignments can't be moved), adjust the new assignment like a
 * blank cell in Work Scheduling (segments, times, fields), then Assign. Several places: pick someone and Assign to all
 * of them; they're moved from what they work then, and places on days they're on leave or locked are skipped.
 */
export function SlotEditor(props: {
  slots: ActivitySlot[]
  /** Everyone, as edited */
  people: WorkforceMember[]
  /** Who the place starts with: the last person selected, when they can take it */
  defaultEmployee?: string | null
  /** Someone was picked (null: cleared) */
  onPick?: (id: string | null) => void
  onEdit: (commit: EditCommit) => void
  onStatus: (text: string) => void
  onPreview: Preview
  /** After Assign: select the new cell */
  onAssigned: (to: Assigned) => void
}) {
  return props.slots.length === 1 ? <OneSlot {...props} slot={props.slots[0]} /> : <SeveralSlots {...props} />
}

function OneSlot({ slot, people, defaultEmployee, onPick, onEdit, onStatus, onPreview, onAssigned }: Parameters<typeof SlotEditor>[0] & { slot: ActivitySlot }) {
  const [draft, setDraft] = useState(() => slotDraft(slot))
  const [branch, setBranch] = useState<string | null>(null)
  const shift = asShift(draft, slot)
  const { code, start, end } = shift
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `shift` is rebuilt each render; its code and times are what count
  const candidates = useMemo(() => slotCandidates(shift, people), [code, start, end, people])
  const byId = new Map(candidates.map((candidate) => [candidate.member.id, candidate]))
  const [picked, setPicked] = useState<string | null>(() => {
    const last = defaultEmployee ? byId.get(defaultEmployee) : undefined
    return last && (last.group !== 'busy' || last.moves) ? last.member.id : null
  })
  const pick = (id: string | null) => { setPicked(id); onPick?.(id) }
  const chosen = picked ? byId.get(picked) : undefined
  const ready = !!chosen && (chosen.group !== 'busy' || !!chosen.moves) && draftReady(draft)

  const assign = () => {
    if (!chosen || !ready) return
    const { member } = chosen
    let chips = member.chips(slot.day)
    for (const chip of draftChips(draft, branch)) {
      const result = assignDay(chips, [], chip)
      if (result.error) {
        onStatus(`Can’t assign ${shortName(member)}: on ${formatHeader(slot.day)} they ${result.error}.`)
        return
      }
      chips = result.chips
    }
    onEdit({ days: [[dayKey(member.id, slot.day), chips]] })
    const moved = chosen.moves ? ` from ${chosen.moves}` : ''
    onStatus(`${moved ? 'Moved' : 'Assigned'} ${shortName(member)}${moved} to ${draftLabel(draft)} at ${locationPath(slot.location)}, ${formatHeader(slot.day)}. Undo reverts it.`)
    const first = draft.chips[0].segments[0]
    onAssigned({ member: member.id, day: slot.day, match: (chip) => chip.segments.some((segment) => segment.code === first.code && segmentHours(segment).start === segmentHours(first).start) })
  }

  return (
    <>
      <div className={panel.scroll}>
        <div className={panel.body}>
          <EmployeeRow
            value={picked}
            day={slot.day}
            onChange={pick}
            options={candidateOptions(candidates)}
            detail={(id) => {
              const candidate = byId.get(id)
              if (!candidate) return undefined
              if (candidate.moves) return `Moves from ${candidate.moves}`
              if (candidate.busy) return candidate.busy
              if (candidate.warnings.length) return candidate.warnings.map((warning) => warning.title).join(', ')
              return `${candidate.weekHours}h this week`
            }}
            placeholder="Choose employee"
            hint="Pick the person, then Assign"
            onPreview={onPreview}
          />
          {chosen?.moves && <Text size="sm" c="dimmed">Assigning moves {shortName(chosen.member)} from {chosen.moves}. That place opens up.</Text>}
          {chosen && <WarningStack warnings={chosen.warnings} onSelectBlock={() => {}} />}
          {!chosen && (
            <Text size="sm" c="dimmed">
              {slot.needed ? 'This place is needed and still empty.' : 'An extra place: the location already has the people it needs.'} Pick who works it, then Assign.
            </Text>
          )}
          <DraftForm
            value={draft}
            onChange={setDraft}
            branch={branch ?? HOME_BRANCH}
            onBranch={(value) => setBranch(value === HOME_BRANCH ? null : value)}
            seed={slot.key}
            day={slot.day}
            onPreview={onPreview}
          />
        </div>
      </div>
      <PanelFooter onPreview={onPreview} onAssign={assign} canAssign={ready} withLeave={false} />
    </>
  )
}

function SeveralSlots({ slots, people, defaultEmployee, onPick, onEdit, onStatus, onPreview, onAssigned }: Parameters<typeof SlotEditor>[0]) {
  // Per person: on how many of the places they'd be moved from another assignment, and on how many they can't be placed
  const candidates = useMemo(() => {
    const per = slots.map((slot) => slotCandidates(asShift(slotDraft(slot), slot), people))
    return people.map((member, index) => {
      const results = per.map((list) => list[index])
      const blocked = results.filter((result) => result.group === 'busy' && !result.moves).length
      const moves = results.filter((result) => result.moves).length
      const warned = results.filter((result) => result.group === 'warnings').length
      return { member, blocked, moves, warned }
    })
  }, [slots, people])
  const byId = new Map(candidates.map((candidate) => [candidate.member.id, candidate]))
  const [picked, setPicked] = useState<string | null>(() => {
    const last = defaultEmployee ? byId.get(defaultEmployee) : undefined
    return last && last.blocked < slots.length ? last.member.id : null
  })
  const pick = (id: string | null) => { setPicked(id); onPick?.(id) }
  const options = [
    { group: 'Available for all', items: candidates.filter((c) => !c.blocked && !c.moves) },
    { group: 'Busy on some of them', items: candidates.filter((c) => (c.blocked || c.moves) && c.blocked < slots.length) },
    { group: 'Can’t take any of them', items: candidates.filter((c) => c.blocked === slots.length) },
  ].filter((group) => group.items.length).map((group) => ({
    group: group.group,
    items: group.items.map((c) => ({ value: c.member.id, label: shortName(c.member), disabled: c.blocked === slots.length })),
  }))

  const assign = () => {
    const member = picked ? people.find((person) => person.id === picked) : undefined
    if (!member) return
    const byDay = new Map<number, Chip[]>()
    /** What this Assign placed, per day: a later place at the same time is skipped, not moved over it */
    const placed = new Map<number, { start: number; end: number }[]>()
    const done: ActivitySlot[] = []
    const skipped: string[] = []
    let moved = 0
    for (const slot of [...slots].sort((a, b) => a.day - b.day)) {
      const chips = byDay.get(slot.day) ?? member.chips(slot.day)
      const shift = asShift(slotDraft(slot), slot)
      const skip = (why: string) => skipped.push(`${formatHeader(slot.day)} (${why})`)
      if ((placed.get(slot.day) ?? []).some((span) => span.start < shift.end && span.end > shift.start)) { skip('already placed then'); continue }
      const other = clashes(chips, shift.start, shift.end)
      const stays = other.find(fixed)
      if (stays) { skip(stays.locked ? `${stays.segments[0].code} set by ${stays.locked}` : `on ${stays.segments[0].code}`); continue }
      const result = assignDay(chips, [], draftChips(slotDraft(slot), null)[0])
      if (result.error) { skip(result.error); continue }
      moved += other.length
      byDay.set(slot.day, result.chips)
      placed.set(slot.day, [...(placed.get(slot.day) ?? []), { start: shift.start, end: shift.end }])
      done.push(slot)
    }
    if (done.length) {
      onEdit({ days: [...byDay].map(([day, chips]) => [dayKey(member.id, day), chips]) })
      const first = done[0]
      onAssigned({ member: member.id, day: first.day, match: (chip) => chip.segments.some((segment) => segment.code === first.code) })
    }
    const parts = []
    if (done.length) {
      const from = moved ? `, moved from ${moved} other ${moved === 1 ? 'assignment' : 'assignments'}` : ''
      parts.push(`Assigned ${shortName(member)} to ${done.length} ${done.length === 1 ? 'place' : 'places'}${from}. Undo reverts it.`)
    }
    if (skipped.length) parts.push(`Skipped ${skipped.join('; ')}.`)
    onStatus(parts.join(' '))
  }

  const shown = slots.slice(0, 6)
  return (
    <>
      <div className={panel.scroll}>
        <div className={panel.body}>
          <EmployeeRow
            value={picked}
            day={slots[0].day}
            onChange={pick}
            options={options}
            detail={(id) => {
              const candidate = byId.get(id)
              if (!candidate) return undefined
              const parts = []
              if (candidate.blocked) parts.push(`On leave or locked on ${candidate.blocked}`)
              if (candidate.moves) parts.push(`Moves on ${candidate.moves}`)
              if (candidate.warned) parts.push(`Warnings on ${candidate.warned}`)
              return parts.join(' · ') || undefined
            }}
            placeholder="Choose employee"
            hint="Pick the person, then Assign"
            onPreview={onPreview}
          />
          <Stack gap={6}>
            <Text size="sm" fw={600}>{slots.length} empty places</Text>
            {shown.map((slot) => {
              const { start, end } = segmentHours({ code: slot.code })
              return (
                <Text size="sm" key={slot.key} className="tabular">
                  {slot.code} {formatSpan(start, end)} · {locationPath(slot.location)} · {formatHeader(slot.day)}
                </Text>
              )
            })}
            {slots.length > shown.length && <Text size="sm" c="dimmed">and {slots.length - shown.length} more</Text>}
            <Text size="sm" c="dimmed">Each place gets its activity with the set times. Where the person works something else then, they’re moved from it. Places they’re on leave or locked for are skipped.</Text>
          </Stack>
        </div>
      </div>
      <PanelFooter onPreview={onPreview} onAssign={assign} assignLabel={`Assign to ${slots.length}`} canAssign={!!picked} withLeave={false} />
    </>
  )
}
