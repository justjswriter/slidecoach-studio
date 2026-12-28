import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { parseRegistryQuery, toSearchParams, type RegistryQuery } from './registryQuery'

/** Фильтры живут в адресе: их можно сохранить в закладки, переслать и вернуть кнопкой «Назад». */
export function useRegistryQuery() {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseRegistryQuery(params), [params])

  /** Любое изменение фильтра возвращает на первую страницу, если страница не указана явно. */
  const update = useCallback(
    (patch: Partial<RegistryQuery>, { replace = false } = {}) =>
      setParams((current) => toSearchParams({ ...parseRegistryQuery(current), page: 1, ...patch }), {
        replace,
        preventScrollReset: true,
      }),
    [setParams],
  )

  return { query, update }
}
