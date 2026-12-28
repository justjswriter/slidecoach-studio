import { Suspense } from 'react'
import { Link, Navigate, Outlet, useLocation, useOutletContext, type Location } from 'react-router'
import { useAuth } from '@/features/auth'
import { permissionLabels, roleLabels, type Permission } from '@/shared/access'
import { PageHeader, Skeletons } from '@/shared/ui'

/** Пускает только вошедших. Гостя отправляет на вход и запоминает, куда он шёл, вместе с фильтрами из адреса. */
export function RequireAuth() {
  const { session, endReason } = useAuth()
  const location = useLocation()

  if (session === 'checking') return <Skeletons />
  if (session === 'guest') {
    // После кнопки «Выйти» адрес не запоминаем: следующим может войти другой человек.
    return <Navigate to="/login" replace state={endReason === 'signedOut' ? null : { from: location }} />
  }
  return <Outlet />
}

/** Вход и заявка доступны только гостю. После входа возвращает туда, куда человек шёл. */
export function GuestOnly() {
  const { session } = useAuth()
  const { state } = useLocation() as { state: { from?: Partial<Location> } | null }

  if (session === 'checking') return null
  if (session === 'authenticated') return <Navigate to={state?.from ?? '/'} replace />
  return (
    <Suspense fallback={<Skeletons />}>
      <Outlet />
    </Suspense>
  )
}

/**
 * Пускает только с нужным правом. Вложенный маршрут без права не создаётся,
 * поэтому браузер не скачивает ни его код, ни его данные.
 */
export function RequirePermission({ permission }: { permission: Permission }) {
  const { can } = useAuth()
  const context: unknown = useOutletContext()
  return can(permission) ? <Outlet context={context} /> : <Forbidden permission={permission} />
}

function Forbidden({ permission }: { permission: Permission }) {
  const { user } = useAuth()
  return (
    <div role="alert">
      <PageHeader
        title="Нет доступа"
        description={`Нужно право «${permissionLabels[permission]}». Ваша роль: ${user ? roleLabels[user.role] : 'гость'}.`}
      />
      <Link to="/">На главную</Link>
    </div>
  )
}
