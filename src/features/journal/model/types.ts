export const remarkTypes = ['fastPace', 'quietVoice', 'longPause', 'turnedAway', 'contentGap'] as const
export type RemarkType = (typeof remarkTypes)[number]

/** 1 — низкая, 2 — средняя, 3 — высокая. */
export type Severity = 1 | 2 | 3

/** Одно замечание системы в одной репетиции. */
export interface Remark {
  id: string
  date: string
  talk: string
  rehearsal: number
  slide: number
  type: RemarkType
  /** Величина зависит от типа: слова в минуту, децибелы, секунды или число понятий. */
  value: number
  severity: Severity
}

export const remarkLabels: Record<RemarkType, string> = {
  fastPace: 'Быстрый темп',
  quietVoice: 'Тихий голос',
  longPause: 'Долгая пауза',
  turnedAway: 'Поворот от аудитории',
  contentGap: 'Пропущено понятие',
}

export const severityLabels: Record<Severity, string> = { 1: 'Низкая', 2: 'Средняя', 3: 'Высокая' }

export type SortKey = 'date' | 'talk' | 'slide' | 'type' | 'severity'

export interface SortState {
  key: SortKey
  direction: 'asc' | 'desc'
}

export interface RemarkFilters {
  query: string
  type: RemarkType | ''
}

export interface RemarkSummary {
  shown: number
  reviewed: number
  high: number
  topType: RemarkType | null
  topCount: number
}
