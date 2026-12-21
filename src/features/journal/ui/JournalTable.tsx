import type { Remark, SortKey, SortState } from '../model/types'
import { JournalRow } from './JournalRow'
import styles from './journal.module.css'

interface JournalTableProps {
  remarks: Remark[]
  reviewed: ReadonlySet<string>
  sort: SortState
  onSort: (key: SortKey) => void
  onToggle: (id: string) => void
}

const columns: Array<{ key: SortKey | null; label: string }> = [
  { key: 'date', label: 'Дата' },
  { key: 'talk', label: 'Выступление' },
  { key: 'slide', label: 'Слайд' },
  { key: 'type', label: 'Замечание' },
  { key: null, label: 'Значение' },
  { key: 'severity', label: 'Важность' },
  { key: null, label: 'Разобрано' },
]

export function JournalHead({ sort, onSort }: Pick<JournalTableProps, 'sort' | 'onSort'>) {
  return (
    <div className={styles.head}>
      {columns.map(({ key, label }) =>
        key ? (
          <button key={label} type="button" onClick={() => onSort(key)} aria-label={`Сортировать: ${label}`}>
            {label}
            {sort.key === key && <span aria-hidden="true">{sort.direction === 'asc' ? ' ↑' : ' ↓'}</span>}
          </button>
        ) : (
          <span key={label}>{label}</span>
        ),
      )}
    </div>
  )
}

/** Исходная версия: в DOM попадают все строки сразу, даже те, которых не видно. */
export function JournalTable({ remarks, reviewed, sort, onSort, onToggle }: JournalTableProps) {
  return (
    <div className={styles.table}>
      <JournalHead sort={sort} onSort={onSort} />
      <div role="list" aria-label="Замечания" className={styles.body}>
        {remarks.map((remark) => (
          <JournalRow
            key={remark.id}
            remark={remark}
            isReviewed={reviewed.has(remark.id)}
            onToggle={() => onToggle(remark.id)}
          />
        ))}
      </div>
    </div>
  )
}
