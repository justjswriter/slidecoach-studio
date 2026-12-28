import { useCallback } from 'react'
import { useSelector } from 'react-redux'
import { hasPermission, type Permission } from '@/shared/access'
import { useAppDispatch } from '@/shared/store'
import { authSlice, logout } from './authSlice'

export function useAuth() {
  const dispatch = useAppDispatch()
  const session = useSelector(authSlice.selectors.selectSession)
  const user = useSelector(authSlice.selectors.selectUser)
  const endReason = useSelector(authSlice.selectors.selectEndReason)
  const signOut = useCallback(() => dispatch(logout()), [dispatch])

  const role = user?.role
  const can = useCallback((permission: Permission) => hasPermission(role, permission), [role])

  return { session, user, endReason, signOut, can }
}
