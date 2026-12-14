import { createContext, useContext, type Dispatch } from 'react'
import type { Task, TaskPriority } from './types'

export interface BoardFilters {
  search: string
  talkId: string
  priority: TaskPriority | ''
}

export type BoardFiltersAction =
  | { type: 'changed'; patch: Partial<BoardFilters> }
  | { type: 'reset' }

export const emptyFilters: BoardFilters = { search: '', talkId: '', priority: '' }

export function boardFiltersReducer(state: BoardFilters, action: BoardFiltersAction): BoardFilters {
  switch (action.type) {
    case 'changed':
      return { ...state, ...action.patch }
    case 'reset':
      return emptyFilters
  }
}

export function filterTasks(tasks: Task[], { search, talkId, priority }: BoardFilters): Task[] {
  const query = search.trim().toLowerCase()
  return tasks.filter(
    (task) =>
      (!talkId || task.talkId === talkId) &&
      (!priority || task.priority === priority) &&
      (!query || task.title.toLowerCase().includes(query)),
  )
}

// Два контекста вместо одного: компонент, которому нужен только dispatch, не будет перерисовываться при вводе.
export const FiltersContext = createContext<BoardFilters | null>(null)
export const FiltersDispatchContext = createContext<Dispatch<BoardFiltersAction> | null>(null)

export function useBoardFilters(): BoardFilters {
  const filters = useContext(FiltersContext)
  if (!filters) throw new Error('useBoardFilters работает только внутри BoardFiltersProvider')
  return filters
}

export function useBoardFiltersDispatch(): Dispatch<BoardFiltersAction> {
  const dispatch = useContext(FiltersDispatchContext)
  if (!dispatch) throw new Error('useBoardFiltersDispatch работает только внутри BoardFiltersProvider')
  return dispatch
}
