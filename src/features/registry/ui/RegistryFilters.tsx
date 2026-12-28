import { useDebouncedCommit } from '@/shared/hooks'
import { Button, SelectField, TextField } from '@/shared/ui'
import { defaultQuery, type RegistryQuery } from '../model/registryQuery'
import { reviewStatuses, statusLabels, type ReviewStatus } from '../model/types'
import styles from './registry.module.css'

const statusOptions = [
  { value: '', label: 'Любой' },
  ...reviewStatuses.map((value) => ({ value, label: statusLabels[value] })),
]

interface RegistryFiltersProps {
  query: RegistryQuery
  departments: string[]
  onSearch: (q: string) => void
  onChange: (patch: Partial<RegistryQuery>) => void
}

export function RegistryFilters({ query, departments, onSearch, onChange }: RegistryFiltersProps) {
  const [search, setSearch] = useDebouncedCommit(query.q, onSearch)
  // Фильтр по кафедре нужен только тому, кто видит больше одной. Значение из адреса показываем всегда.
  const units = query.department && !departments.includes(query.department) ? [query.department, ...departments] : departments

  return (
    <div className={styles.filters}>
      <TextField
        label="Поиск"
        type="search"
        placeholder="Название или докладчик"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <SelectField
        label="Статус"
        options={statusOptions}
        value={query.status}
        onChange={(event) => onChange({ status: event.target.value as ReviewStatus | '' })}
      />
      {units.length > 1 && (
        <SelectField
          label="Кафедра"
          options={[{ value: '', label: 'Все кафедры' }, ...units.map((unit) => ({ value: unit, label: unit }))]}
          value={query.department}
          onChange={(event) => onChange({ department: event.target.value })}
        />
      )}
      <Button
        variant="secondary"
        onClick={() => {
          setSearch('')
          onChange(defaultQuery)
        }}
      >
        Сбросить
      </Button>
    </div>
  )
}
