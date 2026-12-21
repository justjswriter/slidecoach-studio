import type { CSSProperties } from 'react'
import { formatDate } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/cn'
import { formatValue } from '../model/remarksTable'
import { remarkLabels, severityLabels, type Remark } from '../model/types'
import styles from './journal.module.css'

interface JournalRowProps {
  remark: Remark
  isReviewed: boolean
  onToggle: () => void
  style?: CSSProperties
}

export function JournalRow({ remark, isReviewed, onToggle, style }: JournalRowProps) {
  return (
    <div role="listitem" data-journal-row className={cn(styles.row, isReviewed && styles.reviewed)} style={style}>
      <span>{formatDate(remark.date)}</span>
      <span className={styles.talk}>
        {remark.talk}
        <small>Репетиция {remark.rehearsal}</small>
      </span>
      <span>{remark.slide}</span>
      <span>{remarkLabels[remark.type]}</span>
      <span className={styles.value}>{formatValue(remark)}</span>
      <span className={styles[`severity${remark.severity}`]}>{severityLabels[remark.severity]}</span>
      <label className={styles.check}>
        <input type="checkbox" checked={isReviewed} onChange={onToggle} />
        <span className={styles.srOnly}>Разобрано: {remarkLabels[remark.type]}, слайд {remark.slide}</span>
      </label>
    </div>
  )
}
