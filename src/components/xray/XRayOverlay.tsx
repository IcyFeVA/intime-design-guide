import type { CSSProperties } from 'react'
import { boxBands, round, type BoxModel, type Line, type Rect } from './geometry'
import { keyProps, type Inspected } from './inspect'
import classes from './XRay.module.css'

export interface Target {
  item: Inspected
  rect: Rect
  partRect?: Rect
}

const place = (rect: Rect): CSSProperties => ({ transform: `translate(${rect.left}px, ${rect.top}px)`, width: rect.width, height: rect.height })

/** Name, a few props and the size, on a tag at the box's top left corner (below it near the top of the screen). */
function Tag({ target, tone }: { target: Target; tone: 'hover' | 'selected' | 'icon' | 'element' }) {
  const { item, rect } = target
  const below = rect.top < 30
  const left = Math.min(Math.max(rect.left, 4), window.innerWidth - 280)
  const top = Math.min(Math.max(below ? rect.top + rect.height + 4 : rect.top - 26, 4), window.innerHeight - 26)
  const props = keyProps(item)
  return (
    <div className={classes.tag} data-tone={tone} style={{ transform: `translate(${left}px, ${top}px)` }}>
      <span className={classes.tagName}>{item.part ? `${item.name} · ${item.part.name}` : (item.selector ?? item.name)}</span>
      {props.length > 0 && <span className={classes.tagProps}>{props.join(' ')}</span>}
      <span className={classes.tagSize}>{round(rect.width)} × {round(rect.height)}</span>
    </div>
  )
}

function Distance({ line }: { line: Line }) {
  const horizontal = line.y1 === line.y2
  const style: CSSProperties = horizontal
    ? { transform: `translate(${Math.min(line.x1, line.x2)}px, ${line.y1}px)`, width: line.value, height: 1 }
    : { transform: `translate(${line.x1}px, ${Math.min(line.y1, line.y2)}px)`, width: 1, height: line.value }
  const labelStyle: CSSProperties = { transform: `translate(${(line.x1 + line.x2) / 2}px, ${(line.y1 + line.y2) / 2}px)` }
  return (
    <>
      <div className={classes.distance} data-horizontal={horizontal || undefined} style={style} />
      <div className={classes.distanceLabel} style={labelStyle}>{line.value}</div>
    </>
  )
}

/** Everything drawn over the page: never takes the pointer. */
export default function XRayOverlay({ hover, selected, model, lines, highlights }: {
  hover: Target | null
  selected: Target | null
  /** Box model of the selection, for its padding and margin */
  model: BoxModel | null
  lines: Line[]
  /** Every instance of the component hovered in the list */
  highlights: Rect[]
}) {
  const bands = selected && model ? boxBands(selected.rect, model) : null
  const showHover = hover && !(selected && hover.item.el === selected.item.el)
  const hoverTone = hover?.item.kind === 'icon' ? 'icon' : hover?.item.kind === 'element' ? 'element' : 'hover'
  return (
    <div className={classes.overlay} aria-hidden="true">
      {highlights.map((rect, index) => (
        <div key={index} className={classes.highlight} style={place(rect)} />
      ))}
      {bands?.margin.map((rect, index) => <div key={`m${index}`} className={classes.margin} style={place(rect)} />)}
      {bands?.padding.map((rect, index) => <div key={`p${index}`} className={classes.padding} style={place(rect)} />)}
      {selected && <div className={classes.box} data-tone="selected" style={place(selected.rect)} />}
      {selected?.partRect && <div className={classes.part} style={place(selected.partRect)} />}
      {showHover && <div className={classes.box} data-tone={hoverTone} style={place(hover.rect)} />}
      {showHover && hover.partRect && <div className={classes.part} style={place(hover.partRect)} />}
      {lines.map((line, index) => <Distance key={index} line={line} />)}
      {selected && !showHover && <Tag target={selected} tone="selected" />}
      {showHover && <Tag target={hover} tone={hoverTone} />}
    </div>
  )
}
