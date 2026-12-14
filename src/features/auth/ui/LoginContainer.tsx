import { useState } from 'react'
import { useAppDispatch } from '@/shared/store'
import { login } from '../model/authSlice'
import type { Credentials } from '../model/types'
import { LoginForm } from './LoginForm'

export function LoginContainer() {
  const dispatch = useAppDispatch()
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

  return <LoginForm isPending={isPending} error={error} onSubmit={handleSubmit} />
}
