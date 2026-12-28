import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { AVAILABILITY_DELAY, useAvailability } from '@/features/application'
import { createFakeHttp, deferred, type Deferred } from '@/test/fakeHttp'
import { createAppStore } from './store'

type Call = Deferred<{ isAvailable: boolean }> & { path: string; signal: AbortSignal }

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setup(initial: string | null) {
  const calls: Call[] = []
  const get = (path: string, signal: AbortSignal) => {
    const call = { ...deferred<{ isAvailable: boolean }>(), path, signal }
    calls.push(call)
    return call.promise
  }
  const store = createAppStore(createFakeHttp({ get }))
  const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>
  const hook = renderHook(({ value }) => useAvailability('email', value), { wrapper, initialProps: { value: initial } })
  return {
    calls,
    change: (value: string | null) => hook.rerender({ value }),
    status: () => hook.result.current.status,
    retry: () => act(() => hook.result.current.retry()),
    pause: () => act(() => vi.advanceTimersByTimeAsync(AVAILABILITY_DELAY)),
    answer: (index: number, isAvailable: boolean) => act(async () => calls[index]!.resolve({ isAvailable })),
    fail: (index: number) => act(async () => calls[index]!.reject(new Error('Нет связи'))),
  }
}

describe('проверка почты на сервере', () => {
  it('не спрашивает сервер, пока почта написана с ошибкой', async () => {
    const { calls, status, pause } = setup(null)
    await pause()
    expect(status()).toBe('idle')
    expect(calls).toHaveLength(0)
  })

  it('ждёт паузу и отправляет один запрос с последним значением', async () => {
    const { calls, change, status, pause, answer } = setup('a@b.kz')
    change('ab@b.kz')
    change('abc@b.kz')
    expect(status()).toBe('checking')
    await pause()
    expect(calls.map((call) => call.path)).toEqual(['/availability?field=email&value=abc%40b.kz'])
    await answer(0, true)
    expect(status()).toBe('available')
  })

  it('после изменения прежний ответ не действует, даже пока новый запрос ещё не отправлен', async () => {
    const { change, status, pause, answer } = setup('free@b.kz')
    await pause()
    await answer(0, true)
    change('taken@b.kz')
    expect(status()).toBe('checking')
  })

  it('отменяет старый запрос, а его опоздавший ответ не принимает', async () => {
    const { calls, change, status, pause, answer } = setup('old@b.kz')
    await pause()
    change('new@b.kz')
    expect(calls[0]!.signal.aborted).toBe(true)
    await pause()
    await answer(1, false)
    await answer(0, true)
    expect(status()).toBe('taken')
  })

  it('сбой сети не считается свободной почтой, проверку можно повторить', async () => {
    const { calls, status, pause, fail, retry, answer } = setup('a@b.kz')
    await pause()
    await fail(0)
    expect(status()).toBe('failed')
    retry()
    await pause()
    expect(calls).toHaveLength(2)
    await answer(1, true)
    expect(status()).toBe('available')
  })
})
