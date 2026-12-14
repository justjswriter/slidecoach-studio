export interface Talk {
  id: string
  title: string
  event: string
  date: string
  targetMinutes: number
}

export type NewTalk = Omit<Talk, 'id'>

/** Готовность считает не этот модуль: страница передаёт её снаружи. */
export interface Readiness {
  done: number
  total: number
}
