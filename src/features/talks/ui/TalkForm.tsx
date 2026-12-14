import type { SyntheticEvent } from 'react'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { Button, TextField } from '@/shared/ui'
import type { NewTalk } from '../model/types'
import styles from './talks.module.css'

interface TalkFormProps {
  error: string | null
  onSubmit: (talk: NewTalk) => void
}

export function TalkForm({ error, onSubmit }: TalkFormProps) {
  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({
      title: String(data.get('title')).trim(),
      event: String(data.get('event')).trim(),
      date: String(data.get('date')),
      targetMinutes: Number(data.get('targetMinutes')),
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <TextField label="Название" name="title" required maxLength={120} />
      <TextField label="Где выступаете" name="event" required maxLength={120} />
      <div className={styles.row}>
        <TextField
          label="Дата"
          name="date"
          type="date"
          required
          defaultValue={toIsoDate(addDays(new Date(), 14))}
        />
        <TextField label="Регламент, минут" name="targetMinutes" type="number" min={1} max={120} required defaultValue={7} />
      </div>
      {error && <p role="alert">{error}</p>}
      <Button type="submit">Добавить выступление</Button>
    </form>
  )
}
