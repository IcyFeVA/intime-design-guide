import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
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

/** Every typed word is in the label or the keywords, so "vehicle 44" finds "Car 4417" in the Vehicle folder */
const matches = (node: TreeNode, query: string) => {
  const text = `${node.label} ${node.keywords ?? ''}`.toLowerCase()
  return query.split(/\s+/).every((word) => text.includes(word))
}

/** The value of the pinned action row (`action`) */
const ACTION = '\u241ftree-action'

/** Nodes that match, with their parents for context. A matching parent keeps all its children. */
function filterTree(query: string, nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((node) => {
    if (matches(node, query)) return [node]
    const children = filterTree(query, node.children ?? [])
    return children.length ? [{ ...node, children }] : []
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
 * A tree without folders is a plain searchable list. `action` pins a row above the tree that always shows, also while
 * searching (e.g. "Custom tag…"). Used by the panel's Activity, Location and Hours modifier fields, and to add tags
 * and assets on the Attachments tab.
 */
export function TreeSelect({
  label, tree, value, onChange, placeholder, display, clearable = false, readOnly = false, noun, width = 280, className, hideLabel = false, leftSection, action,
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
  /** A row pinned above the tree, also while searching: "Custom tag…", then "Custom tag “what was typed”". Picking it calls `onPick` with what was typed. */
  action?: { label: string; onPick: (search: string) => void }
}) {
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const combobox = useCombobox({
    onDropdownClose: () => { combobox.resetSelectedOption(); setSearch('') },
    onDropdownOpen: () => {
      setExpanded((current) => new Set([...current, ...ancestorsOf(value, tree)]))
      combobox.focusSearchInput()
    },
  })

  const query = search.trim().toLowerCase()
  const rows = useMemo(
    () => (query ? visibleRows(filterTree(query, tree), () => true) : visibleRows(tree, (node) => expanded.has(node))),
    [query, expanded, tree],
  )

  // Once the rows are on screen: highlight the current value when the list opens, the first match that can be picked
  // while searching (not the folders above it, which are only there for context)
  const { dropdownOpened } = combobox
  /** The pinned action row comes first: tree rows start after it */
  const offset = action ? 1 : 0
  useEffect(() => {
    if (!dropdownOpened) return
    const frame = requestAnimationFrame(() => {
      const index = query
        ? rows.findIndex((row) => !row.node.group && matches(row.node, query))
        : rows.findIndex((row) => row.node.value === value)
      combobox.selectOption(index < 0 ? 0 : index + offset)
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
    const row = rows[index - offset]
    if (!row) return
    event.preventDefault()
    const isFolder = !!row.node.children?.length
    if (event.key === 'ArrowRight') {
      if (isFolder && !row.open) toggle(row.node.value)
      else if (row.open) combobox.selectOption(index + 1)
    } else if (row.open) toggle(row.node.value)
    else if (row.parent) combobox.selectOption(rows.findIndex((other) => other.node.value === row.parent) + offset)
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
        if (picked === ACTION) {
          action?.onPick(search.trim())
          combobox.closeDropdown()
          return
        }
        const node = findNode(picked, tree)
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
            {action && (
              <Combobox.Option
                value={ACTION}
                className={classes.treeOption}
                data-action
                data-flat={flat || undefined}
                onMouseEnter={() => combobox.selectOption(0)}
              >
                <span className={classes.treeToggle} aria-hidden="true"><Plus size={14} strokeWidth={2} /></span>
                <Text size="sm" span truncate>
                  {action.label}{query ? <span className={classes.treeDetail}>&ensp;“{search.trim()}”</span> : '…'}
                </Text>
              </Combobox.Option>
            )}
            {rows.length === 0 && <Combobox.Empty>No {noun} match “{search.trim()}”</Combobox.Empty>}
            {rows.map((row, index) => {
              const { value: optionValue, label: optionLabel, children, group, detail } = row.node
              const selected = optionValue === value
              return (
                <Combobox.Option
                  key={optionValue}
                  value={optionValue}
                  active={selected}
                  aria-expanded={children?.length ? row.open : undefined}
                  data-context={query && !matches(row.node, query) ? true : undefined}
                  className={classes.treeOption}
                  data-flat={flat || undefined}
                  style={{ '--tree-depth': row.depth } as CSSProperties}
                  onMouseEnter={() => combobox.selectOption(index + offset)}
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
                  ) : !flat && <span className={classes.treeToggle} aria-hidden="true" />}
                  <Text size="sm" fw={group ? 600 : undefined} span truncate>
                    {optionLabel}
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
