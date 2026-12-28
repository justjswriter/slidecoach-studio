import { combineReducers, configureStore, type UnknownAction } from '@reduxjs/toolkit'
import { rehearsalsSlice } from '@/features/analytics'
import { authSlice, sessionEnded } from '@/features/auth'
import { remarksSlice } from '@/features/journal'
import { notificationsSlice } from '@/features/notifications'
import { registrySlice } from '@/features/registry'
import { talksSlice } from '@/features/talks'
import { tasksSlice } from '@/features/tasks'
import { usersSlice } from '@/features/users'
import type { HttpClient } from '@/shared/api/httpClient'
import type { ThunkExtra } from '@/shared/store'
import { createEventListeners } from './eventListeners'

const appReducer = combineReducers({
  [authSlice.reducerPath]: authSlice.reducer,
  [talksSlice.reducerPath]: talksSlice.reducer,
  [tasksSlice.reducerPath]: tasksSlice.reducer,
  [rehearsalsSlice.reducerPath]: rehearsalsSlice.reducer,
  [remarksSlice.reducerPath]: remarksSlice.reducer,
  [notificationsSlice.reducerPath]: notificationsSlice.reducer,
  [registrySlice.reducerPath]: registrySlice.reducer,
  [usersSlice.reducerPath]: usersSlice.reducer,
})

export type RootState = ReturnType<typeof appReducer>

/** При выходе очищаем всё состояние, чтобы данные не достались следующему пользователю. */
function rootReducer(state: RootState | undefined, action: UnknownAction): RootState {
  return appReducer(sessionEnded.match(action) ? undefined : state, action)
}

/** HTTP-клиент передаётся снаружи: в тестах и в приложении он может быть разным. */
export function createAppStore(http: HttpClient) {
  const extraArgument: ThunkExtra = { http }
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument } }).prepend(createEventListeners().middleware),
  })
}

export type AppStore = ReturnType<typeof createAppStore>
