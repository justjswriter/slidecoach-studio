export const remarkTypes = ['fastPace', 'quietVoice', 'longPause', 'turnedAway', 'contentGap'] as const
export type RemarkType = (typeof remarkTypes)[number]

export interface Rehearsal {
  id: string
  talkId: string
  date: string
  wordsPerMinute: number
  remarks: Record<RemarkType, number>
}

export const remarkLabels: Record<RemarkType, string> = {
  fastPace: 'Быстрый темп на насыщенном слайде',
  quietVoice: 'Тихий голос',
  longPause: 'Долгая пауза',
  turnedAway: 'Поворот от аудитории',
  contentGap: 'Возможный пробел в содержании',
}

// Модуль описывает только те поля, которые ему нужны, и не импортирует типы talks и tasks.
export interface TalkInput {
  id: string
  title: string
}

export interface TaskInput {
  talkId: string
  status: string
  dueDate: string
}
