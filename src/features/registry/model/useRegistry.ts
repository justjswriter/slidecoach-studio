import { useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { queryKeyOf, type RegistryQuery } from './registryQuery'
import { fetchRegistry, registrySlice } from './registrySlice'

/** Загружает страницу реестра для текущего адреса. При смене адреса прежний запрос отменяется. */
export function useRegistry(query: RegistryQuery) {
  const dispatch = useAppDispatch()
  const { data, status, error } = useSelector(registrySlice.selectors.selectList)
  const key = queryKeyOf(query)

  useEffect(() => {
    const request = dispatch(fetchRegistry({ key }))
    return () => request.abort()
  }, [dispatch, key])

  const reload = useCallback(() => void dispatch(fetchRegistry({ key, force: true })), [dispatch, key])

  return { data, status, error, reload }
}
