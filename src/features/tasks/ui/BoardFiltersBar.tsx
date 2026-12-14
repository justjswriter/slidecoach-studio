import { Button, SelectField, TextField, type SelectOption } from '@/shared/ui'
import { useBoardFilters, useBoardFiltersDispatch } from '../model/boardFilters'
import { priorityLabels, taskPriorities, type TaskPriority } from '../model/types'
import styles from './tasks.module.css'

const priorityOptions = [
  { value: '', label: 'Любой' },
  ...taskPriorities.map((value) => ({ value, label: priorityLabels[value] })),
]

export function BoardFiltersBar({ talkOptions }: { talkOptions: SelectOption[] }) {
  const filters = useBoardFilters()
  const dispatch = useBoardFiltersDispatch()

  return (
    <div className={styles.filters}>
      <TextField
        label="Поиск"
        type="search"
        placeholder="Название задачи"
        value={filters.search}
        onChange={(event) => dispatch({ type: 'changed', patch: { search: event.target.value } })}
      />
      <SelectField
        label="Выступление"
        options={[{ value: '', label: 'Все выступления' }, ...talkOptions]}
        value={filters.talkId}
        onChange={(event) => dispatch({ type: 'changed', patch: { talkId: event.target.value } })}
      />
      <SelectField
        label="Приоритет"
        options={priorityOptions}
        value={filters.priority}
        onChange={(event) =>
          dispatch({ type: 'changed', patch: { priority: event.target.value as TaskPriority | '' } })
        }
      />
      <Button variant="secondary" onClick={() => dispatch({ type: 'reset' })}>
        Сбросить
      </Button>
    </div>
  )
}
