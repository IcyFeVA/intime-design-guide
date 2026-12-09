import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from '@mantine/hooks'
import { boxModelOf, distances, rectOf, sameRect, type BoxModel, type Rect } from './geometry'
import { firstChildOf, identify, inScope, parentOf, resolve, scan, type CensusEntry, type Inspected } from './inspect'
import XRayOverlay, { type Target } from './XRayOverlay'
import XRayPanel, { type ClickMode } from './XRayPanel'
import classes from './XRay.module.css'

interface Frame {
  hover: Target | null
  selected: Target | null
  model: BoxModel | null
  highlights: Rect[]
}

const EMPTY: Frame = { hover: null, selected: null, model: null, highlights: [] }
/** Instances lit up at once when pointing at a component in the list */
const MAX_HIGHLIGHTS = 400
const CLICK_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick'] as const

const sameTarget = (a: Target | null, b: Target | null) =>
  a === b || (!!a && !!b && a.item === b.item && sameRect(a.rect, b.rect) && sameRect(a.partRect ?? null, b.partRect ?? null))

const sameFrame = (a: Frame, b: Frame) =>
  sameTarget(a.hover, b.hover) &&
  sameTarget(a.selected, b.selected) &&
  a.highlights.length === b.highlights.length &&
  a.highlights.every((rect, index) => sameRect(rect, b.highlights[index]))

const targetOf = (item: Inspected | null): Target | null =>
  item && item.el.isConnected ? { item, rect: rectOf(item.el), partRect: item.part?.el.isConnected ? rectOf(item.part.el) : undefined } : null

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

const sameItem = (a: Inspected | null, b: Inspected | null) => a?.el === b?.el && a?.part?.el === b?.part?.el

/**
 * X-ray mode: outlines the Mantine component or Lucide icon under the pointer with its name,
 * props and size; a click selects it for the panel and measures from it to whatever is pointed at next.
 */
export default function XRay({ onExit, mac }: { onExit: () => void; mac: boolean }) {
  const reduceMotion = useReducedMotion()
  const [hover, setHover] = useState<Inspected | null>(null)
  const [selected, setSelected] = useState<Inspected | null>(null)
  const [mode, setMode] = useState<ClickMode>('inspect')
  const [altHeld, setAltHeld] = useState(false)
  const [side, setSide] = useState<'left' | 'right'>('right')
  const [outlines, setOutlines] = useState(false)
  const [elements, setElements] = useState(false)
  const [census, setCensus] = useState<CensusEntry[]>([])
  const [highlight, setHighlight] = useState<Element[]>([])
  const [frame, setFrame] = useState<Frame>(EMPTY)
  const [sweep, setSweep] = useState(true)

  // Listeners read the latest values through refs, so they're added once.
  const hoverRef = useRef(hover)
  const selectedRef = useRef(selected)
  const modeRef = useRef(mode)
  const elementsRef = useRef(elements)
  const highlightRef = useRef(highlight)
  const frameRef = useRef(frame)
  useEffect(() => {
    hoverRef.current = hover
    selectedRef.current = selected
    modeRef.current = mode
    elementsRef.current = elements
    highlightRef.current = highlight
  }, [hover, selected, mode, elements, highlight])

  const select = useCallback((item: Inspected | null, reveal = false) => {
    selectedRef.current = item
    setSelected(item)
    setHighlight([])
    if (item && reveal) item.el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [reduceMotion])

  const selectElement = useCallback((el: Element | null, reveal = false) => {
    const found = el ? identify(el) : null
    select(found?.kind === 'component' ? found.result : null, reveal)
  }, [select])

  // Pointer: hover follows the pointer; clicks select instead of reaching the demo (unless Alt flips that).
  useEffect(() => {
    const setHoverIf = (item: Inspected | null) => {
      if (sameItem(item, hoverRef.current)) return
      hoverRef.current = item
      setHover(item)
    }
    const onMove = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element) || !inScope(target)) setHoverIf(null)
      else setHoverIf(resolve(target, { elements: elementsRef.current }))
    }
    const onLeave = (event: MouseEvent) => {
      if (!event.relatedTarget) setHoverIf(null)
    }
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return
      const target = event.target
      if (!(target instanceof Element) || !inScope(target)) return
      if ((modeRef.current === 'interact') !== event.altKey) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (event.type === 'click') select(resolve(target, { elements: elementsRef.current }))
    }
    window.addEventListener('pointermove', onMove, { capture: true, passive: true })
    document.addEventListener('mouseout', onLeave)
    for (const type of CLICK_EVENTS) window.addEventListener(type, onClick, true)
    return () => {
      window.removeEventListener('pointermove', onMove, true)
      document.removeEventListener('mouseout', onLeave)
      for (const type of CLICK_EVENTS) window.removeEventListener(type, onClick, true)
    }
  }, [select])

  // Keys: Alt flips what a click does; Up and Down walk the components; Esc deselects.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Alt') setAltHeld(true)
      const current = selectedRef.current
      if (!current || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const next = event.key === 'Escape' ? null : event.key === 'ArrowUp' ? parentOf(current, { elements: elementsRef.current }) : event.key === 'ArrowDown' ? firstChildOf(current, { elements: elementsRef.current }) : undefined
      if (next === undefined) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (event.key === 'Escape' || next) select(next, true)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Alt') setAltHeld(false)
    }
    const onBlur = () => setAltHeld(false)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      window.removeEventListener('blur', onBlur)
    }
  }, [select])

  // Follow the elements as the page scrolls, resizes and animates.
  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (hoverRef.current && !hoverRef.current.el.isConnected) {
        hoverRef.current = null
        setHover(null)
      }
      if (selectedRef.current && !selectedRef.current.el.isConnected) {
        selectedRef.current = null
        setSelected(null)
      }
      const previous = frameRef.current
      const next: Frame = {
        hover: targetOf(hoverRef.current),
        selected: targetOf(selectedRef.current),
        model: previous.model,
        highlights: highlightRef.current.slice(0, MAX_HIGHLIGHTS).filter((el) => el.isConnected).map(rectOf),
      }
      if (!sameFrame(previous, next)) {
        const selectionMoved = !sameTarget(previous.selected, next.selected)
        next.model = next.selected ? (selectionMoved ? boxModelOf(next.selected.item.el) : previous.model) : null
        frameRef.current = next
        setFrame(next)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Census of the page, refreshed when the demos change (our own layer doesn't count).
  useEffect(() => {
    let timer = 0
    const refresh = () => setCensus(scan())
    refresh()
    const observer = new MutationObserver((records) => {
      if (records.every((record) => record.target instanceof Element && record.target.closest('[data-xray-ui]'))) return
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, 400)
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [])

  // "Outline every component": mark each one found by the census; CSS draws the outlines.
  useEffect(() => {
    if (!outlines) return
    for (const entry of census) for (const el of entry.elements) el.setAttribute('data-xray-mark', entry.kind)
    return () => {
      for (const el of document.querySelectorAll('[data-xray-mark]')) el.removeAttribute('data-xray-mark')
    }
  }, [outlines, census])

  // Crosshair over the demos while a click inspects.
  const passing = (mode === 'interact') !== altHeld
  useEffect(() => {
    document.documentElement.setAttribute('data-xray', passing ? 'interact' : 'inspect')
    return () => document.documentElement.removeAttribute('data-xray')
  }, [passing])

  const lines = frame.selected && frame.hover && frame.hover.item.el !== frame.selected.item.el ? distances(frame.selected.rect, frame.hover.rect) : []

  return createPortal(
    <div data-xray-ui className={classes.root}>
      <XRayOverlay hover={frame.hover} selected={frame.selected} model={frame.model} lines={lines} highlights={frame.highlights} />
      {sweep && !reduceMotion && <div className={classes.sweep} onAnimationEnd={() => setSweep(false)} aria-hidden="true" />}
      <XRayPanel
        census={census}
        selected={selected}
        model={frame.model}
        mode={mode}
        altHeld={altHeld}
        side={side}
        outlines={outlines}
        elements={elements}
        mac={mac}
        onMode={setMode}
        onSide={() => setSide((value) => (value === 'right' ? 'left' : 'right'))}
        onOutlines={setOutlines}
        onElements={(value) => {
          elementsRef.current = value
          setElements(value)
          hoverRef.current = null
          setHover(null)
        }}
        onSelect={selectElement}
        onParent={() => selected && select(parentOf(selected, { elements }) ?? selected, true)}
        onChild={() => selected && select(firstChildOf(selected, { elements }) ?? selected, true)}
        onHighlight={setHighlight}
        onExit={onExit}
      />
    </div>,
    document.body,
  )
}
