import { Provider } from 'react-redux'
import { RouterProvider, type RouterProviderProps } from 'react-router'
import { SettingsProvider } from '@/features/settings'
import type { AppStore } from './store'

interface AppProps {
  store: AppStore
  router: RouterProviderProps['router']
}

export function App({ store, router }: AppProps) {
  return (
    <Provider store={store}>
      <SettingsProvider>
        <RouterProvider router={router} />
      </SettingsProvider>
    </Provider>
  )
}
