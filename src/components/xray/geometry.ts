/** Rectangles, box model and distances for X-ray mode's overlay. All in viewport pixels. */

export interface Rect {
  top: number
  left: number
  width: number
  height: number
}

export interface Line {
  x1: number
  y1: number
  x2: number
  y2: number
  /** Length in px */
  value: number
}

export interface Sides {
  top: number
  right: number
  bottom: number
  left: number
}

export interface BoxModel {
  margin: Sides
  border: Sides
  padding: Sides
  /** Content size (inside padding) */
  content: { width: number; height: number }
}

export function rectOf(el: Element): Rect {
  const { top, left, width, height } = el.getBoundingClientRect()
  return { top, left, width, height }
}

export const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b || (!!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height)

const px = (value: string) => Number.parseFloat(value) || 0

function sides(style: CSSStyleDeclaration, prefix: 'margin' | 'padding' | 'border', suffix = ''): Sides {
  return {
    top: px(style.getPropertyValue(`${prefix}-top${suffix}`)),
    right: px(style.getPropertyValue(`${prefix}-right${suffix}`)),
    bottom: px(style.getPropertyValue(`${prefix}-bottom${suffix}`)),
    left: px(style.getPropertyValue(`${prefix}-left${suffix}`)),
  }
}

export function boxModelOf(el: Element): BoxModel {
  const style = getComputedStyle(el)
  const { width, height } = el.getBoundingClientRect()
  const border = sides(style, 'border', '-width')
  const padding = sides(style, 'padding')
  return {
    margin: sides(style, 'margin'),
    border,
    padding,
    content: {
      width: Math.max(0, width - border.left - border.right - padding.left - padding.right),
      height: Math.max(0, height - border.top - border.bottom - padding.top - padding.bottom),
    },
  }
}

/** 120, 36.5 (one decimal at most) */
export const round = (value: number) => Math.round(value * 10) / 10

const right = (rect: Rect) => rect.left + rect.width
const bottom = (rect: Rect) => rect.top + rect.height
const inside = (inner: Rect, outer: Rect) =>
  inner.left >= outer.left - 0.5 && right(inner) <= right(outer) + 0.5 && inner.top >= outer.top - 0.5 && bottom(inner) <= bottom(outer) + 0.5

/**
 * Figma-style red lines between the selected rect and the hovered one: from each inner edge to
 * the outer edge when one holds the other, otherwise the gaps between them.
 */
export function distances(selected: Rect, hovered: Rect): Line[] {
  const lines: Line[] = []
  const add = (x1: number, y1: number, x2: number, y2: number) => {
    const value = Math.abs(x2 - x1) + Math.abs(y2 - y1)
    if (value >= 0.5) lines.push({ x1, y1, x2, y2, value: round(value) })
  }

  if (inside(hovered, selected) || inside(selected, hovered)) {
    const [inner, outer] = inside(hovered, selected) ? [hovered, selected] : [selected, hovered]
    const x = inner.left + inner.width / 2
    const y = inner.top + inner.height / 2
    add(x, outer.top, x, inner.top)
    add(x, bottom(inner), x, bottom(outer))
    add(outer.left, y, inner.left, y)
    add(right(inner), y, right(outer), y)
    return lines
  }

  const overlapTop = Math.max(selected.top, hovered.top)
  const overlapBottom = Math.min(bottom(selected), bottom(hovered))
  const y = overlapBottom > overlapTop ? (overlapTop + overlapBottom) / 2 : hovered.top + hovered.height / 2
  if (hovered.left >= right(selected)) add(right(selected), y, hovered.left, y)
  else if (selected.left >= right(hovered)) add(right(hovered), y, selected.left, y)

  const overlapLeft = Math.max(selected.left, hovered.left)
  const overlapRight = Math.min(right(selected), right(hovered))
  const x = overlapRight > overlapLeft ? (overlapLeft + overlapRight) / 2 : hovered.left + hovered.width / 2
  if (hovered.top >= bottom(selected)) add(x, bottom(selected), x, hovered.top)
  else if (selected.top >= bottom(hovered)) add(x, bottom(hovered), x, selected.top)

  return lines
}

/** The padding (inside the border) and margin (outside it) as bands to tint. */
export function boxBands(rect: Rect, model: BoxModel): { padding: Rect[]; margin: Rect[] } {
  const { border, padding, margin } = model
  const inner = { top: rect.top + border.top, left: rect.left + border.left, width: rect.width - border.left - border.right, height: rect.height - border.top - border.bottom }
  const band = (r: Rect) => (r.width > 0 && r.height > 0 ? [r] : [])
  return {
    padding: [
      ...band({ top: inner.top, left: inner.left, width: inner.width, height: padding.top }),
      ...band({ top: bottom(inner) - padding.bottom, left: inner.left, width: inner.width, height: padding.bottom }),
      ...band({ top: inner.top + padding.top, left: inner.left, width: padding.left, height: inner.height - padding.top - padding.bottom }),
      ...band({ top: inner.top + padding.top, left: right(inner) - padding.right, width: padding.right, height: inner.height - padding.top - padding.bottom }),
    ],
    margin: [
      ...band({ top: rect.top - margin.top, left: rect.left - margin.left, width: rect.width + margin.left + margin.right, height: margin.top }),
      ...band({ top: bottom(rect), left: rect.left - margin.left, width: rect.width + margin.left + margin.right, height: margin.bottom }),
      ...band({ top: rect.top, left: rect.left - margin.left, width: margin.left, height: rect.height }),
      ...band({ top: rect.top, left: right(rect), width: margin.right, height: rect.height }),
    ],
  }
}
