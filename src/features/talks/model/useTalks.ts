import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { fetchTalks, talksSlice } from './talksSlice'

const { selectAll, selectError, selectStatus } = talksSlice.selectors

/** Отдаёт выступления и загружает их при первом обращении. */
export function useTalks() {
  const dispatch = useAppDispatch()
  const status = useSelector(selectStatus)
  const error = useSelector(selectError)
  const talks = useSelector(selectAll)
  const reload = useCallback(() => void dispatch(fetchTalks()), [dispatch])

  useEffect(() => {
    if (status === 'idle') reload()
  }, [status, reload])

  return { talks, status, error, reload }
}
