import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { App } from '@/app/App'
import { createApp } from '@/app/createApp'
import { routes } from '@/app/routes'
import '@/shared/styles/global.css'

async function bootstrap() {
  // Настоящего сервера в учебной работе нет: запросы fetch перехватывает Mock Service Worker.
  const { worker } = await import('@/mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })

  const store = createApp()
  const router = createBrowserRouter(routes)

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App store={store} router={router} />
    </StrictMode>,
  )
}

void bootstrap()
