import { useState } from 'react'
import { AsyncView, PageHeader } from '@/shared/ui'
import { filterRemarks, sortRemarks, summarize } from '../model/remarksTable'
import type { RemarkType, SortKey, SortState } from '../model/types'
import { useRemarks } from '../model/useRemarks'
import { JournalStats } from './JournalStats'
import { JournalTable } from './JournalTable'
import { JournalToolbar } from './JournalToolbar'

export function JournalContainer() {
  const { remarks, status, error, reload } = useRemarks()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<RemarkType | ''>('')
  const [sort, setSort] = useState<SortState>({ key: 'date', direction: 'desc' })
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(() => new Set())

  // Фильтрация, сортировка и сводка выполняются при каждом рендере.
  const visible = sortRemarks(filterRemarks(remarks, { query, type }), sort)
  const summary = summarize(visible, reviewed)

  function toggleReviewed(id: string) {
    setReviewed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function changeSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'date' || key === 'severity' ? 'desc' : 'asc' },
    )
  }

  return (
    <>
      <PageHeader
        title="Журнал замечаний"
        description="Все замечания системы по всем репетициям. Данные вымышленные, их отдаёт учебный mock API."
      />
      <AsyncView status={status} error={error} onRetry={reload}>
        <JournalToolbar query={query} type={type} onQueryChange={setQuery} onTypeChange={setType} />
        <JournalStats summary={summary} />
        <JournalTable remarks={visible} reviewed={reviewed} sort={sort} onSort={changeSort} onToggle={toggleReviewed} />
      </AsyncView>
    </>
  )
}
