import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { Combobox, Input, InputBase, ScrollArea, Text, useCombobox } from '@mantine/core'
import { Check, ChevronRight, Plus, Search } from 'lucide-react'
import { READ_ONLY_INPUT } from './readOnly'
import classes from '../WorkforcePanel.module.css'

/** A row of the tree. `value` must be unique across the whole tree. */
export type TreeNode = {
  value: string
  label: string
  children?: TreeNode[]
  /** A group heading (bold): opens and closes, but can't be picked */
  group?: boolean
  /** Dimmed text after the label (e.g. times) */
  detail?: string
  /** Extra words that find it in the search (e.g. a shift code) */
  keywords?: string
  /**
   * An action row in its folder ("Custom vehicle…"): primary color, a + instead of a chevron, always shown while
   * searching (then "Custom vehicle “what was typed”"). Picking it calls `onAction` instead of `onChange`.
   */
  action?: boolean
}

type Row = { node: TreeNode; depth: number; open: boolean; parent: string | null }

/** The values of the nodes that hold `value`, from the top down */
function ancestorsOf(value: string | null, nodes: TreeNode[], path: string[] = []): string[] {
  if (!value) return []
  for (const node of nodes) {
    if (node.value === value) return path
    const found = ancestorsOf(value, node.children ?? [], [...path, node.value])
    if (found.length) return found
  }
  return []
}

const findNode = (value: string | null, nodes: TreeNode[]): TreeNode | undefined => {
  for (const node of nodes) {
    if (node.value === value) return node
    const found = findNode(value, node.children ?? [])
    if (found) return found
  }
  return undefined
}

/** Every typed word is in the label or the keywords, so "vehicle 44" finds "Car 4417" in the Vehicle folder. Action rows always match. */
const matches = (node: TreeNode, query: string) => {
  if (node.action) return true
  const text = `${node.label} ${node.keywords ?? ''}`.toLowerCase()
  return query.split(/\s+/).every((word) => text.includes(word))
}

/**
 * Nodes that match, with their parents for context. A matching parent keeps all its children. A folder with a match
 * keeps its action rows too; a folder with nothing but action rows shows only when `withActions` (nothing matched).
 */
function filterTree(query: string, nodes: TreeNode[], withActions: boolean): TreeNode[] {
  return nodes.flatMap((node) => {
    if (node.action) return []
    if (matches(node, query)) return [node]
    const kids = node.children ?? []
    const found = filterTree(query, kids, withActions)
    const actions = kids.some((kid) => kid.action)
    if (!found.length && !(withActions && actions)) return []
    // Back in tree order, action rows where they were
    const children = kids.flatMap((kid) => (kid.action ? [kid] : found.filter((item) => item.value === kid.value)))
    return [{ ...node, children }]
  })
}

/** The rows on screen: open folders show their children. While searching, everything is open. */
function visibleRows(nodes: TreeNode[], isOpen: (value: string) => boolean, depth = 0, parent: string | null = null): Row[] {
  return nodes.flatMap((node) => {
    const open = !!node.children?.length && isOpen(node.value)
    return [{ node, depth, open, parent }, ...(open ? visibleRows(node.children!, isOpen, depth + 1, node.value) : [])]
  })
}

/**
 * A select whose list is a tree with folders that open and close, like a file explorer, under a search box. Folders
 * can be picked too, unless they're `group` headings (bold), which only open and close. The list opens on the
 * current value. Arrow keys move, Right opens a folder (or steps into it), Left closes it (or steps out to its
 * parent), Enter picks (or opens a group). While searching, every folder is open and those that don't match are dimmed.
 * A tree without folders is a plain searchable list. `action` nodes are rows that do something else (e.g. "Custom
 * vehicle…" in the Vehicle folder of the tags): they stay while searching and get what was typed. Used by the panel's Activity, Location and Hours modifier fields, and to add tags
 * and assets on the Attachments tab.
 */
export function TreeSelect({
  label, tree, value, onChange, placeholder, display, clearable = false, readOnly = false, noun, width = 280, className, hideLabel = false, leftSection, onAction, target,
}: {
  label: string
  tree: TreeNode[]
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  /** What the field shows for the value (default: its label) */
  display?: (node: TreeNode) => ReactNode
  clearable?: boolean
  readOnly?: boolean
  /** Plural, for the search box and its empty state: "locations" */
  noun: string
  /** Dropdown width, or 'target' for the field's width */
  width?: number | 'target'
  className?: string
  /** The label is for screen readers only (the field sits under its own heading) */
  hideLabel?: boolean
  leftSection?: ReactNode
  /** An `action` node was picked: its value and what was typed in the search */
  onAction?: (value: string, search: string) => void
  /** A button to open the list instead of the field, e.g. in a toolbar. `toggle` opens and closes it. */
  target?: (props: { current: TreeNode | undefined; toggle: () => void; opened: boolean }) => ReactElement
}) {
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const combobox = useCombobox({
    onDropdownClose: () => { combobox.resetSelectedOption(); setSearch('') },
    onDropdownOpen: () => {
      // A single root (e.g. "All") is always open
      const root = tree.length === 1 && tree[0].children ? [tree[0].value] : []
      setExpanded((current) => new Set([...current, ...root, ...ancestorsOf(value, tree)]))
      combobox.focusSearchInput()
    },
  })

  const query = search.trim().toLowerCase()
  const rows = useMemo(() => {
    if (!query) return visibleRows(tree, (node) => expanded.has(node))
    // Action rows stay in the folders that match; when nothing matches, every folder shows with its action row
    const filtered = filterTree(query, tree, false)
    return visibleRows(filtered.length ? filtered : filterTree(query, tree, true), () => true)
  }, [query, expanded, tree])

  // Once the rows are on screen: highlight the current value when the list opens, the first match that can be picked
  // while searching (not the folders above it, which are only there for context)
  const { dropdownOpened } = combobox
  useEffect(() => {
    if (!dropdownOpened) return
    const frame = requestAnimationFrame(() => {
      const match = rows.findIndex((row) => !row.node.group && !row.node.action && matches(row.node, query))
      const index = query
        ? (match < 0 ? rows.findIndex((row) => row.node.action) : match)
        : rows.findIndex((row) => row.node.value === value)
      combobox.selectOption(Math.max(0, index))
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list opens or the search changes
  }, [dropdownOpened, query])

  const toggle = (node: string) => setExpanded((current) => {
    const next = new Set(current)
    if (!next.delete(node)) next.add(node)
    return next
  })

  /** Right and Left open and close folders, as in a file explorer (not while searching: every folder is open then) */
  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (query || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return
    const index = combobox.getSelectedOptionIndex()
    const row = rows[index]
    if (!row) return
    event.preventDefault()
    const isFolder = !!row.node.children?.length
    if (event.key === 'ArrowRight') {
      if (isFolder && !row.open) toggle(row.node.value)
      else if (row.open) combobox.selectOption(index + 1)
    } else if (row.open) toggle(row.node.value)
    else if (row.parent) combobox.selectOption(rows.findIndex((other) => other.node.value === row.parent))
  }

  const current = findNode(value, tree)
  /** No folders at all: a plain list, without the chevron column */
  const flat = !tree.some((node) => node.children?.length)
  const clear = clearable && !readOnly && !!value
  return (
    <Combobox
      store={combobox}
      width={width}
      position="bottom-start"
      offset={4}
      onOptionSubmit={(picked) => {
        const node = findNode(picked, tree)
        if (node?.action) {
          onAction?.(picked, search.trim())
          combobox.closeDropdown()
          return
        }
        // A group heading only opens and closes
        if (node?.group) {
          if (!query) toggle(picked)
          return
        }
        if (picked !== value) onChange(picked)
        combobox.closeDropdown()
        combobox.focusTarget()
      }}
    >
      <Combobox.Target targetType="button">
        {target ? target({ current, toggle: () => combobox.toggleDropdown(), opened: combobox.dropdownOpened }) : (
        <InputBase
          label={hideLabel ? undefined : label}
          aria-label={hideLabel ? label : undefined}
          className={className}
          leftSection={leftSection}
          component="button"
          type="button"
          pointer
          classNames={{ input: readOnly ? `${classes.treeInput} ${READ_ONLY_INPUT}` : classes.treeInput }}
          rightSection={clear ? <Combobox.ClearButton onClear={() => onChange(null)} aria-label={`Clear ${label.toLowerCase()}`} /> : <Combobox.Chevron />}
          rightSectionPointerEvents={clear ? 'all' : 'none'}
          onClick={() => !readOnly && combobox.toggleDropdown()}
          title={current ? [...ancestorsOf(value, tree).map((node) => findNode(node, tree)?.label), current.label].join(' › ') : undefined}
        >
          {current ? (display?.(current) ?? current.label) : (value ?? <Input.Placeholder>{placeholder}</Input.Placeholder>)}
        </InputBase>
        )}
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Search
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={onSearchKeyDown}
          placeholder={`Search ${noun}…`}
          aria-label={`Search ${noun}`}
          leftSection={<Search size={16} aria-hidden="true" />}
        />
        <Combobox.Options>
          <ScrollArea.Autosize mah={320} type="scroll">
            {rows.length === 0 && <Combobox.Empty>No {noun} match “{search.trim()}”</Combobox.Empty>}
            {rows.map((row, index) => {
              const { value: optionValue, label: optionLabel, children, group, detail, action } = row.node
              const selected = optionValue === value
              return (
                <Combobox.Option
                  key={optionValue}
                  value={optionValue}
                  active={selected}
                  aria-expanded={children?.length ? row.open : undefined}
                  data-context={query && !matches(row.node, query) ? true : undefined}
                  data-action={action || undefined}
                  className={classes.treeOption}
                  data-flat={flat || undefined}
                  style={{ '--tree-depth': row.depth } as CSSProperties}
                  onMouseEnter={() => combobox.selectOption(index)}
                >
                  {children?.length ? (
                    <span
                      className={classes.treeToggle}
                      data-open={row.open || undefined}
                      data-static={query ? true : undefined}
                      aria-hidden="true"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => { event.stopPropagation(); if (!query) toggle(optionValue) }}
                    >
                      <ChevronRight size={14} strokeWidth={2} />
                    </span>
                  ) : action ? (
                    <span className={classes.treeToggle} aria-hidden="true"><Plus size={14} strokeWidth={2} /></span>
                  ) : !flat && <span className={classes.treeToggle} aria-hidden="true" />}
                  <Text size="sm" fw={group ? 600 : undefined} span truncate>
                    {optionLabel}
                    {action && (query ? <span className={classes.treeDetail}>&ensp;“{search.trim()}”</span> : '…')}
                    {detail && <span className={classes.treeDetail}>&ensp;{detail}</span>}
                  </Text>
                  {selected && <Check size={16} className={classes.branchCheck} aria-hidden="true" />}
                </Combobox.Option>
              )
            })}
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  )
}
