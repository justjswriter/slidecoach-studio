import { Link, useLocation } from 'react-router'
import { formatDate } from '@/shared/lib/dates'
import type { RegistryQuery, RegistrySort } from '../model/registryQuery'
import type { RegistryRow } from '../model/types'
import styles from './registry.module.css'
import { StatusBadge } from './StatusBadge'

interface RegistryTableProps {
  rows: RegistryRow[]
  query: RegistryQuery
  hrefOf: (talkId: string) => string
  onChange: (patch: Partial<RegistryQuery>) => void
}

export function RegistryTable({ rows, query, hrefOf, onChange }: RegistryTableProps) {
  // Карточка запоминает, с какими фильтрами её открыли, и ссылка «К реестру» вернёт тот же список.
  const { search } = useLocation()

  function sortableHeader(sort: RegistrySort, label: string) {
    const isActive = query.sort === sort
    const nextDir = isActive && query.dir === 'asc' ? 'desc' : 'asc'
    return (
      <th scope="col" aria-sort={isActive ? (query.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
        <button type="button" onClick={() => onChange({ sort, dir: nextDir })}>
          {label} <span aria-hidden="true">{isActive ? (query.dir === 'asc' ? '↑' : '↓') : ''}</span>
        </button>
      </th>
    )
  }

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {sortableHeader('title', 'Доклад')}
            {sortableHeader('speaker', 'Докладчик')}
            <th scope="col">Кафедра</th>
            {sortableHeader('date', 'Дата')}
            <th scope="col">Статус</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((talk) => (
            <tr key={talk.id}>
              <td>
                <Link to={hrefOf(talk.id)} state={{ registrySearch: search }}>
                  {talk.title}
                </Link>
              </td>
              <td>{talk.speakerName}</td>
              <td>{talk.department}</td>
              <td className={styles.nowrap}>{formatDate(talk.date)}</td>
              <td>
                <StatusBadge status={talk.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
