import { fetchRehearsals, type Rehearsal } from '@/features/analytics'
import { sessionEnded } from '@/features/auth'
import { createTask, moveTask, type Task } from '@/features/tasks'
import { createFakeHttp, deferred, type Deferred } from '@/test/fakeHttp'
import { createAppStore } from './store'

const task: Task = {
  id: 'k1',
  talkId: 't1',
  title: 'Сократить слайды',
  status: 'todo',
  priority: 'high',
  dueDate: '2026-12-20',
}

const newTask = { talkId: task.talkId, title: task.title, priority: task.priority, dueDate: task.dueDate }

async function storeWithTask(patch: () => Promise<Task>) {
  const store = createAppStore(createFakeHttp({ post: () => Promise.resolve(task), patch }))
  await store.dispatch(createTask(newTask))
  return {
    store,
    statusOfTask: () => store.getState().tasks.entities.k1?.status,
    texts: () => store.getState().notifications.items.map((item) => item.text),
  }
}

describe('перемещение задачи', () => {
  it('меняет статус сразу и сообщает о готовой задаче после ответа сервера', async () => {
    const response = deferred<Task>()
    const { store, statusOfTask, texts } = await storeWithTask(() => response.promise)

    const request = store.dispatch(moveTask({ id: 'k1', status: 'done' }))
    expect(statusOfTask()).toBe('done')
    expect(texts()).not.toContain('Задача «Сократить слайды» готова')

    response.resolve({ ...task, status: 'done' })
    await request
    expect(texts()).toContain('Задача «Сократить слайды» готова')
  })

  it('возвращает прежний статус и показывает ошибку, если сервер отказал', async () => {
    const { store, statusOfTask, texts } = await storeWithTask(() => Promise.reject(new Error('500')))

    await store.dispatch(moveTask({ id: 'k1', status: 'review' }))

    expect(statusOfTask()).toBe('todo')
    expect(texts()[0]).toMatch(/Не удалось переместить «Сократить слайды»/)
  })

  it('при двух быстрых перемещениях возвращается к последнему подтверждённому статусу', async () => {
    const responses: Deferred<Task>[] = []
    const { store, statusOfTask } = await storeWithTask(() => {
      const response = deferred<Task>()
      responses.push(response)
      return response.promise
    })

    const first = store.dispatch(moveTask({ id: 'k1', status: 'in_progress' }))
    const second = store.dispatch(moveTask({ id: 'k1', status: 'done' }))

    responses[0]!.resolve({ ...task, status: 'in_progress' })
    await first
    expect(statusOfTask()).toBe('done')

    responses[1]!.reject(new Error('500'))
    await second
    expect(statusOfTask()).toBe('in_progress')
  })
})

describe('загрузка репетиций', () => {
  it('игнорирует опоздавший ответ на старый запрос', async () => {
    const slow = deferred<Rehearsal[]>()
    const fast = deferred<Rehearsal[]>()
    const rehearsal = (id: string) => ({ id }) as Rehearsal
    const store = createAppStore(
      createFakeHttp({ get: (path: string) => (path.endsWith('t1') ? slow.promise : fast.promise) }),
    )

    const oldRequest = store.dispatch(fetchRehearsals('t1'))
    const newRequest = store.dispatch(fetchRehearsals('t2'))
    fast.resolve([rehearsal('новая')])
    await newRequest
    slow.resolve([rehearsal('старая')])
    await oldRequest

    expect(store.getState().rehearsals.items).toEqual([rehearsal('новая')])
  })
})

it('выход из аккаунта очищает данные всех модулей', async () => {
  const { store } = await storeWithTask(() => Promise.resolve(task))

  store.dispatch(sessionEnded())

  expect(store.getState().tasks.ids).toEqual([])
  expect(store.getState().notifications.items).toEqual([])
  expect(store.getState().auth.session).toBe('guest')
})
