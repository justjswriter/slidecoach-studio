export const roles = ['user', 'manager', 'admin'] as const
export type Role = (typeof roles)[number]

export const permissions = ['workspace:use', 'registry:read', 'registry:review', 'users:manage'] as const
export type Permission = (typeof permissions)[number]

export const roleLabels: Record<Role, string> = {
  user: 'Докладчик',
  manager: 'Руководитель',
  admin: 'Администратор',
}

export const permissionLabels: Record<Permission, string> = {
  'workspace:use': 'Личная подготовка: репетиции, аналитика, выступления, задачи, журнал',
  'registry:read': 'Реестр докладов: просмотр',
  'registry:review': 'Реестр докладов: решение о допуске',
  'users:manage': 'Пользователи: просмотр и смена ролей',
}

/**
 * Единственное место, где роли сопоставлены с правами: таблицу читают и интерфейс, и mock-сервер.
 * Компоненты спрашивают право («может ли решать о допуске»), а не роль, поэтому новую роль достаточно добавить сюда.
 * Роли не вложены друг в друга: администратор управляет доступом, но не принимает решения за руководителя.
 */
export const rolePermissions: Record<Role, readonly Permission[]> = {
  user: ['workspace:use', 'registry:read'],
  manager: ['registry:read', 'registry:review'],
  admin: ['registry:read', 'users:manage'],
}

export const hasPermission = (role: Role | undefined, permission: Permission) =>
  role !== undefined && rolePermissions[role].includes(permission)
