import { useCallback } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { authSlice, logout } from './authSlice'

export function useAuth() {
  const dispatch = useAppDispatch()
  const session = useSelector(authSlice.selectors.selectSession)
  const user = useSelector(authSlice.selectors.selectUser)
  const signOut = useCallback(() => dispatch(logout()), [dispatch])

  return { session, user, signOut }
}
