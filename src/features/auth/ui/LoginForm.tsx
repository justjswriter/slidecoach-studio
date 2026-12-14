import type { SyntheticEvent } from 'react'
import { Button, TextField } from '@/shared/ui'
import type { Credentials } from '../model/types'
import styles from './auth.module.css'

interface LoginFormProps {
  isPending: boolean
  error: string | null
  onSubmit: (credentials: Credentials) => void
}

export function LoginForm({ isPending, error, onSubmit }: LoginFormProps) {
  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({ email: String(data.get('email')), password: String(data.get('password')) })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <TextField label="Электронная почта" name="email" type="email" autoComplete="username" required />
      <TextField label="Пароль" name="password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Входим…' : 'Войти'}
      </Button>
    </form>
  )
}
