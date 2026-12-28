import type { RegistryPage } from '@/features/registry'
import type { Role } from '@/shared/access'
import { demoUserIds, mockDb, tokenOf } from './db'

/** Запросы мимо интерфейса: так действовал бы человек, который обошёл меню и защищённые маршруты. */
const call = (role: Role | null, method: string, path: string, body?: unknown) =>
  fetch(`http://localhost/api${path}`, {
    method,
    headers: role ? { Authorization: `Bearer ${tokenOf(demoUserIds[role])}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const approve = { decision: 'approved', comment: '' }

describe('сервер проверяет права сам', () => {
  it.each<[Role | null, string, string, unknown, number]>([
    [null, 'GET', '/registry', undefined, 401],
    ['user', 'GET', '/users', undefined, 403],
    ['user', 'PATCH', '/users/u1', { role: 'admin' }, 403],
    ['user', 'POST', '/registry/d1/review', approve, 403],
    ['user', 'GET', '/registry/d10', undefined, 403],
    ['manager', 'GET', '/users', undefined, 403],
    ['manager', 'GET', '/tasks', undefined, 403],
    ['manager', 'POST', '/registry/d1/review', approve, 200],
    ['admin', 'POST', '/registry/d1/review', approve, 403],
    ['admin', 'PATCH', '/users/u3', { role: 'user' }, 409],
    ['admin', 'PATCH', '/users/u4', { role: 'manager' }, 200],
    ['admin', 'PATCH', '/users/u4', { role: 'root' }, 400],
  ])('%s %s %s → %#', async (role, method, path, body, status) => {
    expect((await call(role, method, path, body)).status).toBe(status)
  })

  it('роль нельзя повысить через сохранение профиля', async () => {
    await call('user', 'PATCH', '/auth/me', { name: 'Айдана', position: 'Магистрант', role: 'admin' })
    expect(mockDb.read().users.find((user) => user.id === demoUserIds.user)?.role).toBe('user')
  })

  it('руководитель видит только свою кафедру, администратор — все', async () => {
    const manager = (await (await call('manager', 'GET', '/registry')).json()) as RegistryPage
    const admin = (await (await call('admin', 'GET', '/registry')).json()) as RegistryPage
    expect(manager.departments).toEqual(['Программная инженерия'])
    expect(admin.departments).toEqual(['Анализ данных', 'Программная инженерия'])
    expect(admin.total).toBe(60)
    expect(manager.total).toBeLessThan(admin.total)
  })
})
