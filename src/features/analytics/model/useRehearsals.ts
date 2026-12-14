import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { fetchRehearsals, rehearsalsSlice } from './rehearsalsSlice'

const { selectError, selectRehearsals, selectStatus } = rehearsalsSlice.selectors

/** Загружает репетиции выбранного выступления. При смене выбора прошлый запрос отменяется. */
export function useRehearsals(talkId: string) {
  const dispatch = useAppDispatch()
  const rehearsals = useSelector(selectRehearsals)
  const status = useSelector(selectStatus)
  const error = useSelector(selectError)

  useEffect(() => {
    const request = dispatch(fetchRehearsals(talkId))
    return () => request.abort()
  }, [dispatch, talkId])

  const reload = useCallback(() => void dispatch(fetchRehearsals(talkId)), [dispatch, talkId])

  return { rehearsals, status, error, reload }
}
