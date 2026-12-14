import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { fetchTasks, tasksSlice } from './tasksSlice'

const { selectAll, selectError, selectStatus } = tasksSlice.selectors

/** Отдаёт задачи и загружает их при первом обращении. */
export function useTasks() {
  const dispatch = useAppDispatch()
  const status = useSelector(selectStatus)
  const error = useSelector(selectError)
  const tasks = useSelector(selectAll)
  const reload = useCallback(() => void dispatch(fetchTasks()), [dispatch])

  useEffect(() => {
    if (status === 'idle') reload()
  }, [status, reload])

  return { tasks, status, error, reload }
}
