import { useEffect, useId, useRef, useState } from 'react'
import { Button, Group, SegmentedControl, Select, SimpleGrid, Text, Tooltip } from '@mantine/core'
import { formatDuration, formatHour } from '../../schedule/data'
import { leaveOptions } from './options'
import { normalizeEnd, parseTime, timeValue } from './format'
import { TimeField } from './TimeField'
import classes from '../WorkforcePanel.module.css'

export type LeaveRequest = { code: string; allDay: true } | { code: string; allDay: false; start: number; end: number }

/** The leave type of a selected leave segment: the leave codes by name */
export function LeaveTypeField({ code, onCode, label = 'Leave type' }: { code: string; onCode: (code: string) => void; label?: string }) {
  return (
    <Select
      label={label}
      data={leaveOptions}
      value={code}
      onChange={(value) => value && value !== code && onCode(value)}
      allowDeselect={false}
    />
  )
}

/**
 * Inline leave entry, opened by the footer's Leave button. Part of the day starts on the selected assignment's
 * times and goes inside it (a partial leave); All day goes first in the day, and the day's assignments stay, on leave.
 * With `postsFor`, Post adds the leave and posts the working hours it takes, so someone can sign up to cover them.
 */
export function LeaveEntry({ span, replaces, onAdd, onCancel, postsFor, defaultCode = 'Sick', defaultAllDay = !replaces, title = 'Add leave' }: {
  /** Where part-of-the-day leave starts: the selected assignment, or the watch's hours on an empty day */
  span: { start: number; end: number }
  /** What All day takes precedence over ("PatD 08:00–16:00"), or null when the day has nothing on it */
  replaces: string | null
  /** Save the leave (and, with `post`, post what it takes). Returns an error to show, or null when saved. */
  onAdd: (leave: LeaveRequest, post: boolean) => string | null
  onCancel: () => void
  /** What Post would put up for sign-up for this leave ("PatD 08:00–16:00"); empty: nothing to cover. Missing: no Post button. */
  postsFor?: (leave: LeaveRequest) => string[]
  defaultCode?: string
  /** Starts on All day. Default: when the day has nothing to replace. */
  defaultAllDay?: boolean
  title?: string
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [code, setCode] = useState(defaultCode)
  const [allDay, setAllDay] = useState(defaultAllDay)
  const [start, setStart] = useState(timeValue(span.start))
  const [end, setEnd] = useState(timeValue(span.end))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector('input')?.focus()
  }, [])

  const from = parseTime(start)
  const to = parseTime(end)
  const hours = from !== null && to !== null && from !== to ? normalizeEnd(from, to) - from : null

  /** The leave as typed, or null while its times aren't valid */
  const request: LeaveRequest | null = allDay
    ? { code, allDay: true }
    : from !== null && to !== null && from !== to ? { code, allDay: false, start: from, end: normalizeEnd(from, to) } : null
  const posts = request && postsFor ? postsFor(request) : []

  const add = (post = false) => {
    if (request) return setError(onAdd(request, post))
    if (from === null || to === null) return setError('Type times like 0800, 830 or 17:30')
    setError(`Starts and ends at ${formatHour(from)}`)
  }

  return (
    <div
      className={classes.times}
      ref={ref}
      role="group"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !(event.target as HTMLElement).closest('[aria-expanded="true"]')) {
          event.stopPropagation()
          onCancel()
        }
        if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT' && !(event.target as HTMLElement).closest('[aria-expanded="true"]')) add()
      }}
    >
      <Text id={titleId} size="sm" fw={600} mb={10}>{title}</Text>
      <SimpleGrid cols={2} spacing={8} verticalSpacing={10}>
        <LeaveTypeField code={code} onCode={setCode} />
        <div>
          <Text size="sm" fw={500} mb={4} component="span" display="block">For</Text>
          <SegmentedControl
            fullWidth
            size="sm"
            value={allDay ? 'all' : 'part'}
            onChange={(value) => { setAllDay(value === 'all'); setError(null) }}
            data={[{ value: 'part', label: 'Part of day' }, { value: 'all', label: 'All day' }]}
            aria-label="All day or part of the day"
          />
        </div>
        {!allDay && (
          <>
            <TimeField label="From" value={start} onChange={setStart} error={!!error} />
            <TimeField label="To" value={end} onChange={setEnd} error={!!error} description={hours !== null ? formatDuration(hours) : undefined} inputWrapperOrder={['label', 'input', 'description']} />
          </>
        )}
      </SimpleGrid>
      {allDay && replaces && <Text size="xs" c="dimmed" mt={8}>Takes precedence over {replaces}, which stays listed, on leave.</Text>}
      {error && <Text size="xs" mt={6} c="var(--text-error-default)" role="alert">{error}. Not saved.</Text>}
      <Group gap={8} mt={12} justify="flex-end">
        <Button variant="default" size="xs" onClick={onCancel}>Cancel</Button>
        {postsFor && (
          <Tooltip
            label={posts.length ? `Add the leave and post ${posts.join(' and ')} for sign-up` : 'This leave takes no working hours, so there’s nothing to post'}
            multiline
            maw={260}
          >
            <Button
              variant="default"
              size="xs"
              data-disabled={!posts.length || undefined}
              aria-disabled={!posts.length}
              onClick={() => posts.length && add(true)}
            >
              Post
            </Button>
          </Tooltip>
        )}
        <Button color="intime" size="xs" onClick={() => add()}>Add leave</Button>
      </Group>
    </div>
  )
}
