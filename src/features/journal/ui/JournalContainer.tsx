import { useCallback, useMemo, useState } from 'react'
import { AsyncView, PageHeader } from '@/shared/ui'
import { filterRemarks, sortRemarks, summarize } from '../model/remarksTable'
import type { RemarkType, SortKey, SortState } from '../model/types'
import { useRemarks } from '../model/useRemarks'
import { MemoJournalStats } from './JournalStats'
import { JournalTable } from './JournalTable'
import { MemoJournalToolbar } from './JournalToolbar'

export const journalHeader = (
  <PageHeader
    title="Журнал замечаний"
    description="Все замечания системы по всем репетициям. Данные вымышленные, их отдаёт учебный mock API."
  />
)

export function toggleIn(current: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(current)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  return { key, direction: key === 'date' || key === 'severity' ? 'desc' : 'asc' }
}

export function JournalContainer() {
  const { remarks, status, error, reload } = useRemarks()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<RemarkType | ''>('')
  const [sort, setSort] = useState<SortState>({ key: 'date', direction: 'desc' })
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(() => new Set())

  // Сортировка — самая дорогая операция, она повторяется только при смене данных или порядка.
  // Фильтр не меняет порядок, поэтому при вводе в поиск пересчитывается только он.
  const sorted = useMemo(() => sortRemarks(remarks, sort), [remarks, sort])
  const visible = useMemo(() => filterRemarks(sorted, { query, type }), [sorted, query, type])
  const summary = useMemo(() => summarize(visible, reviewed), [visible, reviewed])

  // Одна и та же функция при каждом рендере: memo-компоненты строк и панели не видят «новых» пропсов.
  const toggleReviewed = useCallback((id: string) => setReviewed((current) => toggleIn(current, id)), [])
  const changeSort = useCallback((key: SortKey) => setSort((current) => nextSort(current, key)), [])

  return (
    <>
      {journalHeader}
      <AsyncView status={status} error={error} onRetry={reload}>
        <MemoJournalToolbar query={query} type={type} onQueryChange={setQuery} onTypeChange={setType} />
        <MemoJournalStats summary={summary} />
        <JournalTable remarks={visible} reviewed={reviewed} sort={sort} onSort={changeSort} onToggle={toggleReviewed} />
      </AsyncView>
    </>
  )
}
