import type { Remark, RemarkType, Severity } from '@/features/journal'
import { addDays, toIsoDate } from '@/shared/lib/dates'

const talks = [
  'Предзащита диссертации',
  'Доклад на студенческой конференции',
  'Обзор литературы на семинаре',
  'Защита курсового проекта',
  'Отчёт по производственной практике',
  'Питч учебного стартапа',
  'Доклад на английском языке',
  'Мини-лекция для первокурсников',
  'Результаты эксперимента',
  'Выступление на хакатоне',
  'Разбор статьи на журнальном клубе',
  'Итоговый отчёт по гранту',
]

/** Диапазон величины для каждого типа замечания: от слабого к сильному. */
const ranges: Record<RemarkType, [number, number, number]> = {
  fastPace: [165, 235, 1],
  quietVoice: [6, 18, 1],
  longPause: [3, 14, 10],
  turnedAway: [3, 25, 1],
  contentGap: [1, 3, 1],
}
const types = Object.keys(ranges) as RemarkType[]

/** Генератор с постоянным зерном: при каждом запуске получаются одни и те же записи. */
function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRemarks(count: number, today = new Date()): Remark[] {
  const random = seededRandom(2026)
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)] as T

  return Array.from({ length: count }, (_, index) => {
    const type = pick(types)
    const [min, max, scale] = ranges[type]
    const value = Math.round((min + random() * (max - min)) * scale) / scale
    const share = (value - min) / (max - min)
    const severity: Severity = share > 0.66 ? 3 : share > 0.33 ? 2 : 1
    return {
      id: `n${index + 1}`,
      date: toIsoDate(addDays(today, -Math.floor(random() * 180))),
      talk: pick(talks),
      rehearsal: 1 + Math.floor(random() * 40),
      slide: 1 + Math.floor(random() * 18),
      type,
      value,
      severity,
    }
  })
}

export const REMARKS_COUNT = 5000
let cache: Remark[] | null = null

/** Журнал большой, поэтому он создаётся один раз и не хранится в localStorage. */
export const getRemarks = () => (cache ??= createRemarks(REMARKS_COUNT))
