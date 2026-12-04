import { Button, Group, Modal, Progress, ScrollArea, Text } from '@mantine/core'
import { formatDuration, formatMonthDay, formatWeekday } from '../../schedule/data'
import { shortName, type WorkforceMember } from '../data'
import { hoursRows, hoursSummary, type HoursSummary as Summary, type HoursTotals } from '../hours'
import classes from '../WorkforcePanel.module.css'

/** "Jun 1–7", or "May 26 – Jun 1" across months */
const spanLabel = ({ from, to }: HoursTotals) => {
  const [a, b] = [formatMonthDay(from), formatMonthDay(to)]
  return a.split(' ')[0] === b.split(' ')[0] ? `${a}–${b.split(' ')[1]}` : `${a} – ${b}`
}
/** Hours, or a dash for none */
const hours = (value: number | null) => (value ? formatDuration(value) : '–')
/** A balance, which can be negative */
const balance = (value: number) => (value < 0 ? `−${formatDuration(-value)}` : formatDuration(value))

const PERIOD_NAMES = ['Last period', 'This period', 'Next period']
/** Index of this period in `periods` */
const NOW = 1

/**
 * One table, so the columns line up: hours per period, then time bank balances at each period's end.
 * `columns`: which periods (0 last, 1 this, 2 next). `short`: only the main kinds of hours.
 */
function HoursTable({ summary, columns, short = false }: { summary: Summary; columns: number[]; short?: boolean }) {
  const periods = columns.map((index) => ({ index, totals: summary.periods[index], now: index === NOW || undefined }))
  const rows = hoursRows.filter((row) => !short || row.short)
  return (
    <table className={`${classes.hoursTable} tabular`}>
      <thead>
        <tr>
          <th scope="col" className={classes.hoursGroup}>Hours</th>
          {periods.map(({ index, totals, now }) => (
            <th key={index} scope="col" data-now={now}>{PERIOD_NAMES[index]}<span>{spanLabel(totals)}</span></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, label }) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            {periods.map(({ index, totals, now }) => <td key={index} data-now={now}>{hours(totals[key])}</td>)}
          </tr>
        ))}
      </tbody>
      <tbody>
        <tr className={classes.hoursSection}>
          <th scope="col" className={classes.hoursGroup}>Time banks</th>
          {periods.map(({ index, totals, now }) => (
            <th key={index} scope="col" data-now={now}>Balance<span>{formatMonthDay(totals.to)}</span></th>
          ))}
        </tr>
        {summary.banks.map((bank) => (
          <tr key={bank.bank}>
            <th scope="row">{bank.bank}</th>
            {periods.map(({ index, now }) => (
              <td key={index} data-now={now} data-negative={bank.balances[index] < 0 || undefined}>{balance(bank.balances[index])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** This week's working hours against the weekly cap */
function WeeklyCap({ summary }: { summary: Summary }) {
  const { week, cap } = summary
  const over = week.worked > cap
  return (
    <div className={classes.hoursCap}>
      <Progress
        value={Math.min(100, (week.worked / cap) * 100)}
        color={over ? 'var(--background-warning-filled)' : 'intime'}
        size="sm"
        aria-label={`Weekly hours: ${formatDuration(week.worked)} of ${cap}h`}
      />
      <Text size="xs" c={over ? 'var(--text-warning-default)' : 'dimmed'} className="tabular">
        This week: {formatDuration(week.worked)} of {cap}h weekly cap{over ? ` · ${formatDuration(week.worked - cap)} over` : ''}
      </Text>
    </div>
  )
}

/** The Hours card, on hover: this and next period, the weekly cap and the time banks. A click opens the summary. */
export function HoursCard({ member, day }: { member: WorkforceMember; day: number }) {
  const summary = hoursSummary(member, day)
  return (
    <div className={classes.hours}>
      <Text fw={600} size="sm">Hours · {shortName(member)}</Text>
      <HoursTable summary={summary} columns={[1, 2]} short />
      <WeeklyCap summary={summary} />
      <Text size="xs" c="dimmed">Select Hours for the full summary.</Text>
    </div>
  )
}

/** The Hours summary, on click: last, this and next period with every kind of hours, the work rules and the time banks. */
export function HoursSummaryModal({ member, day, opened, onClose }: { member: WorkforceMember | undefined; day: number; opened: boolean; onClose: () => void }) {
  const summary = member ? hoursSummary(member, day) : null
  return (
    <Modal
      opened={opened && !!member}
      onClose={onClose}
      withinPortal={false}
      lockScroll={false}
      centered
      size={560}
      overlayProps={{ backgroundOpacity: 0.45, blur: 3 }}
      title={member ? `Hours summary · ${shortName(member)}` : 'Hours summary'}
      classNames={{ inner: classes.modalInner, content: classes.modalContent, title: classes.modalTitle, body: classes.modalBody }}
    >
      {summary && (
        <ScrollArea type="auto" scrollbarSize={6} classNames={{ root: classes.modalScroll, viewport: classes.modalViewport }}>
          <div className={classes.hours} data-size="lg">
            <HoursTable summary={summary} columns={[0, 1, 2]} />
            <dl className={classes.hoursFacts}>
              <div><dt>Work group</dt><dd>{summary.workGroup}</dd></div>
              <div><dt>Schedule period</dt><dd>{summary.periodDays} days, {formatWeekday(summary.periods[NOW].from)} to {formatWeekday(summary.periods[NOW].to)}</dd></div>
              <div><dt>Weekly hours cap</dt><dd className="tabular">{summary.cap}h</dd></div>
            </dl>
            <WeeklyCap summary={summary} />
          </div>
        </ScrollArea>
      )}
      <Group justify="flex-end" className={classes.modalFooter}><Button variant="default" onClick={onClose}>Close</Button></Group>
    </Modal>
  )
}
