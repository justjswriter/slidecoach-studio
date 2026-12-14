import type { User } from '@/features/auth'
import type { Rehearsal } from '@/features/analytics'
import type { Talk } from '@/features/talks'
import type { Task } from '@/features/tasks'
import { storageKeys } from '@/shared/config/storageKeys'
import { addDays, toIsoDate } from '@/shared/lib/dates'

export interface MockDb {
  user: User
  talks: Talk[]
  tasks: Task[]
  rehearsals: Rehearsal[]
}

export const demoCredentials = { email: 'demo@slidecoach.test', password: 'demo1234', token: 'demo-token' }

const day = (offset: number) => toIsoDate(addDays(new Date(), offset))

const rehearsal = (
  id: string,
  talkId: string,
  offset: number,
  wordsPerMinute: number,
  [fastPace, quietVoice, longPause, turnedAway, contentGap]: [number, number, number, number, number],
): Rehearsal => ({
  id,
  talkId,
  date: day(offset),
  wordsPerMinute,
  remarks: { fastPace, quietVoice, longPause, turnedAway, contentGap },
})

/** Вымышленные данные для демонстрации. Даты считаются от сегодняшнего дня. */
export const createSeed = (): MockDb => ({
  user: { id: 'u1', name: 'Айдана Омарова', email: demoCredentials.email, role: 'Магистрант' },
  talks: [
    { id: 't1', title: 'Предзащита диссертации', event: 'Кафедра, закрытый показ', date: day(9), targetMinutes: 10 },
    { id: 't2', title: 'Доклад на студенческой конференции', event: 'Секция «Анализ данных»', date: day(24), targetMinutes: 7 },
    { id: 't3', title: 'Обзор литературы на семинаре', event: 'Научный семинар группы', date: day(4), targetMinutes: 15 },
  ],
  tasks: [
    { id: 'k1', talkId: 't1', title: 'Сократить слайды до двенадцати', status: 'done', priority: 'high', dueDate: day(-3) },
    { id: 'k2', talkId: 't1', title: 'Прогнать выступление с таймером', status: 'in_progress', priority: 'high', dueDate: day(1) },
    { id: 'k3', talkId: 't1', title: 'Подготовить ответы на вопросы комиссии', status: 'todo', priority: 'high', dueDate: day(5) },
    { id: 'k4', talkId: 't1', title: 'Проверить подписи к рисункам', status: 'review', priority: 'low', dueDate: day(2) },
    { id: 'k5', talkId: 't2', title: 'Выбрать один главный результат', status: 'done', priority: 'high', dueDate: day(-5) },
    { id: 'k6', talkId: 't2', title: 'Перевести слайды на английский', status: 'todo', priority: 'medium', dueDate: day(12) },
    { id: 'k7', talkId: 't2', title: 'Записать пробную репетицию', status: 'todo', priority: 'medium', dueDate: day(15) },
    { id: 'k8', talkId: 't3', title: 'Собрать таблицу источников', status: 'in_progress', priority: 'medium', dueDate: day(-1) },
    { id: 'k9', talkId: 't3', title: 'Сделать слайд с выводами', status: 'review', priority: 'medium', dueDate: day(2) },
  ],
  rehearsals: [
    rehearsal('r1', 't1', -26, 158, [5, 3, 2, 4, 2]),
    rehearsal('r2', 't2', -22, 149, [3, 4, 1, 3, 1]),
    rehearsal('r3', 't1', -19, 152, [4, 2, 2, 3, 2]),
    rehearsal('r4', 't3', -15, 141, [2, 2, 3, 2, 1]),
    rehearsal('r5', 't1', -12, 146, [3, 2, 1, 3, 1]),
    rehearsal('r6', 't2', -8, 140, [2, 2, 1, 2, 1]),
    rehearsal('r7', 't3', -5, 136, [1, 2, 2, 1, 1]),
    rehearsal('r8', 't1', -2, 138, [2, 1, 1, 1, 0]),
  ],
})

/** «База» mock-сервера хранится в localStorage, поэтому изменения переживают перезагрузку страницы. */
export const mockDb = {
  read(): MockDb {
    const raw = localStorage.getItem(storageKeys.mockDb)
    if (raw) return JSON.parse(raw) as MockDb
    const seed = createSeed()
    this.write(seed)
    return seed
  },
  write(db: MockDb) {
    localStorage.setItem(storageKeys.mockDb, JSON.stringify(db))
  },
}
