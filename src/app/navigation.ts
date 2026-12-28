import type { Permission } from '@/shared/access'

interface NavigationLink {
  to: string
  label: string
  permission: Permission | null
}

/** Меню показывает только разделы, на которые у роли есть право. */
export const navigation: NavigationLink[] = [
  { to: '/dashboard', label: 'Аналитика', permission: 'workspace:use' },
  { to: '/coach', label: 'Репетиция с системой', permission: 'workspace:use' },
  { to: '/talks', label: 'Выступления', permission: 'workspace:use' },
  { to: '/tasks', label: 'Задачи', permission: 'workspace:use' },
  { to: '/journal', label: 'Журнал замечаний', permission: 'workspace:use' },
  { to: '/users', label: 'Пользователи и роли', permission: 'users:manage' },
  { to: '/registry', label: 'Реестр докладов', permission: 'registry:read' },
  { to: '/settings', label: 'Профиль и настройки', permission: null },
]
