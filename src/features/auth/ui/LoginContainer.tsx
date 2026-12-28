import { useState } from 'react'
import { useAppDispatch } from '@/shared/store'
import { Button } from '@/shared/ui'
import { login } from '../model/authSlice'
import type { Credentials } from '../model/types'
import { useAuth } from '../model/useAuth'
import styles from './auth.module.css'
import { LoginForm } from './LoginForm'

export interface QuickAccount {
  label: string
  credentials: Credentials
}

export function LoginContainer({ quickAccounts }: { quickAccounts: QuickAccount[] }) {
  const dispatch = useAppDispatch()
  const { endReason } = useAuth()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(credentials: Credentials) {
    setIsPending(true)
    setError(null)
    const result = await dispatch(login(credentials))
    // После успешного входа страницу сменит маршрутизатор, здесь остаётся обработать только ошибку.
    if (login.rejected.match(result)) {
      setError(result.error.message ?? 'Не удалось войти')
      setIsPending(false)
    }
  }

  return (
    <>
      {endReason === 'expired' && !error && (
        <p role="status" className={styles.notice}>
          Сессия закончилась. Войдите снова, и откроется та же страница.
        </p>
      )}
      <LoginForm isPending={isPending} error={error} onSubmit={handleSubmit} />
      <div className={styles.quick} role="group" aria-label="Демо-вход по роли">
        <span>Демо-вход:</span>
        {quickAccounts.map(({ label, credentials }) => (
          <Button key={label} variant="secondary" disabled={isPending} onClick={() => handleSubmit(credentials)}>
            {label}
          </Button>
        ))}
      </div>
    </>
  )
}
