import { useState } from 'react'
import { AsyncView } from '@/shared/ui'
import { cn } from '@/shared/lib/cn'
import { filterRemarks, sortRemarksBaseline, summarize } from '../model/remarksTable'
import type { RemarkType, SortKey, SortState } from '../model/types'
import { useRemarks } from '../model/useRemarks'
import { journalHeader, nextSort, toggleIn } from './JournalContainer'
import { JournalStats } from './JournalStats'
import { JournalHead } from './JournalTable'
import { JournalToolbar } from './JournalToolbar'
import { RemarkCells } from './RemarkCells'
import styles from './journal.module.css'

/**
 * Исходная версия журнала (тег a2-baseline) для сравнения на защите.
 * Нет useMemo, useCallback и React.memo, в DOM попадают все 5 000 строк.
 */
export function BaselineJournalContainer() {
  const { remarks, status, error, reload } = useRemarks()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<RemarkType | ''>('')
  const [sort, setSort] = useState<SortState>({ key: 'date', direction: 'desc' })
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(() => new Set())

  // Фильтрация, сортировка и сводка выполняются при каждом рендере.
  const visible = sortRemarksBaseline(filterRemarks(remarks, { query, type }), sort)
  const summary = summarize(visible, reviewed)

  function toggleReviewed(id: string) {
    setReviewed((current) => toggleIn(current, id))
  }

  function changeSort(key: SortKey) {
    setSort((current) => nextSort(current, key))
  }

  return (
    <>
      {journalHeader}
      <AsyncView status={status} error={error} onRetry={reload}>
        <JournalToolbar query={query} type={type} onQueryChange={setQuery} onTypeChange={setType} />
        <JournalStats summary={summary} />
        <div className={styles.table}>
          <JournalHead sort={sort} onSort={changeSort} />
          <div role="list" aria-label="Замечания" className={styles.body}>
            {visible.map((remark) => (
              <div
                key={remark.id}
                role="listitem"
                data-journal-row
                className={cn(styles.row, reviewed.has(remark.id) && styles.reviewed)}
              >
                <RemarkCells remark={remark} isReviewed={reviewed.has(remark.id)} onToggle={toggleReviewed} />
              </div>
            ))}
          </div>
        </div>
      </AsyncView>
    </>
  )
}
