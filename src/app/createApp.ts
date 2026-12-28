import { refreshUser, restoreSession, sessionEnded } from '@/features/auth'
import { createHttpClient } from '@/shared/api/httpClient'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { createAppStore, type AppStore } from './store'

/** Composition root: единственное место, где создаются и соединяются зависимости приложения. */
export function createApp(): AppStore {
  const http = createHttpClient({
    baseUrl: '/api',
    getToken: tokenStorage.get,
    onUnauthorized: () => {
      tokenStorage.clear()
      store.dispatch(sessionEnded('expired'))
    },
    // Роль могли изменить во время работы: перечитываем профиль, и меню приходит в соответствие с правами.
    onForbidden: () => void store.dispatch(refreshUser()),
  })
  const store = createAppStore(http)
  void store.dispatch(restoreSession())
  return store
}
