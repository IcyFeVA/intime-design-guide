import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { startOfWeek } from '../../schedule/data'
import { AUTO_LOAD_MONTHS, monthWeeks, weekMonth } from './months'

/* ------------------------------------------------------------------ */
/* Employee View's months: which are loaded, which are on screen, and  */
/* scrolling to a month or a day. Months load as the scroller nears an */
/* end, up to AUTO_LOAD_MONTHS from where it started; past that, Load  */
/* earlier / Load more ask first (and allow that many more).           */
/* ------------------------------------------------------------------ */

interface Window {
  /** First and last loaded month */
  from: number
  to: number
  /** How far months load on their own; past these, a button asks first */
  earliest: number
  latest: number
}

type Target =
  | { kind: 'month'; month: number }
  | { kind: 'week'; monday: number; align: 'start' | 'nearest' }
  /** Keep this week where it is on screen (`offset` from the scroller's top) while the rows change height */
  | { kind: 'hold'; monday: number; offset: number }

const initial = (start: number): Window => ({ from: start - 1, to: start + 1, earliest: start - AUTO_LOAD_MONTHS, latest: start + AUTO_LOAD_MONTHS })

/** Load another month when the scroller is this close to an end, in screens */
const LOAD_WITHIN = 1

export function useMonthWindow(start: number) {
  const [win, setWin] = useState(() => initial(start))
  const [visible, setVisible] = useState({ first: start, last: start })
  const scrollerEl = useRef<HTMLDivElement | null>(null)
  /** Where to scroll once the next render is on screen */
  const pending = useRef<Target | null>({ kind: 'month', month: start })
  /** Months were added above: keep what's on screen where it is */
  const prepend = useRef<{ height: number; top: number } | null>(null)
  const frame = useRef(0)
  /** The window and the months on screen as last rendered, for the scroll handler */
  const latest = useRef({ win, visible })
  /** A month was asked for and hasn't rendered yet: don't ask again */
  const busy = useRef(false)

  const months = useMemo(() => Array.from({ length: win.to - win.from + 1 }, (_, index) => win.from + index), [win.from, win.to])
  const days = useMemo(() => months.flatMap(monthWeeks).flatMap((monday) => Array.from({ length: 7 }, (_, index) => monday + index)), [months])

  const headerHeight = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-calendar-header]')?.offsetHeight ?? 0

  /** One more month above. `ask`: the Load earlier button, which also lets the next months load on their own. */
  const loadEarlier = useCallback((ask: boolean) => {
    const w = latest.current.win
    if (busy.current || (!ask && w.from <= w.earliest)) return
    busy.current = true
    const scroller = scrollerEl.current
    if (scroller) prepend.current = { height: scroller.scrollHeight, top: scroller.scrollTop }
    setWin({ ...w, from: w.from - 1, earliest: ask ? w.from - AUTO_LOAD_MONTHS : w.earliest })
  }, [])

  const loadLater = useCallback((ask: boolean) => {
    const w = latest.current.win
    if (busy.current || (!ask && w.to >= w.latest)) return
    busy.current = true
    setWin({ ...w, to: w.to + 1, latest: ask ? w.to + AUTO_LOAD_MONTHS : w.latest })
  }, [])

  /** Which months are on screen, and load another when an end is near */
  const check = useCallback(() => {
    const scroller = scrollerEl.current
    if (!scroller) return
    const top = scroller.scrollTop + headerHeight(scroller)
    const bottom = scroller.scrollTop + scroller.clientHeight
    const base = scroller.getBoundingClientRect().top - scroller.scrollTop
    let first: number | null = null
    let last: number | null = null
    for (const section of scroller.querySelectorAll<HTMLElement>('[data-month]')) {
      const rect = section.getBoundingClientRect()
      const sectionTop = rect.top - base
      const sectionBottom = sectionTop + rect.height
      if (sectionBottom <= top + 1 || sectionTop >= bottom) continue
      const month = Number(section.dataset.month)
      first ??= month
      last = month
    }
    if (first !== null && last !== null) {
      setVisible((v) => (v.first === first && v.last === last ? v : { first: first!, last: last! }))
    }
    const room = scroller.clientHeight * LOAD_WITHIN
    if (scroller.scrollTop < room) loadEarlier(false)
    if (scroller.scrollHeight - bottom < room) loadLater(false)
  }, [loadEarlier, loadLater])

  // After each render: keep the view steady when months were added above, scroll to a target, then check the ends
  useLayoutEffect(() => {
    latest.current = { win, visible }
    busy.current = false
    const scroller = scrollerEl.current
    if (!scroller) return
    if (prepend.current) {
      scroller.scrollTop = prepend.current.top + (scroller.scrollHeight - prepend.current.height)
      prepend.current = null
    }
    const target = pending.current
    if (target) {
      const el = scroller.querySelector<HTMLElement>(target.kind === 'month' ? `[data-month="${target.month}"]` : `[data-week="${target.monday}"]`)
      if (el) {
        pending.current = null
        const header = headerHeight(scroller)
        const offset = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
        if (target.kind === 'hold') scroller.scrollTop += offset - target.offset
        else if (target.kind === 'month' || target.align === 'start') {
          scroller.scrollTop += offset - header
          // Not enough below yet to bring it to the top: try again once the next month has loaded
          const stuck = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && el.getBoundingClientRect().top - scroller.getBoundingClientRect().top > header + 1
          if (stuck && win.to < win.latest) pending.current = target
        } else if (offset < header) scroller.scrollTop += offset - header
        else if (offset + el.offsetHeight > scroller.clientHeight) scroller.scrollTop += offset + el.offsetHeight - scroller.clientHeight
      }
    }
    // Then (outside the commit) see what's on screen and whether to load more
    const frame = requestAnimationFrame(check)
    return () => cancelAnimationFrame(frame)
  })

  /** Loads the months up to `month` (and one after, so it can reach the top), then scrolls to `target` */
  const reach = (month: number, target: Target) => {
    pending.current = target
    prepend.current = null
    setWin((w) => ({
      from: Math.min(w.from, month),
      to: Math.max(w.to, month + 1),
      earliest: Math.min(w.earliest, month),
      latest: Math.max(w.latest, month + 1),
    }))
  }

  /** Mounting the scroller (e.g. after Reset demo) scrolls to the month that was on top */
  const attach = useCallback((el: HTMLDivElement | null) => {
    if (el) pending.current ??= { kind: 'month', month: latest.current.visible.first }
    scrollerEl.current = el
  }, [])
  const onScroll = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(check)
  }, [check])

  return {
    months,
    /** Every loaded day, Monday of the first week to Sunday of the last */
    days,
    /** First and last month on screen: the date button's label and the month summary */
    visible,
    /** Months stopped loading on their own above or below: show Load earlier / Load more */
    canLoadEarlier: win.from <= win.earliest,
    canLoadLater: win.to >= win.latest,
    loadEarlier: () => loadEarlier(true),
    loadLater: () => loadLater(true),
    /** Scrolls so the month's first week is at the top */
    jumpToMonth: (month: number) => reach(month, { kind: 'month', month }),
    /** Scrolls the day's week to the top (`start`) or just into view (`nearest`) */
    showDay: (day: number, align: 'start' | 'nearest' = 'nearest') => reach(weekMonth(day), { kind: 'week', monday: startOfWeek(day), align }),
    /** Call before the rows change height (another density): the week on top stays where it is */
    keepPlace: () => {
      const scroller = scrollerEl.current
      if (!scroller) return
      const top = scroller.getBoundingClientRect().top
      const header = headerHeight(scroller)
      const week = [...scroller.querySelectorAll<HTMLElement>('[data-week]')].find((el) => el.getBoundingClientRect().bottom - top > header)
      if (week) pending.current = { kind: 'hold', monday: Number(week.dataset.week), offset: week.getBoundingClientRect().top - top }
    },
    /** Spread on the scroller */
    scrollerProps: { ref: attach, onScroll },
    reset: () => {
      setWin(initial(start))
      setVisible({ first: start, last: start })
      pending.current = { kind: 'month', month: start }
      prepend.current = null
    },
  }
}

export type MonthWindow = ReturnType<typeof useMonthWindow>
