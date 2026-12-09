import { useState } from 'react'
import type { BidKind, BidMode, BidState } from '../../tokens/bidding'
import { leaveTypeLabel, ordinal } from '../../tokens/bidding'
import { dayOf } from '../schedule/data'
import {
  formatSpan, initialBids, isDecided, move, offeredShiftsFor, plural, requestForShift, type Bid, type BidRequest, type OfferedShift,
} from './data'

export type BidStatusFilter = 'all' | BidState

/** Where the employee is going when they leave the open bid: another bid, or another Sign-Ups tab */
export type LeaveTarget = { kind: 'bid'; id: string } | { kind: 'tab'; tab: string }

export interface VacationBiddingOptions {
  /** Changes the starting bids, e.g. to open the demo with ranked requests or a submitted bid */
  setup?: (bids: Bid[]) => Bid[]
  /** The bid that is open at first */
  activeId?: string
  /** Turn-based (default) or all at once */
  mode?: BidMode
  /** Vacation bids (default) or shift bids */
  kind?: BidKind
}

/** The other Sign-Ups tab documented in this guide, by kind */
const otherTab: Record<BidKind, { tab: string; page: string }> = {
  vacation: { tab: 'Shift Bids', page: 'Shift Bidding' },
  shift: { tab: 'Vacation Bids', page: 'Vacation Bidding' },
}

/** Bids you can still change before submitting */
const isDraft = (bid: Bid | null) => bid?.state === 'your-turn' || bid?.state === 'open'

/** State for the vacation bidding demo: the bids, the open one, filters and every action on requests. */
export function useVacationBidding({ setup = (bids) => bids, kind = 'vacation', activeId: initialActive = kind === 'shift' ? 'winter-coverage' : 'summer', mode: initialMode = 'turn-based' }: VacationBiddingOptions = {}) {
  const [mode, setModeState] = useState<BidMode>(initialMode)
  const [bids, setBids] = useState<Bid[]>(() => setup(initialBids(initialMode, kind)))
  const [activeId, setActiveId] = useState(initialActive)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<BidStatusFilter>('all')
  const [dateRange, setDateRange] = useState<[number, number]>([dayOf(2026, 3, 1), dayOf(2027, 3, 18)])
  const [hint, setHint] = useState<string | null>(null)
  /** Leaving a bid with unsubmitted requests waits for the Warning dialog */
  const [leaving, setLeaving] = useState<LeaveTarget | null>(null)
  /** All at once: notes on shifts on offer, by shift id. A selected shift's request shows the same note. */
  const [shiftNotes, setShiftNotes] = useState<Record<string, string>>({})

  const active = bids.find((bid) => bid.id === activeId) ?? null
  const items = bids.filter((bid) =>
    (status === 'all' || bid.state === status) && bid.title.toLowerCase().includes(search.trim().toLowerCase()))

  const update = (patch: (bid: Bid) => Bid) => setBids((list) => list.map((bid) => (bid.id === activeId ? patch(bid) : bid)))
  /** What one item in the ranked list is called */
  const noun = kind === 'shift' ? 'shift' : 'request'
  const nameOf = (request: BidRequest) => request.title ?? leaveTypeLabel(request.type)
  const describe = (request: BidRequest) => `${nameOf(request)}, ${formatSpan(request.start, request.end)}`
  const withNote = (request: BidRequest) => (request.shiftId && shiftNotes[request.shiftId] !== undefined ? { ...request, note: shiftNotes[request.shiftId] || undefined } : request)

  /** Requests in their current order */
  const requests = (active?.requests ?? []).map(withNote)
  /** Requests added that are not submitted yet */
  const unsubmitted = isDraft(active) ? active!.requests.length : 0
  /** All at once and shift bids: the shifts on offer in the open bid */
  const offered: OfferedShift[] = active && (active.mode === 'all-at-once' || active.kind === 'shift') ? offeredShiftsFor(active) : []

  const open = (id: string) => {
    setActiveId(id)
    setHint(null)
  }
  const go = (target: LeaveTarget) => {
    if (target.kind === 'bid') open(target.id)
    else setHint(target.tab === otherTab[kind].tab ? `${target.tab} are on the ${otherTab[kind].page} page.` : `${target.tab} are not part of this guide yet.`)
  }
  const reset = (nextMode: BidMode) => {
    setBids(setup(initialBids(nextMode, kind)))
    setActiveId(initialActive)
    setSearch('')
    setStatus('all')
    setLeaving(null)
    setShiftNotes({})
    setHint(null)
  }

  return {
    kind, noun, mode, bids, items, active, requests, offered, search, status, dateRange, hint, unsubmitted, leaving,
    setSearch, setStatus, setDateRange, setHint,
    /** Switches the demo between turn-based and all at once, starting over */
    setMode(next: BidMode) {
      setModeState(next)
      reset(next)
    },
    open,
    /** Opens another bid or tab, but asks first when the open bid has unsubmitted requests */
    leave(target: LeaveTarget) {
      if (target.kind === 'bid' && target.id === activeId) return
      if (unsubmitted) setLeaving(target)
      else go(target)
    },
    /** Warning confirmed: discards the unsubmitted requests and goes on */
    confirmLeave() {
      if (!leaving) return
      update((bid) => ({ ...bid, requests: [] }))
      go(leaving)
      setLeaving(null)
      if (leaving.kind === 'bid') setHint(`${plural(unsubmitted, noun)} discarded.`)
    },
    cancelLeave() {
      setLeaving(null)
    },
    save(request: BidRequest) {
      update((bid) => {
        const exists = bid.requests.some((item) => item.id === request.id)
        return { ...bid, requests: exists ? bid.requests.map((item) => (item.id === request.id ? request : item)) : [...bid.requests, request] }
      })
      setHint(`Saved: ${describe(request)}.`)
    },
    /**
     * Adds a shift on offer as the next choice. All at once there is no Submit: each sign-up is saved right away,
     * so the first one makes the bid Pending (signed up).
     */
    select(shift: OfferedShift) {
      const request = requestForShift(shift)
      const count = requests.length + 1
      const autosave = active?.mode === 'all-at-once'
      update((bid) => ({ ...bid, requests: [...bid.requests, request], ...(autosave ? { state: 'pending', submitted: true } : {}) }))
      setHint(autosave ? `Signed up for ${shift.title} as your ${ordinal(count)} choice. Saved.` : `${shift.title} added as your ${ordinal(count)} choice.`)
    },
    shiftNotes,
    setShiftNote(shiftId: string, note: string) {
      setShiftNotes((notes) => ({ ...notes, [shiftId]: note }))
    },
    /** Removes a shift's note, back to “Add a note” */
    clearShiftNote(shiftId: string) {
      setShiftNotes((notes) => {
        const next = { ...notes }
        delete next[shiftId]
        return next
      })
    },
    remove(id: string) {
      const request = requests.find((item) => item.id === id)
      update((bid) => {
        const rest = bid.requests.filter((item) => item.id !== id)
        /* All at once, withdrawing from the last shift takes you off the bid: back to Open */
        const signedOff = bid.mode === 'all-at-once' && bid.state === 'pending' && !rest.length
        return { ...bid, requests: rest, ...(signedOff ? { state: 'open', submitted: false } : {}) }
      })
      if (request) setHint(active?.state === 'pending' ? `Withdrew from ${describe(request)}. Saved.` : `Removed: ${describe(request)}.`)
    },
    /**
     * Turn-based, submitted: removes a request for good (the backend keeps no withdrawn requests, so the page looks the same
     * after a reload). The ones below move up. Withdrawing the last one makes the bid Withdrawn: the turn is over, so it can't start again.
     */
    withdraw(id: string) {
      const request = requests.find((item) => item.id === id)
      const last = requests.length === 1
      update((bid) => {
        const rest = bid.requests.filter((item) => item.id !== id)
        return { ...bid, requests: rest, ...(rest.length ? {} : { state: 'withdrawn' }) }
      })
      if (request) setHint(last
        ? `Withdrew ${describe(request)}. Your bid is withdrawn and your turn is over.`
        : `Withdrew ${describe(request)}. It can’t be added back.`)
    },
    /** Moves a request from one rank to another and says where it went */
    reorder(from: number, to: number) {
      if (to < 0 || to >= requests.length || from === to) return
      const request = requests[from]
      update((bid) => ({ ...bid, requests: move(bid.requests, from, to) }))
      setHint(`${nameOf(request)} moved to rank ${to + 1} of ${requests.length}.`)
    },
    /** Turn-based only: all-at-once bids save every change as it is made */
    submit() {
      update((bid) => ({ ...bid, state: 'pending', submitted: true }))
      setHint(`Submitted. Your ${noun}s are locked while a scheduler reviews your bid.`)
    },
    /** Turn-based: gives up your turn without requesting leave. The next employee's turn starts; can't be undone. */
    skip() {
      update((bid) => ({ ...bid, state: 'skipped', requests: [] }))
      setHint('You skipped your turn. The next employee is notified and their turn starts.')
    },
    /** Demo only: the employee ahead of you finishes bidding */
    advanceQueue() {
      update((bid) => {
        const ahead = Math.max(0, bid.ahead - 1)
        return { ...bid, ahead, state: ahead === 0 ? 'your-turn' : bid.state }
      })
      setHint(active && active.ahead <= 1 ? 'It’s your turn. In the app you get a notification now.' : 'One employee finished bidding.')
    },
    /** Demo only, turn-based: a scheduler approves the submitted bid. Your turn ends and it can't be changed anymore. */
    approve() {
      update((bid) => ({ ...bid, state: 'approved', requests: bid.requests.map((request) => ({ ...request, outcome: 'approved' })) }))
      setHint(`A scheduler approved your bid. The next employee is notified and their turn starts; your ${noun}s are locked.`)
    },
    /** Demo only, all at once: the bid window closes. Bids with sign-ups (Pending) wait for the scheduler; open ones with none are Missed. */
    closeWindow() {
      const submitted = active?.state === 'pending'
      update((bid) => (submitted ? { ...bid, state: 'closed' } : { ...bid, state: 'missed', requests: [] }))
      setHint(submitted
        ? 'The window closed. Your bid can’t be changed anymore; a scheduler now approves or rejects the bids.'
        : 'The window closed before you signed up for a shift, so you missed this bid.')
    },
    /** Demo only, all at once: after the window closed, the scheduler approves or rejects each request */
    decide() {
      update((bid) => {
        const contested = new Set(offeredShiftsFor(bid).filter((shift) => shift.contested).map((shift) => shift.id))
        return { ...bid, requests: bid.requests.map((request) => ({ ...request, outcome: request.shiftId && contested.has(request.shiftId) ? 'rejected' : 'approved' })) }
      })
      setHint(`The scheduler decided. Each ${noun} is Approved or Rejected.`)
    },
    /** Which demo-only step the open bid can take next */
    nextStep: (active?.mode === 'turn-based' && active.state === 'pending' ? 'approve'
      : active?.mode === 'all-at-once' && (active.state === 'open' || active.state === 'pending') ? 'close'
        : active?.mode === 'all-at-once' && active.state === 'closed' && !isDecided(active) ? 'decide'
          : null) as 'approve' | 'close' | 'decide' | null,
    reset() {
      reset(mode)
    },
  }
}

export type VacationBiddingState = ReturnType<typeof useVacationBidding>
