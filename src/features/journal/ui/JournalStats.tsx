import { memo } from 'react'
import { formatCount } from '../model/remarksTable'
import { remarkLabels, type RemarkSummary } from '../model/types'
import styles from './journal.module.css'

export function JournalStats({ summary }: { summary: RemarkSummary }) {
  const share = summary.shown ? Math.round((summary.reviewed / summary.shown) * 100) : 0

  return (
    <dl className={styles.stats}>
      <div>
        <dt>Показано</dt>
        <dd>{formatCount(summary.shown)}</dd>
      </div>
      <div>
        <dt>Разобрано</dt>
        <dd>
          {formatCount(summary.reviewed)} <small>{share} %</small>
        </dd>
      </div>
      <div>
        <dt>Высокая важность</dt>
        <dd>{formatCount(summary.high)}</dd>
      </div>
      <div>
        <dt>Чаще всего</dt>
        <dd className={styles.topType}>
          {summary.topType ? `${remarkLabels[summary.topType]} · ${formatCount(summary.topCount)}` : '—'}
        </dd>
      </div>
    </dl>
  )
}

export const MemoJournalStats = memo(JournalStats)
