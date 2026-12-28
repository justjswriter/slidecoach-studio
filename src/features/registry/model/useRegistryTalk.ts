import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useOutletContext } from 'react-router'
import { useAppDispatch } from '@/shared/store'
import { fetchRegistryTalk, registrySlice } from './registrySlice'
import type { RegistryTalk } from './types'

/** Загружает доклад по id из адреса. Данные другого доклада наружу не отдаёт даже на один кадр. */
export function useRegistryTalk(id: string) {
  const dispatch = useAppDispatch()
  const details = useSelector(registrySlice.selectors.selectDetails)
  const isCurrent = details.requestedId === id

  useEffect(() => {
    const request = dispatch(fetchRegistryTalk(id))
    return () => request.abort()
  }, [dispatch, id])

  const reload = useCallback(() => void dispatch(fetchRegistryTalk(id)), [dispatch, id])

  return {
    talk: isCurrent ? details.talk : null,
    status: isCurrent ? details.status : 'loading',
    error: isCurrent ? details.error : null,
    errorCode: isCurrent ? details.errorCode : null,
    reload,
  } as const
}

/** Вкладки доклада получают его от общего макета и сами ничего не загружают. */
export const useCurrentTalk = () => useOutletContext<RegistryTalk>()
