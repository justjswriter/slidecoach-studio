import { delay, http, HttpResponse } from 'msw'
import type { Talk } from '@/features/talks'
import type { Task } from '@/features/tasks'
import { storageKeys } from '@/shared/config/storageKeys'
import { demoCredentials, mockDb } from './db'
import { getRemarks } from './remarks'

const failure = (status: number, message: string) => HttpResponse.json({ message }, { status })

function areErrorsSimulated() {
  const settings = JSON.parse(localStorage.getItem(storageKeys.settings) ?? '{}') as { simulateErrors?: boolean }
  return settings.simulateErrors === true
}

/** Общие проверки «сервера»: задержка сети, авторизация, имитация сбоя. */
async function guard(request: Request) {
  await delay()
  if (request.headers.get('Authorization') !== `Bearer ${demoCredentials.token}`) {
    return failure(401, 'Сессия истекла, войдите снова')
  }
  const isSessionCheck = request.method === 'GET' && request.url.endsWith('/auth/me')
  if (areErrorsSimulated() && !isSessionCheck) {
    return failure(500, 'Сервер временно недоступен (имитация ошибки)')
  }
  return null
}

export const handlers = [
  http.post('*/api/auth/login', async ({ request }) => {
    await delay()
    const { email, password } = (await request.json()) as { email: string; password: string }
    if (email !== demoCredentials.email || password !== demoCredentials.password) {
      return failure(401, 'Неверная почта или пароль')
    }
    return HttpResponse.json({ token: demoCredentials.token, user: mockDb.read().user })
  }),

  http.get('*/api/auth/me', async ({ request }) => (await guard(request)) ?? HttpResponse.json(mockDb.read().user)),

  http.patch('*/api/auth/me', async ({ request }) => {
    const denied = await guard(request)
    if (denied) return denied
    const db = mockDb.read()
    db.user = { ...db.user, ...((await request.json()) as object) }
    mockDb.write(db)
    return HttpResponse.json(db.user)
  }),

  http.get('*/api/talks', async ({ request }) => (await guard(request)) ?? HttpResponse.json(mockDb.read().talks)),

  http.post('*/api/talks', async ({ request }) => {
    const denied = await guard(request)
    if (denied) return denied
    const db = mockDb.read()
    const talk = { ...((await request.json()) as Omit<Talk, 'id'>), id: crypto.randomUUID() }
    db.talks.push(talk)
    mockDb.write(db)
    return HttpResponse.json(talk, { status: 201 })
  }),

  http.get('*/api/tasks', async ({ request }) => (await guard(request)) ?? HttpResponse.json(mockDb.read().tasks)),

  http.post('*/api/tasks', async ({ request }) => {
    const denied = await guard(request)
    if (denied) return denied
    const db = mockDb.read()
    const body = (await request.json()) as Omit<Task, 'id' | 'status'>
    const task: Task = { ...body, id: crypto.randomUUID(), status: 'todo' }
    db.tasks.push(task)
    mockDb.write(db)
    return HttpResponse.json(task, { status: 201 })
  }),

  http.patch('*/api/tasks/:id', async ({ request, params }) => {
    const denied = await guard(request)
    if (denied) return denied
    const db = mockDb.read()
    const task = db.tasks.find((item) => item.id === params.id)
    if (!task) return failure(404, 'Задача не найдена')
    Object.assign(task, await request.json())
    mockDb.write(db)
    return HttpResponse.json(task)
  }),

  http.get('*/api/rehearsals', async ({ request }) => {
    const denied = await guard(request)
    if (denied) return denied
    const talkId = new URL(request.url).searchParams.get('talkId')
    const { rehearsals } = mockDb.read()
    return HttpResponse.json(talkId ? rehearsals.filter((item) => item.talkId === talkId) : rehearsals)
  }),

  http.get('*/api/remarks', async ({ request }) => (await guard(request)) ?? HttpResponse.json(getRemarks())),
]
