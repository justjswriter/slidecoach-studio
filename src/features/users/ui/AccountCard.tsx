import { useState } from 'react'
import { roleLabels, roles, type Role } from '@/shared/access'
import { useAppDispatch } from '@/shared/store'
import { Button, SelectField } from '@/shared/ui'
import { changeRole } from '../model/usersSlice'
import { useUsers } from '../model/useUsers'
import styles from './users.module.css'

const roleOptions = roles.map((value) => ({ value, label: roleLabels[value] }))

interface AccountCardProps {
  userId: string
  currentUserId: string | undefined
}

export function AccountCard({ userId, currentUserId }: AccountCardProps) {
  const dispatch = useAppDispatch()
  const { users } = useUsers()
  const user = users.find((item) => item.id === userId)
  const [draft, setDraft] = useState<Role | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) return <p className={styles.panel}>Такого пользователя нет.</p>

  const role = draft ?? user.role
  const isSelf = user.id === currentUserId

  async function handleSave() {
    setIsPending(true)
    setError(null)
    const result = await dispatch(changeRole({ id: userId, role }))
    setIsPending(false)
    if (changeRole.fulfilled.match(result)) setDraft(null)
    else setError(result.error.message ?? 'Не удалось изменить роль')
  }

  return (
    <section className={styles.panel} aria-label={`Карточка: ${user.name}`}>
      <h2>{user.name}</h2>
      <p>
        {user.position}, {user.department}
        <br />
        {user.email}
      </p>
      <SelectField
        label="Роль в системе"
        options={roleOptions}
        value={role}
        disabled={isSelf || isPending}
        onChange={(event) => setDraft(event.target.value as Role)}
      />
      {isSelf && <p className={styles.hint}>Собственную роль изменить нельзя, чтобы система не осталась без администратора.</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button disabled={isSelf || isPending || role === user.role} onClick={handleSave}>
        {isPending ? 'Сохраняем…' : 'Сохранить роль'}
      </Button>
    </section>
  )
}
