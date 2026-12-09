/**
 * X-ray mode: finds the Mantine components and Lucide icons behind DOM elements.
 *
 * Mantine puts static class names on every part it renders (`mantine-Button-root`,
 * `mantine-Button-label`, `mantine-Menu-item`), and React keeps its fiber on each DOM node.
 * Together they give the component's name, the props it was given and the Styles API part
 * under the pointer. Mantine and Lucide set `displayName`s, so this works in production too.
 */

/** The slice of a React fiber we read. */
export interface Fiber {
  tag: number
  type: unknown
  memoizedProps: Record<string, unknown> | null
  return: Fiber | null
  alternate: Fiber | null
}

// React's work tags (stable since React 16)
const HOST_ROOT = 3
const HOST_PORTAL = 4
const HOST_COMPONENT = 5
const COMPONENT_TAGS = new Set([0, 1, 11, 14, 15])

export interface Wrapper {
  name: string
  props: Record<string, unknown>
}

export interface Inspected {
  kind: 'mantine' | 'icon' | 'element'
  /** The element that is measured and outlined */
  el: Element
  /** How it's written in JSX: `Button`, `Menu.Item`, `CalendarDays`, `span` */
  name: string
  /** Package to import it from ('' for plain elements) */
  pkg: string
  /** Name to import: `Menu` for `Menu.Item` */
  importName: string
  /** Props it was given */
  props: Record<string, unknown>
  /** Prefix of its static classes, for its Styles API parts: `Menu` for `Menu.Item` */
  stylesName?: string
  /** The part under the pointer, e.g. `label` */
  part?: { name: string; el: Element }
  /** Components around it that render no element of their own, outermost first: Tooltip, Menu.Target */
  wrappers: Wrapper[]
  /** Mantine components it renders on the same element: UnstyledButton, Box */
  renders: string[]
  /** The app components it sits in, nearest first: ShiftChip, WorkforceGrid */
  owners: string[]
  /** Lucide icon aliases (another name for the same icon), from its classes */
  aliases?: string[]
  /** Plain elements: tag and first class for the tag on the page, e.g. `span.chip` */
  selector?: string
  /** Plain elements that are a part of a Mantine component: `label` of `Button` */
  partOf?: { comp: string; part: string }
}

/* ------------------------------------------------------------------ */
/* Fibers                                                              */
/* ------------------------------------------------------------------ */

export function fiberOf(el: Element): Fiber | null {
  for (const key in el) {
    if (key.startsWith('__reactFiber$')) return (el as unknown as Record<string, Fiber>)[key]
  }
  return null
}

function typeName(type: unknown): string | null {
  if (!type) return null
  if (typeof type === 'function') {
    const fn = type as { displayName?: string; name?: string }
    return fn.displayName || fn.name || null
  }
  if (typeof type === 'object') {
    const obj = type as { displayName?: string; render?: unknown; type?: unknown }
    return obj.displayName || typeName(obj.render) || typeName(obj.type)
  }
  return null
}

export const fiberName = (fiber: Fiber) => typeName(fiber.type)

const mantineName = (name: string | null) => (name?.startsWith('@mantine/') ? name.slice(name.lastIndexOf('/') + 1) : null)
const mantinePackage = (name: string) => name.slice(0, name.lastIndexOf('/'))

/** Components between an element and the element above it, innermost first. */
function componentsOf(el: Element): Fiber[] {
  const list: Fiber[] = []
  let fiber = fiberOf(el)?.return ?? null
  while (fiber && fiber.tag !== HOST_COMPONENT && fiber.tag !== HOST_ROOT && fiber.tag !== HOST_PORTAL) {
    if (COMPONENT_TAGS.has(fiber.tag)) list.push(fiber)
    fiber = fiber.return
  }
  return list
}

/** Same fiber, either copy (React keeps a current and a work-in-progress one). */
export const sameFiber = (a: Fiber, b: Fiber) => a === b || a.alternate === b

/* ------------------------------------------------------------------ */
/* Names                                                               */
/* ------------------------------------------------------------------ */

/** `mantine-Button-label` → { comp: 'Button', part: 'label' }. Skips helpers like `mantine-focus-auto`. */
export function staticClasses(el: Element): { comp: string; part: string }[] {
  const list: { comp: string; part: string }[] = []
  for (const name of el.classList) {
    const match = /^mantine-([A-Z][A-Za-z0-9]*)-([A-Za-z0-9]+)$/.exec(name)
    if (match) list.push({ comp: match[1], part: match[2] })
  }
  return list
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

/** Compound parents, to write `MenuTarget` as `Menu.Target` when there's no class to go by. */
const COMPOUND_PARENTS = ['AppShell', 'Accordion', 'Avatar', 'Card', 'Checkbox', 'Chip', 'Combobox', 'Drawer', 'Grid', 'HoverCard', 'Input', 'List', 'Menu', 'Modal', 'Pill', 'Popover', 'Radio', 'SimpleGrid', 'Spotlight', 'Stepper', 'Switch', 'Table', 'Tabs', 'Timeline', 'Tooltip', 'Tree']
const NOT_COMPOUND = new Set(['InputBase', 'TableOfContents', 'PillsInput', 'PillGroup', 'ModalBase', 'ModalBaseOverlay', 'ModalBaseContent', 'ModalBaseHeader', 'ModalBaseBody', 'ModalBaseTitle', 'ModalBaseCloseButton'])

function jsxName(name: string, classes: { comp: string; part: string }[]): { name: string; importName: string; stylesName?: string } {
  for (const { comp, part } of classes) {
    if (part === 'root' && comp === name) return { name, importName: name, stylesName: comp }
    if (comp + capitalize(part) === name) return { name: `${comp}.${capitalize(part)}`, importName: comp, stylesName: comp }
  }
  if (!NOT_COMPOUND.has(name)) {
    const parent = COMPOUND_PARENTS.filter((prefix) => name.startsWith(prefix) && /^[A-Z]/.test(name.slice(prefix.length))).sort((a, b) => b.length - a.length)[0]
    if (parent) return { name: `${parent}.${name.slice(parent.length)}`, importName: parent }
  }
  return { name, importName: name }
}

/* ------------------------------------------------------------------ */
/* Identify one element                                                */
/* ------------------------------------------------------------------ */

/** App components whose names say nothing about the demo. */
const SKIP_OWNERS = new Set(['Layout', 'RenderedRoute', 'Outlet', 'Routes', 'Router', 'RouterProvider', 'DataRoutes', 'MemoizedDataRoutes', 'Suspense', 'StrictMode', 'Fragment', 'Preview', 'Section', 'Icon', 'NativeScrollArea'])
const HIDDEN_WRAPPERS = new Set(['Portal', 'OptionalPortal', 'Transition', 'FocusTrap', 'FocusTrapInitialFocus', 'RemoveScroll'])

/** Mantine components that render no element of their own around their child. */
const isWrapper = (name: string) =>
  HIDDEN_WRAPPERS.has(name) || /Target$|^Tooltip|^(Popover|Menu|HoverCard|Combobox|CopyButton|FileButton)$/.test(name)

/** Names of the app components above a fiber, nearest first (minified names are skipped). */
function ownersOf(fiber: Fiber | null, limit = 3): string[] {
  const owners: string[] = []
  for (let current = fiber; current && owners.length < limit; current = current.return) {
    if (!COMPONENT_TAGS.has(current.tag)) continue
    const name = fiberName(current)
    if (!name || name.startsWith('@mantine/') || name.startsWith('WithProps(') || SKIP_OWNERS.has(name)) continue
    if (name.length < 3 || !/^[A-Z][A-Za-z0-9]+$/.test(name) || /Provider$|Context$/.test(name)) continue
    if (owners[owners.length - 1] !== name) owners.push(name)
  }
  return owners
}

/** Mantine wrappers shown to the reader: drops the Popover a Menu or HoverCard is built on. */
function visibleWrappers(fibers: Fiber[]): Wrapper[] {
  const named = fibers
    .map((fiber) => ({ fiber, raw: mantineName(fiberName(fiber)) }))
    .filter((item): item is { fiber: Fiber; raw: string } => item.raw !== null && !HIDDEN_WRAPPERS.has(item.raw))
  const builtOnPopover = named.some(({ raw }) => /^(Menu|HoverCard|Combobox)/.test(raw))
  return named
    .filter(({ raw }) => !(builtOnPopover && raw.startsWith('Popover')))
    .map(({ fiber, raw }) => ({ name: jsxName(raw, []).name, props: fiber.memoizedProps ?? {} }))
    .reverse()
}

export type Identified =
  | { kind: 'component'; result: Inspected }
  | { kind: 'part'; parts: { comp: string; part: string }[]; el: Element }

/** What an element is: a Mantine component's root, one of its parts, a Lucide icon or nothing we know. */
export function identify(el: Element): Identified | null {
  if (el instanceof SVGSVGElement && el.classList.contains('lucide')) return { kind: 'component', result: inspectIcon(el) }
  const classes = staticClasses(el)
  const components = componentsOf(el)
  const mantine = components.filter((fiber) => mantineName(fiberName(fiber)))

  // The outermost Mantine component that styles this element: Button over UnstyledButton over Box.
  let primary = -1
  for (let index = mantine.length - 1; index >= 0; index -= 1) {
    const raw = mantineName(fiberName(mantine[index]))!
    if (classes.some(({ comp, part }) => (part === 'root' && comp === raw) || comp + capitalize(part) === raw)) {
      primary = index
      break
    }
  }
  if (primary === -1) {
    if (classes.length) return { kind: 'part', parts: classes, el }
    // No static classes: a plain <Box>, or a component built on one (<Space>, <Collapse>), written in the app
    if (!mantine.some((fiber) => mantineName(fiberName(fiber)) === 'Box')) return null
    for (let index = mantine.length - 1; index >= 0 && primary === -1; index -= 1) {
      if (!isWrapper(mantineName(fiberName(mantine[index]))!)) primary = index
    }
  }

  const fiber = mantine[primary]
  const raw = fiberName(fiber)!
  const name = mantineName(raw)!
  const naming = jsxName(name, classes)
  const fiberIndex = components.indexOf(fiber)
  return {
    kind: 'component',
    result: {
      kind: 'mantine',
      el,
      ...naming,
      stylesName: naming.stylesName ?? classes.find(({ part }) => part === 'root')?.comp,
      pkg: mantinePackage(raw),
      props: fiber.memoizedProps ?? {},
      wrappers: visibleWrappers(components.slice(fiberIndex + 1)),
      renders: mantine.slice(0, primary).map((inner) => jsxName(mantineName(fiberName(inner))!, []).name).reverse(),
      owners: ownersOf(fiber.return),
    },
  }
}

const toPascal = (value: string) => value.replace(/(^|-)([a-z0-9])/g, (_, __, char: string) => char.toUpperCase())

function inspectIcon(svg: SVGSVGElement): Inspected {
  const components = componentsOf(svg)
  // Lucide's inner Icon has no name; the icon component above it is named after the icon.
  const iconFiber = components.find((fiber) => {
    const name = fiberName(fiber)
    return name && name !== 'Icon' && !name.startsWith('@mantine/')
  })
  const lucideClasses = [...svg.classList].filter((name) => name.startsWith('lucide-')).map((name) => toPascal(name.slice(7)))
  const name = (iconFiber && fiberName(iconFiber)) || lucideClasses[0] || 'Icon'
  return {
    kind: 'icon',
    el: svg,
    name,
    importName: name,
    pkg: 'lucide-react',
    props: iconFiber?.memoizedProps ?? {},
    wrappers: [],
    renders: [],
    owners: ownersOf(iconFiber?.return ?? null),
    aliases: lucideClasses.filter((alias) => alias !== name),
  }
}

/* ------------------------------------------------------------------ */
/* Plain elements ("Inspect every element")                            */
/* ------------------------------------------------------------------ */

export interface ElementClass {
  /** As written in code: `chip` for the CSS module class `_chip_1tec4_591` */
  name: string
  kind: 'module' | 'global' | 'mantine'
}

/** An element's classes, CSS module names decoded; Mantine's hashed classes (`m_77c9d27d`) left out. */
export function classesOf(el: Element): ElementClass[] {
  const list: ElementClass[] = []
  for (const name of el.classList) {
    if (/^m_[0-9a-f]{8}$/.test(name) || /^mantine-(focus|active|visible|hidden)/.test(name)) continue
    const module = /^_(.+)_[a-z0-9]{5}_\d+$/.exec(name)
    if (module) list.push({ name: module[1], kind: 'module' })
    else list.push({ name, kind: name.startsWith('mantine-') ? 'mantine' : 'global' })
  }
  return list
}

/** Any element: its tag, the props React gave it and the app component that rendered it. */
export function inspectElement(el: Element): Inspected {
  const fiber = fiberOf(el)
  const tag = el.tagName.toLowerCase()
  const first = classesOf(el).find((item) => item.kind !== 'mantine')
  const statics = staticClasses(el)
  return {
    kind: 'element',
    el,
    name: tag,
    importName: tag,
    pkg: '',
    props: fiber?.memoizedProps ?? {},
    wrappers: [],
    renders: [],
    owners: ownersOf(fiber?.return ?? null),
    selector: first ? `${tag}.${first.name}` : tag,
    partOf: statics.find(({ part }) => part !== 'root') ?? statics[0],
  }
}

/** Shapes inside an SVG count as the SVG. */
const within = (el: Element) => (el instanceof SVGElement && !(el instanceof SVGSVGElement) ? (el.closest('svg') ?? el) : el)

/* ------------------------------------------------------------------ */
/* Scope and walking                                                   */
/* ------------------------------------------------------------------ */

/** Demos live in the page content; their menus, popovers and modals in Mantine's portals. */
export function inScope(el: Element): boolean {
  if (el.closest('[data-xray-ui], [data-xray-ignore]')) return false
  // Inside the page's <main> (not <main> itself: that's the guide's AppShell), or in a portal
  return el.parentElement?.closest('#main-content') != null || el.closest('[data-portal]') !== null
}

/** With `elements`, the element itself (or the component it is the root of) rather than the component around it. */
export interface ResolveOptions {
  elements?: boolean
}

/** The component under the pointer: the nearest one at or above `target`, with the part hovered. */
export function resolve(target: Element | null, options: ResolveOptions = {}): Inspected | null {
  if (!target) return null
  if (options.elements) {
    const el = target.closest('svg.lucide') ?? within(target)
    if (!inScope(el)) return null
    const found = identify(el)
    return found?.kind === 'component' ? found.result : inspectElement(el)
  }
  const icon = target.closest('svg.lucide')
  let el: Element | null = icon ?? target
  let hit: { parts: { comp: string; part: string }[]; el: Element } | undefined
  for (; el && inScope(el); el = el.parentElement) {
    const found = identify(el)
    if (!found) continue
    if (found.kind === 'part') {
      hit ??= found
      continue
    }
    const result = found.result
    const part = hit?.parts.find(({ comp }) => comp === result.stylesName)
    if (hit && part) result.part = { name: part.part, el: hit.el }
    return result
  }
  return null
}

/** The component (or, with `elements`, the element) that contains this one. */
export const parentOf = (item: Inspected, options: ResolveOptions = {}) => resolve(item.el.parentElement, options)

/** The first component (or, with `elements`, the first element) inside this one, in document order. */
export function firstChildOf(item: Inspected, options: ResolveOptions = {}): Inspected | null {
  if (options.elements) {
    const child = item.kind === 'icon' ? null : item.el.firstElementChild
    return child ? resolve(child, options) : null
  }
  const walker = document.createTreeWalker(item.el, NodeFilter.SHOW_ELEMENT)
  for (let node = walker.nextNode() as Element | null; node; node = walker.nextNode() as Element | null) {
    const found = identify(node)
    if (found?.kind === 'component') return found.result
  }
  return null
}

/** Styles API parts in a component: `root`, `inner`, `section`, `label` for a Button. */
export function partsOf(item: Inspected): string[] {
  if (!item.stylesName) return []
  const prefix = `mantine-${item.stylesName}-`
  const parts = new Set<string>()
  for (const node of [item.el, ...item.el.querySelectorAll(`[class*="${prefix}"]`)]) {
    for (const { comp, part } of staticClasses(node)) if (comp === item.stylesName) parts.add(part)
  }
  return [...parts]
}

/* ------------------------------------------------------------------ */
/* Census: every component on the page                                 */
/* ------------------------------------------------------------------ */

export interface CensusEntry {
  name: string
  kind: Inspected['kind']
  elements: Element[]
  /** Section ids it appears in ('' = menus, popovers and dialogs) */
  sections: Set<string>
}

/** Where an element is, for grouping: its section's id, or '' for floating layers. */
export const sectionOf = (el: Element) => (el.closest('[data-portal]') ? '' : (el.closest('section[data-section]')?.id ?? 'page'))

export function scan(): CensusEntry[] {
  const roots = [document.getElementById('main-content'), ...document.querySelectorAll('[data-portal]')].filter((root): root is HTMLElement => root !== null)
  const entries = new Map<string, CensusEntry>()
  const seen = new Set<Fiber>()
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) => {
        const element = node as Element
        if (element.hasAttribute('data-xray-ui') || element.hasAttribute('data-xray-ignore')) return NodeFilter.FILTER_REJECT
        // Don't look inside icons
        if (element.parentElement instanceof SVGElement) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })
    for (let node = walker.nextNode() as Element | null; node; node = walker.nextNode() as Element | null) {
      const found = identify(node)
      if (found?.kind !== 'component') continue
      const fiber = fiberOf(node)
      if (fiber) {
        if (seen.has(fiber) || (fiber.alternate && seen.has(fiber.alternate))) continue
        seen.add(fiber)
      }
      const { name, kind } = found.result
      const key = `${kind}:${name}`
      const entry = entries.get(key) ?? { name, kind, elements: [], sections: new Set<string>() }
      entry.elements.push(node)
      entry.sections.add(sectionOf(node))
      entries.set(key, entry)
    }
  }
  return [...entries.values()].sort((a, b) => b.elements.length - a.elements.length || a.name.localeCompare(b.name))
}

/* ------------------------------------------------------------------ */
/* Props as JSX                                                        */
/* ------------------------------------------------------------------ */

const SKIPPED_PROPS = new Set(['children', 'key', 'ref', '__staticSelector', '__vars', '__size', '__stylesApiProps'])

interface ElementLike {
  $$typeof: symbol
  type: unknown
  props: Record<string, unknown>
}

const isElement = (value: unknown): value is ElementLike =>
  typeof value === 'object' && value !== null && '$$typeof' in value && 'props' in value

function elementName(element: ElementLike): string {
  if (typeof element.type === 'string') return element.type
  const raw = typeName(element.type)
  if (!raw) return 'Component'
  const name = mantineName(raw)
  return name ? jsxName(name, []).name : raw
}

/** A short one-line JSX for an element: `<Plus size={16} />`. */
export function shortElement(element: ElementLike): string {
  const attrs = Object.entries(element.props)
    .filter(([key, value]) => !SKIPPED_PROPS.has(key) && value !== undefined && (typeof value !== 'object' || value === null) && typeof value !== 'function')
    .slice(0, 4)
    .map(([key, value]) => attribute(key, value, 1))
  const children = element.props.children
  const name = elementName(element)
  const open = [name, ...attrs].join(' ')
  if (children === undefined || children === null || children === false) return `<${open} />`
  return `<${open}>${childrenText(children, 1)}</${name}>`
}

function valueText(value: unknown, depth: number): string {
  if (typeof value === 'function') {
    const name = typeName(value)
    return name && /^[A-Z]/.test(name) ? name : '() => …'
  }
  if (isElement(value)) return depth > 1 ? `<${elementName(value)} />` : shortElement(value)
  if (Array.isArray(value)) {
    if (value.length <= 4 && value.every((item) => typeof item !== 'object' || item === null)) return `[${value.map((item) => JSON.stringify(item)).join(', ')}]`
    return `[${value.length} items]`
  }
  if (typeof value === 'object' && value !== null) {
    const keys = Object.keys(value)
    return `{ ${keys.slice(0, 4).join(', ')}${keys.length > 4 ? ', …' : ''} }`
  }
  return JSON.stringify(value) ?? String(value)
}

function attribute(key: string, value: unknown, depth: number): string {
  if (value === true) return key
  if (typeof value === 'string') return `${key}=${JSON.stringify(value)}`
  return `${key}={${valueText(value, depth)}}`
}

function childrenText(children: unknown, depth: number): string {
  const list = (Array.isArray(children) ? children.flat(Infinity) : [children]).filter((child) => child !== null && child !== undefined && child !== false && child !== '')
  if (list.length === 0) return ''
  if (list.every((child) => typeof child === 'string' || typeof child === 'number')) {
    const text = list.join('')
    return text.length > 48 ? `${text.slice(0, 46)}…` : text
  }
  if (depth > 1 || list.length > 3) return '…'
  // One child per line at the top level, run together inside a short element
  return list.map((child) => (isElement(child) ? shortElement(child) : typeof child === 'function' ? '{(…) => …}' : String(child))).join(depth === 0 ? '\n  ' : '')
}

/** Props a Tooltip or Menu.Target adds to its child, which the app didn't write. */
const INJECTED_PROPS = new Set(['aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-describedby', 'data-expanded', 'onMouseEnter', 'onMouseLeave', 'onPointerEnter', 'onPointerLeave', 'onFocus', 'onBlur', 'onKeyDown'])

const written = (item: Inspected) => ([key, value]: [string, unknown]) =>
  !SKIPPED_PROPS.has(key) &&
  value !== undefined &&
  !(key === 'className' && value === '') &&
  !(key === 'id' && typeof value === 'string' && value.startsWith('mantine-')) &&
  !(item.wrappers.length > 0 && INJECTED_PROPS.has(key))

/** A plain element's className as written in code: `{classes.chip}` for CSS module classes. */
function classNameText(value: string): string {
  const names = value.split(/\s+/).filter(Boolean).map((name) => {
    const module = /^_(.+)_[a-z0-9]{5}_\d+$/.exec(name)
    if (!module) return { code: name, module: false }
    return { code: /^[A-Za-z_$][\w$]*$/.test(module[1]) ? `classes.${module[1]}` : `classes['${module[1]}']`, module: true }
  })
  if (!names.some((name) => name.module)) return `className=${JSON.stringify(value)}`
  if (names.length === 1) return `className={${names[0].code}}`
  return `className={\`${names.map((name) => (name.module ? `\${${name.code}}` : name.code)).join(' ')}\`}`
}

/** The props an element was given, written as JSX. */
export function toJsx(item: Inspected): string {
  const attrs = Object.entries(item.props)
    .filter(written(item))
    .map(([key, value]) => (item.kind === 'element' && key === 'className' && typeof value === 'string' ? classNameText(value) : attribute(key, value, 0)))
  const children = childrenText(item.props.children, 0)
  const oneLine = `<${[item.name, ...attrs].join(' ')}`
  const multiline = attrs.length > 2 || oneLine.length > 56
  const open = multiline ? `<${item.name}\n${attrs.map((attr) => `  ${attr}`).join('\n')}\n` : oneLine
  if (!children) return multiline ? `${open}/>` : `${open} />`
  return multiline ? `${open}>\n  ${children}\n</${item.name}>` : `${open}>${children}</${item.name}>`
}

/** A few props worth seeing at a glance: variant, color, size… */
export function keyProps(item: Inspected): string[] {
  if (item.kind === 'element') return item.partOf ? [`part of ${item.partOf.comp}: ${item.partOf.part}`] : []
  const keys = item.kind === 'icon' ? ['size', 'strokeWidth', 'color'] : ['variant', 'color', 'size', 'radius', 'gap', 'order']
  return keys.flatMap((key) => {
    const value = item.props[key]
    return value === undefined || typeof value === 'object' ? [] : [`${key}=${typeof value === 'string' ? value : String(value)}`]
  })
}

/** Lucide icons inside an element, with the props they were given. */
export function iconsIn(el: Element): Inspected[] {
  return [...el.querySelectorAll('svg.lucide')].map((svg) => inspectIcon(svg as SVGSVGElement))
}

/** Its own CSS variables, e.g. `--button-bg`, as Mantine sets them inline. */
export function inlineVariables(el: Element): [string, string][] {
  const style = (el as HTMLElement).style
  if (!style) return []
  const list: [string, string][] = []
  for (let index = 0; index < style.length; index += 1) {
    const name = style[index]
    if (name.startsWith('--')) list.push([name, style.getPropertyValue(name).trim()])
  }
  return list
}
