import { readinessByTalk, remarksByType, summarize } from './metrics'
import type { Rehearsal } from './types'

const rehearsal = (wordsPerMinute: number, fastPace: number, longPause: number): Rehearsal => ({
  id: crypto.randomUUID(),
  talkId: 't1',
  date: '2026-12-01',
  wordsPerMinute,
  remarks: { fastPace, quietVoice: 0, longPause, turnedAway: 0, contentGap: 0 },
})

describe('показатели аналитики', () => {
  it('считает средние и просроченные задачи', () => {
    const tasks = [
      { talkId: 't1', status: 'todo', dueDate: '2026-12-01' },
      { talkId: 't1', status: 'done', dueDate: '2026-12-01' },
      { talkId: 't1', status: 'todo', dueDate: '2026-12-14' },
    ]

    expect(summarize([rehearsal(140, 1, 2), rehearsal(150, 2, 0)], tasks, '2026-12-14')).toEqual({
      rehearsals: 2,
      remarksPerRehearsal: 2.5,
      wordsPerMinute: 145,
      overdueTasks: 1,
    })
  })

  it('без репетиций возвращает null, а не ноль', () => {
    expect(summarize([], [], '2026-12-14')).toMatchObject({ remarksPerRehearsal: null, wordsPerMinute: null })
  })

  it('сортирует типы замечаний по частоте', () => {
    const [first, second] = remarksByType([rehearsal(140, 1, 2), rehearsal(150, 0, 3)])
    expect(first).toEqual({ label: 'Долгая пауза', value: 5 })
    expect(second).toEqual({ label: 'Быстрый темп на насыщенном слайде', value: 1 })
  })

  it('считает готовность отдельно по каждому выступлению', () => {
    const tasks = [
      { talkId: 't1', status: 'done', dueDate: '' },
      { talkId: 't1', status: 'todo', dueDate: '' },
    ]
    expect(readinessByTalk([{ id: 't1', title: 'А' }, { id: 't2', title: 'Б' }], tasks)).toEqual([
      { label: 'А', value: 1, total: 2 },
      { label: 'Б', value: 0, total: 0 },
    ])
  })
})
