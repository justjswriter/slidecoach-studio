import type { SyntheticEvent } from 'react'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { Button, SelectField, TextField, type SelectOption } from '@/shared/ui'
import { priorityLabels, taskPriorities, type NewTask, type TaskPriority } from '../model/types'
import styles from './tasks.module.css'

interface TaskFormProps {
  talkOptions: SelectOption[]
  defaultTalkId: string
  error: string | null
  onSubmit: (task: NewTask) => void
}

export function TaskForm({ talkOptions, defaultTalkId, error, onSubmit }: TaskFormProps) {
  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({
      title: String(data.get('title')).trim(),
      talkId: String(data.get('talkId')),
      priority: String(data.get('priority')) as TaskPriority,
      dueDate: String(data.get('dueDate')),
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <TextField label="Что нужно сделать" name="title" required maxLength={120} />
      <SelectField label="Выступление" name="talkId" options={talkOptions} defaultValue={defaultTalkId || undefined} required />
      <div className={styles.row}>
        <SelectField
          label="Приоритет"
          name="priority"
          options={taskPriorities.map((value) => ({ value, label: priorityLabels[value] }))}
          defaultValue="medium"
        />
        <TextField label="Срок" name="dueDate" type="date" required defaultValue={toIsoDate(addDays(new Date(), 3))} />
      </div>
      {error && <p role="alert">{error}</p>}
      <Button type="submit">Добавить задачу</Button>
    </form>
  )
}
