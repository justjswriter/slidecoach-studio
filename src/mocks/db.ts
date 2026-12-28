import type { User } from '@/features/auth'
import type { Rehearsal } from '@/features/analytics'
import type { RegistryTalk } from '@/features/registry'
import type { Talk } from '@/features/talks'
import type { Task } from '@/features/tasks'
import type { Role } from '@/shared/access'
import { demoEmails } from '@/shared/config/demoAccounts'
import { storageKeys } from '@/shared/config/storageKeys'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { createRegistry } from './registrySeed'

/** Личные данные подготовки: у каждого пользователя свои. */
export interface Workspace {
  talks: Talk[]
  tasks: Task[]
  rehearsals: Rehearsal[]
}

export interface MockDb {
  users: User[]
  workspaces: Record<string, Workspace>
  registry: RegistryTalk[]
  /** Хеши паролей новых пользователей. Демо-записи входят с общим демо-паролем. */
  passwordHashes: Record<string, string>
}

/** У настоящего сервера токен случайный и с ограниченным сроком, здесь он просто указывает на пользователя. */
export const tokenOf = (userId: string) => `token-${userId}`
export const demoUserIds: Record<Role, string> = { user: 'u1', manager: 'u2', admin: 'u3' }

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

const software = 'Программная инженерия'
const data = 'Анализ данных'

const person = (id: string, name: string, role: Role, department: string, position: string, email?: string): User => ({
  id,
  name,
  email: email ?? `${id}@slidecoach.test`,
  position,
  department,
  role,
})

const createUsers = (): User[] => [
  person(demoUserIds.user, 'Айдана Омарова', 'user', software, 'Магистрант', demoEmails.user),
  person(demoUserIds.manager, 'Серик Ахметов', 'manager', software, 'Руководитель программы', demoEmails.manager),
  person(demoUserIds.admin, 'Динара Касымова', 'admin', 'Учебный отдел', 'Специалист', demoEmails.admin),
  person('u4', 'Тимур Есенов', 'user', software, 'Магистрант'),
  person('u5', 'Мадина Сапарова', 'user', software, 'Докторант'),
  person('u6', 'Арман Жумабаев', 'user', data, 'Магистрант'),
  person('u7', 'Камила Нурланова', 'user', data, 'Магистрант'),
  person('u8', 'Ерлан Байжанов', 'manager', data, 'Заведующий кафедрой'),
]

/** Вымышленные данные для демонстрации. Даты считаются от сегодняшнего дня. */
const createDemoWorkspace = (): Workspace => ({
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

export function createSeed(): MockDb {
  const users = createUsers()
  return { users, workspaces: { [demoUserIds.user]: createDemoWorkspace() }, registry: createRegistry(users), passwordHashes: {} }
}

export function workspaceOf(db: MockDb, userId: string): Workspace {
  return (db.workspaces[userId] ??= { talks: [], tasks: [], rehearsals: [] })
}

/** Mock-сервер не хранит пароль открытым текстом. Настоящий сервер возьмёт медленный хеш с солью, например Argon2. */
export async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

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
