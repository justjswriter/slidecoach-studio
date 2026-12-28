import { useCallback } from 'react'
import { AsyncView, PageHeader } from '@/shared/ui'
import { useRegistry } from '../model/useRegistry'
import { useRegistryQuery } from '../model/useRegistryQuery'
import { Pager } from './Pager'
import { RegistryFilters } from './RegistryFilters'
import { RegistryTable } from './RegistryTable'
import styles from './registry.module.css'

export function RegistryContainer({ hrefOf }: { hrefOf: (talkId: string) => string }) {
  const { query, update } = useRegistryQuery()
  const { data, status, error, reload } = useRegistry(query)

  // Поиск заменяет запись в истории браузера, иначе «Назад» возвращал бы по одной букве.
  const handleSearch = useCallback((q: string) => update({ q }, { replace: true }), [update])

  return (
    <>
      <PageHeader title="Реестр докладов" description="Доклады, которые ждут решения о допуске или уже получили его." />
      <RegistryFilters query={query} departments={data?.departments ?? []} onSearch={handleSearch} onChange={update} />
      {/* Пока идёт новый запрос, прежние строки остаются на экране: таблица не мигает при вводе. */}
      <AsyncView status={status !== 'failed' && data ? 'succeeded' : status} error={error} onRetry={reload}>
        {data && (
          <div aria-busy={status === 'loading'} className={styles.results}>
            <p role="status" className={styles.total}>
              {status === 'loading' ? 'Ищем…' : `Найдено докладов: ${data.total}`}
            </p>
            {data.total === 0 ? (
              <p className={styles.empty}>Под эти условия не подходит ни один доклад.</p>
            ) : (
              <>
                <RegistryTable rows={data.items} query={query} hrefOf={hrefOf} onChange={update} />
                <Pager page={data.page} pageCount={data.pageCount} onChange={(page) => update({ page })} />
              </>
            )}
          </div>
        )}
      </AsyncView>
    </>
  )
}
