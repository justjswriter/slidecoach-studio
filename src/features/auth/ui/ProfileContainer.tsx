import { useState, type SyntheticEvent } from 'react'
import { roleLabels } from '@/shared/access'
import { useAppDispatch } from '@/shared/store'
import { Button, TextField } from '@/shared/ui'
import { updateProfile } from '../model/authSlice'
import { useAuth } from '../model/useAuth'
import styles from './auth.module.css'

export function ProfileContainer() {
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const [isPending, setIsPending] = useState(false)

  if (!user) return null

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setIsPending(true)
    await dispatch(updateProfile({ name: String(data.get('name')).trim(), position: String(data.get('position')).trim() }))
    setIsPending(false)
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <TextField label="Имя" name="name" defaultValue={user.name} required />
      <TextField label="Должность или статус" name="position" defaultValue={user.position} required />
      <TextField label="Электронная почта" value={user.email} disabled />
      <TextField label="Роль в системе (меняет администратор)" value={roleLabels[user.role]} disabled />
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Сохраняем…' : 'Сохранить профиль'}
      </Button>
    </form>
  )
}
