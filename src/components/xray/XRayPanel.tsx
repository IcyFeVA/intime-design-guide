import { useMemo, useState, type ReactNode } from 'react'
import { ActionIcon, Badge, CopyButton, Group, Kbd, ScrollArea, SegmentedControl, Select, Switch, Text, Tooltip, UnstyledButton } from '@mantine/core'
import { ArrowDownToLine, ArrowUpToLine, Check, ChevronLeft, ChevronRight, Copy, PanelLeft, PanelRight, ScanEye, X } from 'lucide-react'
import { round, type BoxModel, type Sides } from './geometry'
import { classesOf, inlineVariables, partsOf, sectionOf, toJsx, type CensusEntry, type Inspected } from './inspect'
import classes from './XRay.module.css'

/** Tooltips and dropdowns stay inside the panel, so X-ray never inspects or blocks them. */
const inPanel = { withinPortal: false } as const

export type ClickMode = 'inspect' | 'interact'

interface PanelProps {
  census: CensusEntry[]
  selected: Inspected | null
  model: BoxModel | null
  mode: ClickMode
  altHeld: boolean
  side: 'left' | 'right'
  outlines: boolean
  /** Hover and select any element, not just components */
  elements: boolean
  mac: boolean
  onMode: (mode: ClickMode) => void
  onSide: () => void
  onOutlines: (value: boolean) => void
  onElements: (value: boolean) => void
  onSelect: (el: Element | null, reveal?: boolean) => void
  onParent: () => void
  onChild: () => void
  onHighlight: (elements: Element[]) => void
  onExit: () => void
}

function Heading({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <Group justify="space-between" gap={8} wrap="nowrap" className={classes.heading}>
      <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.06em">{children}</Text>
      {extra}
    </Group>
  )
}

function CopyIcon({ value, label }: { value: string; label: string }) {
  return (
    <CopyButton value={value} timeout={1500}>
      {({ copied, copy }) => (
        <Tooltip label={copied ? 'Copied' : label} {...inPanel}>
          <ActionIcon variant="subtle" color={copied ? 'green' : 'gray'} size="sm" onClick={copy} aria-label={label}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </ActionIcon>
        </Tooltip>
      )}
    </CopyButton>
  )
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Tooltip label={label} {...inPanel}>
      <ActionIcon variant="subtle" color="gray" size="sm" onClick={onClick} disabled={disabled} aria-label={label}>
        {children}
      </ActionIcon>
    </Tooltip>
  )
}

/** Margin, border and padding around the content size, as in the browser's dev tools. */
function BoxDiagram({ model, width, height }: { model: BoxModel; width: number; height: number }) {
  const layer = (name: string, sides: Sides, children: ReactNode) => (
    <div className={classes.boxLayer} data-layer={name}>
      <span className={classes.boxLayerName}>{name}</span>
      <span className={classes.boxTop}>{round(sides.top) || '–'}</span>
      <span className={classes.boxLeft}>{round(sides.left) || '–'}</span>
      <div className={classes.boxInner}>{children}</div>
      <span className={classes.boxRight}>{round(sides.right) || '–'}</span>
      <span className={classes.boxBottom}>{round(sides.bottom) || '–'}</span>
    </div>
  )
  return (
    <div className={classes.boxDiagram}>
      {layer('margin', model.margin, layer('border', model.border, layer('padding', model.padding, (
        <div className={classes.boxContent}>{round(model.content.width)} × {round(model.content.height)}</div>
      ))))}
      <Text size="sm" ta="center" mt={8} className="tabular">
        <b>{round(width)} × {round(height)}</b> <Text span size="xs" c="dimmed">px, border box</Text>
      </Text>
    </div>
  )
}

/** Text written directly in an element (not in its children). */
const ownText = (el: Element) =>
  [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? '').join('').replace(/\s+/g, ' ').trim()

const CLASS_KINDS = { module: 'CSS module', global: 'global', mantine: 'Mantine' }

function Details({ item, model, census, onSelect, onParent, onChild, mac, elements }: Pick<PanelProps, 'census' | 'onSelect' | 'onParent' | 'onChild' | 'mac' | 'elements'> & { item: Inspected; model: BoxModel | null }) {
  const jsx = useMemo(() => toJsx(item), [item])
  const imports = `import { ${item.importName} } from '${item.pkg}'`
  const instances = census.find((entry) => entry.name === item.name && entry.kind === item.kind)?.elements ?? []
  const index = instances.indexOf(item.el)
  const parts = partsOf(item)
  const style = getComputedStyle(item.el)
  const variables = inlineVariables(item.el)
  const icons = item.kind === 'icon' ? [] : [...item.el.querySelectorAll('svg.lucide')]
  const rect = item.el.getBoundingClientRect()
  const step = (by: number) => onSelect(instances[(index + by + instances.length) % instances.length], true)
  const plain = item.kind === 'element'
  const unit = elements ? 'element' : 'component'
  const elementClasses = plain ? classesOf(item.el) : []
  const text = plain ? ownText(item.el) : ''
  const badge = item.kind === 'icon' ? 'Lucide icon' : plain ? (item.el instanceof SVGElement ? 'SVG element' : 'HTML element') : item.pkg

  return (
    <>
      <div className={classes.title}>
        <Group justify="space-between" wrap="nowrap" gap={8}>
          <Text className={classes.titleName} data-kind={item.kind}>{`<${item.name}>`}</Text>
          <Group gap={2} wrap="nowrap">
            <IconButton label={`Parent ${unit} (${mac ? '↑' : 'Up'})`} onClick={onParent}><ArrowUpToLine size={14} /></IconButton>
            <IconButton label={`First ${unit} inside (${mac ? '↓' : 'Down'})`} onClick={onChild} disabled={item.kind === 'icon'}><ArrowDownToLine size={14} /></IconButton>
          </Group>
        </Group>
        <Group gap={6} mt={4} wrap="wrap">
          <Badge size="xs" variant="light" tt="none" color={item.kind === 'icon' ? 'lime' : plain ? 'blue' : 'violet'}>{badge}</Badge>
          {item.part && <Badge size="xs" variant="outline" tt="none" color="gray">part: {item.part.name}</Badge>}
          {item.partOf && <Badge size="xs" variant="outline" tt="none" color="violet">{item.partOf.part} part of {item.partOf.comp}</Badge>}
          {instances.length > 1 && index >= 0 && (
            <Group gap={0} wrap="nowrap" className={classes.instances}>
              <IconButton label="Previous on this page" onClick={() => step(-1)}><ChevronLeft size={14} /></IconButton>
              <Text size="xs" c="dimmed" className="tabular">{index + 1} of {instances.length} on this page</Text>
              <IconButton label="Next on this page" onClick={() => step(1)}><ChevronRight size={14} /></IconButton>
            </Group>
          )}
        </Group>
        {item.owners.length > 0 && (
          <Text size="xs" c="dimmed" mt={6}>In <span className={classes.mono}>{item.owners.join(' › ')}</span></Text>
        )}
        {item.aliases && item.aliases.length > 0 && (
          <Text size="xs" c="dimmed" mt={4}>Also imported as <span className={classes.mono}>{item.aliases.join(', ')}</span></Text>
        )}
      </div>

      {!plain && (
        <div className={classes.code}>
          <Group justify="space-between" wrap="nowrap" gap={4}>
            <code className={classes.importLine}>{imports}</code>
            <CopyIcon value={imports} label="Copy import" />
          </Group>
        </div>
      )}

      {elementClasses.length > 0 && (
        <>
          <Heading>Classes</Heading>
          <div className={classes.chips}>
            {elementClasses.map((item) => (
              <span key={`${item.kind}:${item.name}`} className={classes.chip}>
                .{item.name}<span className={classes.chipDetail}>{CLASS_KINDS[item.kind]}</span>
              </span>
            ))}
          </div>
        </>
      )}

      <Heading extra={<CopyIcon value={jsx} label="Copy JSX" />}>Props</Heading>
      <pre className={classes.jsx}><code>{jsx}</code></pre>

      {text && (
        <>
          <Heading extra={<CopyIcon value={text} label="Copy text" />}>Text</Heading>
          <Text size="xs" className={classes.row}>{text.length > 160 ? `${text.slice(0, 158)}…` : text}</Text>
        </>
      )}

      {icons.length > 0 && (
        <>
          <Heading>Icons inside</Heading>
          <div className={classes.chips}>
            {icons.map((icon, i) => {
              const name = [...icon.classList].find((c) => c.startsWith('lucide-'))?.slice(7) ?? 'icon'
              return (
                <UnstyledButton key={i} className={classes.chip} data-kind="icon" onClick={() => onSelect(icon)}>
                  {name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase())}
                  <span className={classes.chipDetail}>{icon.getAttribute('width')}px</span>
                </UnstyledButton>
              )
            })}
          </div>
        </>
      )}

      {item.wrappers.length > 0 && (
        <>
          <Heading>Wrapped in</Heading>
          {item.wrappers.map((wrapper, i) => {
            const label = wrapper.props.label
            return (
              <Text key={i} size="xs" className={classes.row}>
                <span className={classes.mono}>{`<${wrapper.name}>`}</span>
                {typeof label === 'string' && <Text span size="xs" c="dimmed"> label “{label}”</Text>}
              </Text>
            )
          })}
        </>
      )}

      {item.renders.length > 0 && (
        <Text size="xs" c="dimmed" className={classes.row}>Built on <span className={classes.mono}>{item.renders.join(' › ')}</span></Text>
      )}

      {model && (
        <>
          <Heading>Size</Heading>
          <BoxDiagram model={model} width={rect.width} height={rect.height} />
        </>
      )}

      {parts.length > 0 && (
        <>
          <Heading>Styles API parts</Heading>
          <div className={classes.chips}>
            {parts.map((part) => (
              <span key={part} className={classes.chip} data-active={item.part?.name === part || undefined}>{part}</span>
            ))}
          </div>
          <Text size="xs" c="dimmed" mt={4}>Style them with <span className={classes.mono}>classNames</span> or <span className={classes.mono}>.mantine-{item.stylesName}-{parts[0]}</span>.</Text>
        </>
      )}

      <Heading>Computed</Heading>
      <dl className={classes.facts}>
        <dt>Font</dt><dd>{style.fontSize} / {style.lineHeight} · {style.fontWeight}</dd>
        <dt>Color</dt><dd><span className={classes.swatch} style={{ background: style.color }} />{style.color}</dd>
        <dt>Background</dt><dd><span className={classes.swatch} style={{ background: style.backgroundColor }} />{style.backgroundColor}</dd>
        {style.borderRadius !== '0px' && <><dt>Radius</dt><dd>{style.borderRadius}</dd></>}
        {/flex|grid/.test(style.display) && style.gap !== 'normal' && <><dt>Gap</dt><dd>{style.gap}</dd></>}
        <dt>Display</dt><dd>{style.display}</dd>
      </dl>

      {variables.length > 0 && (
        <>
          <Heading>CSS variables</Heading>
          <dl className={classes.facts} data-variables>
            {variables.map(([name, value]) => (
              <div key={name} className={classes.variable}><dt>{name}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </>
      )}
    </>
  )
}

/** Section title from the page, for the census filter. */
const sectionTitle = (id: string) =>
  id === '' ? 'Menus, popovers and dialogs' : id === 'page' ? 'Page' : (document.getElementById(`${id}-title`)?.textContent ?? id)

function Census({ census, onSelect, onHighlight }: Pick<PanelProps, 'census' | 'onSelect' | 'onHighlight'>) {
  const [section, setSection] = useState('all')
  const [kind, setKind] = useState<Inspected['kind']>('mantine')
  const sections = useMemo(() => {
    const ids = new Set<string>()
    for (const entry of census) for (const id of entry.sections) ids.add(id)
    const order = [...document.querySelectorAll('section[data-section]')].map((el) => el.id)
    return [...ids].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : order.indexOf(a) - order.indexOf(b)))
  }, [census])
  const current = section === 'all' || sections.includes(section) ? section : 'all'
  const entries = census
    .filter((entry) => entry.kind === kind)
    .map((entry) => ({ ...entry, elements: current === 'all' ? entry.elements : entry.elements.filter((el) => sectionOf(el) === current) }))
    .filter((entry) => entry.elements.length > 0)
  const total = entries.reduce((sum, entry) => sum + entry.elements.length, 0)

  return (
    <>
      <div className={classes.censusControls}>
        <Select
          size="xs"
          aria-label="Where"
          value={current}
          onChange={(value) => setSection(value ?? 'all')}
          allowDeselect={false}
          data={[{ value: 'all', label: 'Whole page' }, ...sections.map((id) => ({ value: id, label: sectionTitle(id) }))]}
          comboboxProps={{ ...inPanel, zIndex: 2 }}
        />
        <SegmentedControl
          size="xs"
          fullWidth
          value={kind}
          onChange={(value) => setKind(value as Inspected['kind'])}
          data={[{ value: 'mantine', label: 'Components' }, { value: 'icon', label: 'Icons' }]}
        />
        <Text size="xs" c="dimmed" className="tabular">
          {entries.length} {kind === 'icon' ? 'icons' : 'components'}, {total} in use. Point at one to light it up, click to inspect it.
        </Text>
      </div>
      <div className={classes.censusList} onMouseLeave={() => onHighlight([])}>
        {entries.map((entry) => (
          <UnstyledButton
            key={entry.name}
            className={classes.censusRow}
            data-kind={entry.kind}
            onMouseEnter={() => onHighlight(entry.elements)}
            onFocus={() => onHighlight(entry.elements)}
            onBlur={() => onHighlight([])}
            onClick={() => {
              onHighlight([])
              onSelect(entry.elements[0], true)
            }}
          >
            <span className={classes.censusName}>{entry.name}</span>
            <span className={classes.censusCount}>{entry.elements.length}</span>
            {current === 'all' && (
              <span className={classes.censusWhere}>{[...entry.sections].map(sectionTitle).join(', ')}</span>
            )}
          </UnstyledButton>
        ))}
        {entries.length === 0 && <Text size="sm" c="dimmed" p="sm">Nothing here.</Text>}
      </div>
    </>
  )
}

/** The X-ray panel: the selection's details, or every component on the page. */
export default function XRayPanel(props: PanelProps) {
  const { selected, model, mode, altHeld, side, outlines, elements, mac, onMode, onSide, onOutlines, onElements, onSelect, onExit } = props
  // Alt flips what a click does while it's held
  const passing = (mode === 'interact') !== altHeld
  const alt = mac ? '⌥' : 'Alt'
  return (
    <aside className={classes.panel} data-side={side} aria-label="X-ray mode">
      <Group justify="space-between" wrap="nowrap" className={classes.panelHeader}>
        <Group gap={8} wrap="nowrap">
          <ScanEye size={18} strokeWidth={1.75} aria-hidden="true" className={classes.panelIcon} />
          <Text fw={600} size="sm">X-ray</Text>
        </Group>
        <Group gap={2} wrap="nowrap">
          <IconButton label={side === 'right' ? 'Move panel to the left' : 'Move panel to the right'} onClick={onSide}>
            {side === 'right' ? <PanelLeft size={16} /> : <PanelRight size={16} />}
          </IconButton>
          <IconButton label={`Turn off X-ray (${mac ? '⌘⇧X' : 'Ctrl+Shift+X'})`} onClick={onExit}><X size={16} /></IconButton>
        </Group>
      </Group>
      <div className={classes.panelControls}>
        <SegmentedControl
          size="xs"
          fullWidth
          value={passing ? 'interact' : 'inspect'}
          onChange={(value) => onMode(value as ClickMode)}
          data={[{ value: 'inspect', label: 'Click inspects' }, { value: 'interact', label: 'Click uses demo' }]}
          aria-label="What a click does"
        />
        <Switch size="xs" label="Inspect every element (spans, divs, cells…)" checked={elements} onChange={(event) => onElements(event.currentTarget.checked)} />
        <Switch size="xs" label="Outline every component" checked={outlines} onChange={(event) => onOutlines(event.currentTarget.checked)} />
      </div>
      {selected && (
        <UnstyledButton className={classes.back} onClick={() => onSelect(null)}>
          <ChevronLeft size={14} aria-hidden="true" /> All components on this page
        </UnstyledButton>
      )}
      <ScrollArea className={classes.panelBody} type="auto" offsetScrollbars>
        <div className={classes.panelContent}>
          {selected ? <Details {...props} item={selected} model={model} /> : <Census {...props} />}
        </div>
      </ScrollArea>
      <Text size="xs" c="dimmed" className={classes.panelFooter}>
        {mode === 'inspect' ? <>Hold <Kbd size="xs">{alt}</Kbd> to use the demo. </> : <>Hold <Kbd size="xs">{alt}</Kbd> to inspect. </>}
        {selected ? <><Kbd size="xs">↑</Kbd> <Kbd size="xs">↓</Kbd> parent and child, <Kbd size="xs">Esc</Kbd> deselects. Point at another {elements ? 'element' : 'component'} for the distance.</> : <>Click {elements ? 'an element' : 'a component'} to measure from it.</>}
      </Text>
    </aside>
  )
}
