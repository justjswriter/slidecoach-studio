import { Link } from 'react-router'
import { Button, PageHeader } from '@/shared/ui'

export function NotFound() {
  return (
    <>
      <PageHeader title="Страница не найдена" description="Проверьте адрес или вернитесь на главную." />
      <Link to="/">На главную</Link>
    </>
  )
}

/** Показывается, если страница упала с ошибкой или её код не загрузился (например, пропал интернет). */
export function RouteError() {
  return (
    <div role="alert">
      <PageHeader title="Страница не открылась" description="Проверьте подключение к интернету и обновите страницу." />
      <Button onClick={() => window.location.reload()}>Обновить</Button>
    </div>
  )
}
