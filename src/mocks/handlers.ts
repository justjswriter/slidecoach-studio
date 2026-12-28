import { delay, http, HttpResponse } from 'msw'
import type { Talk } from '@/features/talks'
import type { Task } from '@/features/tasks'
import { roles, type Role } from '@/shared/access'
import { demoPassword } from '@/shared/config/demoAccounts'
import { applicationHandlers } from './applicationHandlers'
import { demoUserIds, hashPassword, mockDb, tokenOf, workspaceOf } from './db'
import { registryHandlers } from './registryHandlers'
import { getRemarks } from './remarks'
import { failure, secured } from './secured'

const authHandlers = [
  http.post('*/api/auth/login', async ({ request }) => {
    await delay()
    const { email, password } = (await request.json()) as { email: string; password: string }
    const { users, passwordHashes } = mockDb.read()
    const user = users.find((item) => item.email === email.trim().toLowerCase())
    const hash = user && passwordHashes[user.id]
    const isCorrect = hash ? hash === (await hashPassword(password)) : password === demoPassword
    if (!user || !isCorrect) return failure(401, 'Неверная почта или пароль')
    return HttpResponse.json({ token: tokenOf(user.id), user })
  }),

  http.get('*/api/auth/me', secured(null, ({ user }) => HttpResponse.json(user))),

  http.patch('*/api/auth/me', secured(null, async ({ request, user }) => {
    // Берём только разрешённые поля: иначе человек мог бы прислать role и назначить себе права.
    const { name, position } = (await request.json()) as { name: string; position: string }
    const db = mockDb.read()
    const updated = { ...user, name, position }
    db.users = db.users.map((item) => (item.id === user.id ? updated : item))
    mockDb.write(db)
    return HttpResponse.json(updated)
  })),
]

const workspaceHandlers = [
  http.get('*/api/talks', secured('workspace:use', ({ user }) => HttpResponse.json(workspaceOf(mockDb.read(), user.id).talks))),

  http.post('*/api/talks', secured('workspace:use', async ({ request, user }) => {
    const talk = { ...((await request.json()) as Omit<Talk, 'id'>), id: crypto.randomUUID() }
    const db = mockDb.read()
    workspaceOf(db, user.id).talks.push(talk)
    mockDb.write(db)
    return HttpResponse.json(talk, { status: 201 })
  })),

  http.get('*/api/tasks', secured('workspace:use', ({ user }) => HttpResponse.json(workspaceOf(mockDb.read(), user.id).tasks))),

  http.post('*/api/tasks', secured('workspace:use', async ({ request, user }) => {
    const body = (await request.json()) as Omit<Task, 'id' | 'status'>
    const task: Task = { ...body, id: crypto.randomUUID(), status: 'todo' }
    const db = mockDb.read()
    workspaceOf(db, user.id).tasks.push(task)
    mockDb.write(db)
    return HttpResponse.json(task, { status: 201 })
  })),

  http.patch('*/api/tasks/:id', secured('workspace:use', async ({ request, params, user }) => {
    const changes = (await request.json()) as Partial<Task>
    const db = mockDb.read()
    const task = workspaceOf(db, user.id).tasks.find((item) => item.id === params.id)
    if (!task) return failure(404, 'Задача не найдена')
    Object.assign(task, changes)
    mockDb.write(db)
    return HttpResponse.json(task)
  })),

  http.get('*/api/rehearsals', secured('workspace:use', ({ query, user }) => {
    const talkId = query.get('talkId')
    const { rehearsals } = workspaceOf(mockDb.read(), user.id)
    return HttpResponse.json(talkId ? rehearsals.filter((item) => item.talkId === talkId) : rehearsals)
  })),

  // Большой журнал есть только у демо-докладчика.
  http.get('*/api/remarks', secured('workspace:use', ({ user }) =>
    HttpResponse.json(user.id === demoUserIds.user ? getRemarks() : []),
  )),
]

const userHandlers = [
  http.get('*/api/users', secured('users:manage', () => HttpResponse.json(mockDb.read().users))),

  http.patch('*/api/users/:id', secured('users:manage', async ({ request, params, user }) => {
    const { role } = (await request.json()) as { role: Role }
    if (!roles.includes(role)) return failure(400, 'Неизвестная роль')
    if (params.id === user.id) return failure(409, 'Нельзя изменить собственную роль')
    const db = mockDb.read()
    const target = db.users.find((item) => item.id === params.id)
    if (!target) return failure(404, 'Пользователь не найден')
    target.role = role
    mockDb.write(db)
    return HttpResponse.json(target)
  })),
]

export const handlers = [...authHandlers, ...applicationHandlers, ...workspaceHandlers, ...registryHandlers, ...userHandlers]
