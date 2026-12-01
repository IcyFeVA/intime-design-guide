import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { cellKey, type CellKey, type CellRef, type GridActivation, type GridContextTarget } from '../useGridSelection'

/* ------------------------------------------------------------------ */
/* Selection for Employee View's calendar: one person's blocks, week   */
/* rows of days. Like the Schedule grid (click, Shift, Ctrl/⌘, drag,   */
/* keys), but ranges run in date order across weeks, as text does,     */
/* and Up/Down move a week (or between a day's blocks).                */
/*                                                                     */
/* A slot is one block of a day (row = the person's line, as in the    */
/* Schedule grid) or a day's empty space. Every slot element carries   */
/* `data-row` and `data-day`.                                          */
/* ------------------------------------------------------------------ */

export interface CalendarSelectionOptions {
  /** Every slot, in date order, then top to bottom within a day */
  slots: readonly CellRef[]
  /** Slot for the first tab stop, e.g. today. Defaults to the first slot. */
  preferredDay?: number
  onActivate?: (via: 'pointer' | 'keyboard', target: GridActivation) => void
  /** Escape with at most one slot selected. Return `true` if it did something, e.g. closed a panel. */
  onEscape?: () => boolean
  escapeHandled?: boolean
  /** A selected slot's line is gone (e.g. an edit removed a block): select this row's slot on the same day instead */
  fallbackRow?: (row: string) => string | null
  onContextMenu?: (target: GridContextTarget) => void
}

interface State {
  base: ReadonlySet<CellKey>
  anchor: CellRef | null
  focus: CellRef | null
  active: CellRef | null
}

type Mode = 'replace' | 'add' | 'extend'
const modeOf = (event: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }): Mode =>
  event.shiftKey ? 'extend' : event.ctrlKey || event.metaKey ? 'add' : 'replace'

const empty: State = { base: new Set(), anchor: null, focus: null, active: null }

export function useCalendarSelection({ slots, preferredDay, onActivate, onEscape, escapeHandled = false, fallbackRow, onContextMenu: onContextMenuOpen }: CalendarSelectionOptions) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<State>(empty)
  const [dragging, setDragging] = useState(false)

  const index = useMemo(() => new Map(slots.map((slot, at) => [cellKey(slot.row, slot.day), at])), [slots])
  const byDay = useMemo(() => {
    const map = new Map<number, CellRef[]>()
    for (const slot of slots) map.set(slot.day, [...(map.get(slot.day) ?? []), slot])
    return map
  }, [slots])

  /** The slot, or its fallback when its line is gone */
  const resolve = useCallback((cell: CellRef | null): CellRef | null => {
    if (!cell) return null
    if (index.has(cellKey(cell.row, cell.day))) return cell
    const row = fallbackRow?.(cell.row)
    return row && index.has(cellKey(row, cell.day)) ? { row, day: cell.day } : null
  }, [index, fallbackRow])

  const selected = useMemo(() => {
    const result = new Set<CellKey>()
    for (const key of state.base) {
      const at = key.lastIndexOf('@')
      const cell = resolve({ row: key.slice(0, at), day: Number(key.slice(at + 1)) })
      if (cell) result.add(cellKey(cell.row, cell.day))
    }
    const a = resolve(state.anchor)
    const f = resolve(state.focus)
    if (a && f) {
      const i = index.get(cellKey(a.row, a.day))!
      const j = index.get(cellKey(f.row, f.day))!
      for (let at = Math.min(i, j); at <= Math.max(i, j); at += 1) result.add(cellKey(slots[at].row, slots[at].day))
    }
    return result
  }, [state, index, slots, resolve])

  const ordered = useMemo(() => [...selected]
    .map((key) => ({ key, at: index.get(key)! }))
    .sort((a, b) => a.at - b.at)
    .map(({ at }) => slots[at]), [selected, index, slots])

  const orderedRef = useRef(ordered)
  useLayoutEffect(() => { orderedRef.current = ordered }, [ordered])

  const active = resolve(state.active)
  const tabStop = active ?? (preferredDay !== undefined ? byDay.get(preferredDay)?.[0] : undefined) ?? slots[0] ?? null

  const stopEscape = selected.size > 1 || escapeHandled
  const escapeProps = useMemo((): Record<string, string> => (stopEscape ? { 'data-mantine-stop-propagation': 'true' } : {}), [stopEscape])

  // A drag ends wherever the pointer is released; then open the details
  useEffect(() => {
    if (!dragging) return
    const end = () => {
      setDragging(false)
      onActivate?.('pointer', { kind: 'cells', cells: orderedRef.current })
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [dragging, onActivate])

  /* ---------- Helpers ---------- */

  const slotFrom = (element: EventTarget | null): CellRef | null => {
    const target = (element as HTMLElement | null)?.closest?.<HTMLElement>('[data-row][data-day]')
    if (!target || !gridRef.current?.contains(target)) return null
    const cell = { row: target.dataset.row!, day: Number(target.dataset.day) }
    return index.has(cellKey(cell.row, cell.day)) ? cell : null
  }

  const focusAt = (cell: CellRef) => {
    const element = gridRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(cell.row)}"][data-day="${cell.day}"]`)
    if (!element) return
    element.focus({ preventScroll: true })
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const selectOnly = (cell: CellRef) => setState({ base: new Set(), anchor: cell, focus: cell, active: cell })
  const extendTo = (cell: CellRef) => setState((s) => ({ ...s, anchor: s.anchor ?? s.active ?? cell, focus: cell, active: s.active ?? cell }))
  const toggle = (cell: CellRef) => {
    const key = cellKey(cell.row, cell.day)
    const next = new Set(selected)
    const removing = next.has(key)
    if (removing) next.delete(key)
    setState({ base: next, anchor: removing ? null : cell, focus: removing ? null : cell, active: cell })
  }

  /* ---------- Pointer ---------- */

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    const cell = slotFrom(event.target)
    if (!cell) return
    const mode = modeOf(event)
    if (mode === 'extend') extendTo(cell)
    else if (mode === 'add') toggle(cell)
    else selectOnly(cell)
    setDragging(true)
  }

  const onMouseDown = (event: MouseEvent<HTMLElement>) => {
    if (event.detail > 1) event.preventDefault()
  }

  const onPointerOver = (event: PointerEvent<HTMLElement>) => {
    if (!dragging) return
    const cell = slotFrom(event.target)
    if (!cell) return
    setState((s) => (s.focus?.row === cell.row && s.focus.day === cell.day ? s : { ...s, anchor: s.anchor ?? cell, focus: cell }))
  }

  const onContextMenu = (event: MouseEvent<HTMLElement>) => {
    if (!onContextMenuOpen) return
    const cell = slotFrom(event.target)
    if (!cell) { event.preventDefault(); return }
    if (!selected.has(cellKey(cell.row, cell.day))) selectOnly(cell)
    onContextMenuOpen({ kind: 'cells', cell })
  }

  /* ---------- Keyboard ---------- */

  /** Left/Right: a day. Up/Down: the day's next block, then the same weekday a week away. Home/End: the week's ends. */
  const move = (from: CellRef, key: string, jump: boolean): CellRef | null => {
    const lines = byDay.get(from.day) ?? []
    const line = lines.findIndex((slot) => slot.row === from.row)
    const first = (day: number) => byDay.get(day)?.[0] ?? null
    const last = (day: number) => byDay.get(day)?.at(-1) ?? null
    const weekday = (((from.day - slots[0].day) % 7) + 7) % 7
    switch (key) {
      case 'ArrowLeft': return first(from.day - 1)
      case 'ArrowRight': return first(from.day + 1)
      case 'ArrowUp': return jump ? first(slots[0].day + weekday) : line > 0 ? lines[line - 1] : last(from.day - 7)
      case 'ArrowDown': return jump ? first(slots.at(-1)!.day - 6 + weekday) : line < lines.length - 1 ? lines[line + 1] : first(from.day + 7)
      case 'Home': return jump ? slots[0] : first(from.day - weekday)
      case 'End': return jump ? slots.at(-1)! : first(from.day - weekday + 6)
      case 'PageUp': return first(from.day - 28) ?? slots[0]
      case 'PageDown': return first(from.day + 28) ?? slots.at(-1)!
      default: return null
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const cell = slotFrom(event.target)
    if (!cell) return
    const mod = event.ctrlKey || event.metaKey
    const handled = () => { event.preventDefault(); event.stopPropagation() }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      handled()
      const next = move(cell, event.key, mod)
      if (!next) return
      if (event.shiftKey) setState((s) => ({ ...s, anchor: s.anchor ?? cell, focus: next, active: next }))
      else selectOnly(next)
      focusAt(next)
      return
    }

    if (event.key === ' ') {
      handled()
      toggle(cell)
      return
    }

    if (event.key === 'Enter') {
      handled()
      const inSelection = selected.has(cellKey(cell.row, cell.day))
      if (!inSelection) selectOnly(cell)
      onActivate?.('keyboard', { kind: 'cells', cells: inSelection ? ordered : [cell] })
      return
    }

    if (event.key === 'Escape') {
      if (selected.size > 1) {
        handled()
        if (active) selectOnly(active)
      } else if (onEscape?.()) {
        handled()
      }
    }
  }

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const cell = slotFrom(event.target)
    if (cell && (cell.row !== state.active?.row || cell.day !== state.active.day)) setState((s) => ({ ...s, active: cell }))
  }

  return {
    selected,
    /** Selected slots in date order */
    ordered,
    active,
    dragging,
    isSelected: (row: string, day: number) => selected.has(cellKey(row, day)),
    isTabStop: (row: string, day: number) => tabStop?.row === row && tabStop.day === day,
    /** The calendar has no row or column headers */
    isRowSelected: () => false,
    isColumnSelected: () => false,
    escapeProps,
    clear: () => setState((s) => ({ ...s, base: new Set(), anchor: null, focus: null })),
    /** Selects just this slot and makes it the active one. Focus stays where it is. */
    select: (cell: CellRef) => setState({ base: new Set([cellKey(cell.row, cell.day)]), anchor: null, focus: null, active: cell }),
    reset: () => setState(empty),
    focusActive: () => { if (active) focusAt(active) },
    gridProps: { ref: gridRef, onKeyDown, onPointerDown, onMouseDown, onPointerOver, onFocus, onContextMenu },
  }
}

export type CalendarSelection = ReturnType<typeof useCalendarSelection>
