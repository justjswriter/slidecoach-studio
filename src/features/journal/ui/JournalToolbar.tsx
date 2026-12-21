import { memo } from 'react'
import { SelectField, TextField } from '@/shared/ui'
import { remarkLabels, remarkTypes, type RemarkType } from '../model/types'
import styles from './journal.module.css'

interface JournalToolbarProps {
  query: string
  type: RemarkType | ''
  onQueryChange: (query: string) => void
  onTypeChange: (type: RemarkType | '') => void
}

const typeOptions = [
  { value: '', label: 'Все замечания' },
  ...remarkTypes.map((type) => ({ value: type, label: remarkLabels[type] })),
]

export function JournalToolbar({ query, type, onQueryChange, onTypeChange }: JournalToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <TextField
        label="Поиск по выступлению или замечанию"
        type="search"
        value={query}
        placeholder="Например, предзащита"
        onChange={(event) => onQueryChange(event.target.value)}
      />
      <SelectField
        label="Тип замечания"
        value={type}
        options={typeOptions}
        onChange={(event) => onTypeChange(event.target.value as RemarkType | '')}
      />
    </div>
  )
}

/** Обработчики приходят стабильными, поэтому панель не перерисовывается при отметках и сортировке. */
export const MemoJournalToolbar = memo(JournalToolbar)
