import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '@/features/auth'
import { NotificationBell, Toaster } from '@/features/notifications'
import { useSettings } from '@/features/settings'
import { Button, Skeletons } from '@/shared/ui'
import styles from './AppLayout.module.css'

const links = [
  { to: '/', label: 'Аналитика' },
  { to: '/talks', label: 'Выступления' },
  { to: '/tasks', label: 'Задачи' },
  { to: '/journal', label: 'Журнал замечаний' },
  { to: '/settings', label: 'Профиль и настройки' },
]

export function AppLayout() {
  const { user, signOut } = useAuth()
  const { settings } = useSettings()

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <strong className={styles.brand}>SlideCoach Studio</strong>
        <nav aria-label="Основная навигация">
          {links.map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.footer}>
          <NotificationBell />
          <p>
            {user?.name}
            <small>{user?.role}</small>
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
    </div>
  )
}
