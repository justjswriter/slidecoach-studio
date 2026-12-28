import { act, renderHook } from '@testing-library/react'
import { useDebouncedCommit } from './useDebouncedCommit'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setup() {
  const commit = vi.fn()
  const hook = renderHook(({ value }) => useDebouncedCommit(value, commit, 300), { initialProps: { value: '' } })
  const type = (text: string) => act(() => hook.result.current[1](text))
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
  return { commit, type, wait, rerender: hook.rerender, shown: () => hook.result.current[0] }
}

describe('useDebouncedCommit', () => {
  it('отправляет только последнее значение после паузы', () => {
    const { commit, type, wait, shown } = setup()
    type('р')
    wait(200)
    type('ре')
    wait(299)
    expect(shown()).toBe('ре')
    expect(commit).not.toHaveBeenCalled()
    wait(1)
    expect(commit.mock.calls).toEqual([['ре']])
  })

  it('не сбивает ввод, когда отправленное значение возвращается из адреса', () => {
    const { type, wait, rerender, shown } = setup()
    type('ре')
    wait(300)
    type('реч')
    rerender({ value: 'ре' })
    expect(shown()).toBe('реч')
  })

  it('подхватывает значение, изменённое снаружи, например кнопкой «Назад»', () => {
    const { type, wait, rerender, shown, commit } = setup()
    type('речь')
    wait(300)
    rerender({ value: 'речь' })
    rerender({ value: '' })
    expect(shown()).toBe('')
    wait(1000)
    expect(commit).toHaveBeenCalledTimes(1)
  })
})
