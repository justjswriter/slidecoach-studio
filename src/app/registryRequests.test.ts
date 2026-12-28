import { decideReview, FRESH_MS, fetchRegistry, fetchRegistryTalk, type RegistryPage, type RegistryTalk } from '@/features/registry'
import { HttpError } from '@/shared/api/httpClient'
import { createFakeHttp, deferred, type Deferred } from '@/test/fakeHttp'
import { createAppStore } from './store'

const pageOf = (total: number): RegistryPage => ({ items: [], total, page: 1, pageCount: 1, departments: [] })
const talkOf = (id: string) => ({ id, title: id, status: 'submitted' }) as RegistryTalk

/** Сервер, ответами которого управляет тест. */
function manualServer<T>() {
  const calls: Array<Deferred<T> & { path: string; signal: AbortSignal }> = []
  const get = (path: string, signal: AbortSignal) => {
    const call = { ...deferred<T>(), path, signal }
    calls.push(call)
    return call.promise
  }
  return { calls, get }
}

afterEach(() => vi.useRealTimers())

describe('гонка запросов', () => {
  it('ответ на старый поиск, пришедший последним, не затирает новый', async () => {
    const { calls, get } = manualServer<RegistryPage>()
    const store = createAppStore(createFakeHttp({ get }))

    const slow = store.dispatch(fetchRegistry({ key: 'q=a' }))
    const fast = store.dispatch(fetchRegistry({ key: 'q=ab' }))
    calls[1]!.resolve(pageOf(2))
    await fast
    calls[0]!.resolve(pageOf(100))
    await slow

    expect(store.getState().registry.list).toMatchObject({ status: 'succeeded', dataKey: 'q=ab', data: { total: 2 } })
  })

  it('отмена прерывает сетевой запрос и не считается ошибкой', async () => {
    const { calls, get } = manualServer<RegistryPage>()
    const store = createAppStore(createFakeHttp({ get }))

    const request = store.dispatch(fetchRegistry({ key: '' }))
    request.abort()
    await request

    expect(calls[0]!.signal.aborted).toBe(true)
    expect(store.getState().registry.list).toMatchObject({ status: 'idle', error: null })
  })

  it('поздний ответ по прежнему докладу не подменяет открытый', async () => {
    const { calls, get } = manualServer<RegistryTalk>()
    const store = createAppStore(createFakeHttp({ get }))

    const first = store.dispatch(fetchRegistryTalk('d1'))
    const second = store.dispatch(fetchRegistryTalk('d2'))
    calls[1]!.resolve(talkOf('d2'))
    calls[0]!.resolve(talkOf('d1'))
    await Promise.all([first, second])

    expect(store.getState().registry.details.talk?.id).toBe('d2')
  })
})

describe('лишние запросы', () => {
  async function loadedStore() {
    const get = vi.fn(() => Promise.resolve(pageOf(5)))
    const post = () => Promise.resolve({ ...talkOf('d1'), status: 'approved' })
    const store = createAppStore(createFakeHttp({ get, post }))
    await store.dispatch(fetchRegistry({ key: '' }))
    return { store, get }
  }

  it('свежий список не запрашивается повторно, устаревший запрашивается', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { store, get } = await loadedStore()

    await store.dispatch(fetchRegistry({ key: '' }))
    expect(get).toHaveBeenCalledTimes(1)

    vi.setSystemTime(Date.now() + FRESH_MS)
    await store.dispatch(fetchRegistry({ key: '' }))
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('после решения руководителя список загружается заново', async () => {
    const { store, get } = await loadedStore()

    await store.dispatch(decideReview({ id: 'd1', decision: 'approved', comment: '' }))
    await store.dispatch(fetchRegistry({ key: '' }))

    expect(get).toHaveBeenCalledTimes(2)
  })
})

it('код ответа сервера сохраняется, чтобы отличить отказ в доступе от сбоя', async () => {
  const store = createAppStore(createFakeHttp({ get: () => Promise.reject(new HttpError(403, 'Нельзя')) }))

  await store.dispatch(fetchRegistryTalk('d9'))

  expect(store.getState().registry.details).toMatchObject({ status: 'failed', errorCode: 403, error: 'Нельзя' })
})
