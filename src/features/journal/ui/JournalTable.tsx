import { memo } from 'react'
import { List, type RowComponentProps } from 'react-window'
import { cn } from '@/shared/lib/cn'
import type { Remark, SortKey, SortState } from '../model/types'
import { MemoRemarkCells } from './RemarkCells'
import styles from './journal.module.css'

const ROW_HEIGHT = 48

const columns: Array<{ key: SortKey | null; label: string }> = [
  { key: 'date', label: 'Дата' },
  { key: 'talk', label: 'Выступление' },
  { key: 'slide', label: 'Слайд' },
  { key: 'type', label: 'Замечание' },
  { key: null, label: 'Значение' },
  { key: 'severity', label: 'Важность' },
  { key: null, label: 'Разобрано' },
]

interface JournalHeadProps {
  sort: SortState
  onSort: (key: SortKey) => void
}

export function JournalHead({ sort, onSort }: JournalHeadProps) {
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

const MemoJournalHead = memo(JournalHead)

interface RowData {
  remarks: Remark[]
  reviewed: ReadonlySet<string>
  onToggle: (id: string) => void
}

/** react-window передаёт сюда только видимые строки и их положение. */
function VirtualRow({ index, style, ariaAttributes, remarks, reviewed, onToggle }: RowComponentProps<RowData>) {
  const remark = remarks[index]
  if (!remark) return null
  const isReviewed = reviewed.has(remark.id)
  return (
    <div {...ariaAttributes} style={style} data-journal-row className={cn(styles.row, isReviewed && styles.reviewed)}>
      <MemoRemarkCells remark={remark} isReviewed={isReviewed} onToggle={onToggle} />
    </div>
  )
}

// Ключ строки — id записи, а не номер: после сортировки React узнаёт ту же строку на новом месте.
const rowKey = (index: number, { remarks }: RowData) => remarks[index]?.id ?? index

interface JournalTableProps extends JournalHeadProps, RowData {}

/** Оптимизированная версия: в DOM только видимые строки и небольшой запас сверху и снизу. */
export function JournalTable({ remarks, reviewed, sort, onSort, onToggle }: JournalTableProps) {
  return (
    <div className={styles.table}>
      <MemoJournalHead sort={sort} onSort={onSort} />
      <List
        role="list"
        aria-label="Замечания"
        className={styles.body}
        rowComponent={VirtualRow}
        rowCount={remarks.length}
        rowHeight={ROW_HEIGHT}
        rowKey={rowKey}
        rowProps={{ remarks, reviewed, onToggle }}
        overscanCount={6}
        defaultHeight={560}
      />
    </div>
  )
}
