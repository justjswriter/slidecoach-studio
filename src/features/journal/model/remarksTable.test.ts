import { filterRemarks, formatValue, sortRemarks, summarize } from './remarksTable'
import type { Remark } from './types'

const remark = (id: string, overrides: Partial<Remark>): Remark => ({
  id,
  date: '2026-12-01',
  talk: 'Предзащита диссертации',
  rehearsal: 1,
  slide: 1,
  type: 'longPause',
  value: 5,
  severity: 1,
  ...overrides,
})

const remarks = [
  remark('a', { talk: 'Питч учебного стартапа', type: 'fastPace', value: 210, severity: 3, date: '2026-12-03' }),
  remark('b', { talk: 'Предзащита диссертации', type: 'quietVoice', value: 12, severity: 2, date: '2026-12-01' }),
  remark('c', { talk: 'Защита курсового проекта', type: 'fastPace', value: 180, severity: 1, date: '2026-12-02' }),
]

describe('таблица журнала', () => {
  it('ищет по названию выступления и по типу замечания без учёта регистра', () => {
    expect(filterRemarks(remarks, { query: 'ПРЕДЗАЩИТА', type: '' }).map((item) => item.id)).toEqual(['b'])
    expect(filterRemarks(remarks, { query: 'быстрый', type: '' }).map((item) => item.id)).toEqual(['a', 'c'])
    expect(filterRemarks(remarks, { query: '', type: 'fastPace' }).map((item) => item.id)).toEqual(['a', 'c'])
  })

  it('сортирует по дате, тексту и числу и не меняет исходный массив', () => {
    expect(sortRemarks(remarks, { key: 'date', direction: 'desc' }).map((item) => item.id)).toEqual(['a', 'c', 'b'])
    expect(sortRemarks(remarks, { key: 'talk', direction: 'asc' }).map((item) => item.id)).toEqual(['c', 'a', 'b'])
    expect(sortRemarks(remarks, { key: 'severity', direction: 'desc' }).map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(remarks.map((item) => item.id)).toEqual(['a', 'b', 'c'])
  })

  it('считает сводку по показанным записям', () => {
    expect(summarize(remarks, new Set(['a', 'x']))).toEqual({ shown: 3, reviewed: 1, high: 1, topType: 'fastPace', topCount: 2 })
    expect(summarize([], new Set())).toEqual({ shown: 0, reviewed: 0, high: 0, topType: null, topCount: 0 })
  })

  it('подписывает величину в единицах её типа', () => {
    expect(formatValue(remarks[0]!)).toBe('210 сл/мин')
    expect(formatValue(remark('d', { type: 'longPause', value: 7.5 }))).toBe('7,5 с')
    expect(formatValue(remark('e', { type: 'contentGap', value: 2 }))).toBe('2 понятия')
  })
})
