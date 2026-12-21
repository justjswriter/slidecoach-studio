import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { fetchRemarks, remarksSlice } from './remarksSlice'

const { selectError, selectRemarks, selectStatus } = remarksSlice.selectors

/** Загружает журнал при открытии страницы. Если страницу закрыли раньше ответа, запрос отменяется. */
export function useRemarks() {
  const dispatch = useAppDispatch()
  const remarks = useSelector(selectRemarks)
  const status = useSelector(selectStatus)
  const error = useSelector(selectError)

  useEffect(() => {
    const request = dispatch(fetchRemarks())
    return () => request.abort()
  }, [dispatch])

  const reload = useCallback(() => void dispatch(fetchRemarks()), [dispatch])

  return { remarks, status, error, reload }
}
