import { createRemarks } from './remarks'

it('генератор журнала выдаёт 5 000 одинаковых при каждом запуске записей', () => {
  const today = new Date('2026-12-21T12:00:00')
  const first = createRemarks(5000, today)
  expect(first).toHaveLength(5000)
  expect(createRemarks(5000, today)).toEqual(first)
  expect(new Set(first.map((item) => item.id)).size).toBe(5000)
})
