import { useReducer, type ReactNode } from 'react'
import { boardFiltersReducer, emptyFilters, FiltersContext, FiltersDispatchContext } from '../model/boardFilters'

interface BoardFiltersProviderProps {
  initialTalkId: string
  children: ReactNode
}

/** Фильтры нужны только доске, поэтому провайдер стоит вокруг неё, а не вокруг всего приложения. */
export function BoardFiltersProvider({ initialTalkId, children }: BoardFiltersProviderProps) {
  const [filters, dispatch] = useReducer(boardFiltersReducer, { ...emptyFilters, talkId: initialTalkId })

  return (
    <FiltersDispatchContext value={dispatch}>
      <FiltersContext value={filters}>{children}</FiltersContext>
    </FiltersDispatchContext>
  )
}
