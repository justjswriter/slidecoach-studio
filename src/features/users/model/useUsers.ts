import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { fetchUsers, usersSlice } from './usersSlice'

const { selectAll, selectError, selectStatus } = usersSlice.selectors

/** Отдаёт пользователей и загружает их при первом обращении. */
export function useUsers() {
  const dispatch = useAppDispatch()
  const status = useSelector(selectStatus)
  const error = useSelector(selectError)
  const users = useSelector(selectAll)
  const reload = useCallback(() => void dispatch(fetchUsers()), [dispatch])

  useEffect(() => {
    if (status === 'idle') reload()
  }, [status, reload])

  return { users, status, error, reload }
}
