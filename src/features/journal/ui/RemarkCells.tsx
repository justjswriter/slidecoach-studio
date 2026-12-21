import { memo } from 'react'
import { formatDate } from '@/shared/lib/dates'
import { formatValue } from '../model/remarksTable'
import { remarkLabels, severityLabels, type Remark } from '../model/types'
import styles from './journal.module.css'

interface RemarkCellsProps {
  remark: Remark
  isReviewed: boolean
  /** Получает id записи, поэтому родителю не нужно создавать отдельную функцию для каждой строки. */
  onToggle: (id: string) => void
}

/** Ячейки одной строки журнала. */
export function RemarkCells({ remark, isReviewed, onToggle }: RemarkCellsProps) {
  return (
    <>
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
        <input type="checkbox" checked={isReviewed} onChange={() => onToggle(remark.id)} />
        <span className={styles.srOnly}>
          Разобрано: {remarkLabels[remark.type]}, слайд {remark.slide}
        </span>
      </label>
    </>
  )
}

/** Строка перерисовывается, только если изменилась её запись или её отметка. */
export const MemoRemarkCells = memo(RemarkCells)
