import { Suspense } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useAuth } from '@/features/auth'
import { NotificationBell, Toaster } from '@/features/notifications'
import { useSettings } from '@/features/settings'
import { roleLabels } from '@/shared/access'
import { Button, Skeletons } from '@/shared/ui'
import styles from './AppLayout.module.css'
import { navigation } from './navigation'

export function AppLayout() {
  const { user, signOut, can } = useAuth()
  const { settings } = useSettings()

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <strong className={styles.brand}>SlideCoach Studio</strong>
        <nav aria-label="Основная навигация">
          {navigation
            .filter(({ permission }) => !permission || can(permission))
            .map(({ to, label }) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
        </nav>
        <div className={styles.footer}>
          <NotificationBell />
          <p>
            {user?.name}
            <small>{user && roleLabels[user.role]}</small>
          </p>
          <Button variant="secondary" onClick={signOut}>
            Выйти
          </Button>
        </div>
      </aside>
      <main className={styles.content}>
        {/* Пока загружается код страницы, меню остаётся на месте, а вместо страницы видна заглушка. */}
        <Suspense fallback={<Skeletons />}>
          <Outlet />
        </Suspense>
      </main>
      {settings.showToasts && <Toaster />}
      {/* При возврате «Назад» список открывается на том же месте прокрутки. */}
      <ScrollRestoration />
    </div>
  )
}
