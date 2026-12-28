import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { createApp } from '@/app/createApp'
import { routes } from '@/app/routes'
import { demoUserIds, tokenOf } from '@/mocks/db'
import type { Role } from '@/shared/access'
import { tokenStorage } from '@/shared/api/tokenStorage'

/** Запускает всё приложение с mock-сервером. role — под кем вошли, null — гость. */
export function renderApp(path: string, role: Role | null) {
  if (role) tokenStorage.set(tokenOf(demoUserIds[role]))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const { unmount } = render(<App store={createApp()} router={router} />)
  return {
    user: userEvent.setup(),
    router,
    unmount,
    address: () => router.state.location.pathname + router.state.location.search,
  }
}
