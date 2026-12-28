import type { User } from '@/features/auth'
import type { RegistryTalk, ReviewStatus, RegistryRehearsal } from '@/features/registry'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { seededRandom } from './seededRandom'

const topics = [
  'Методы оценки качества речи',
  'Распознавание жестов по видео',
  'Прогноз нагрузки на сервер',
  'Рекомендательная система для библиотеки',
  'Анализ тональности отзывов',
  'Оптимизация маршрутов доставки',
  'Обнаружение аномалий в журналах',
  'Сжатие нейронных сетей',
  'Визуализация научных данных',
  'Цифровой двойник лаборатории',
  'Поиск заимствований в коде',
  'Доступность учебных сайтов',
]
const events = ['Предзащита', 'Научный семинар', 'Студенческая конференция', 'Отчёт по гранту']
const comments = [
  'Сократите введение и назовите главный результат в первые две минуты.',
  'Добавьте сравнение с существующими методами.',
  'Не хватает вывода: чем результат полезен.',
]

function rehearsalsFor(random: () => number, talkDate: Date): RegistryRehearsal[] {
  const count = Math.floor(random() * 5)
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    date: toIsoDate(addDays(talkDate, -3 * (count - index) - 2)),
    wordsPerMinute: Math.round(160 - index * 6 - random() * 12),
    remarks: Math.max(1, Math.round(14 - index * 3 - random() * 4)),
  }))
}

/** Реестр докладов всех кафедр. Первые три принадлежат демо-докладчику. */
export function createRegistry(users: User[], today = new Date()): RegistryTalk[] {
  const random = seededRandom(3)
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)] as T
  const speakers = users.filter((user) => user.role === 'user')
  const reviewerOf = (department: string) =>
    users.find((user) => user.role === 'manager' && user.department === department)?.name ?? 'Руководитель кафедры'

  const build = (index: number, speaker: User, title: string, event: string, offset: number, status: ReviewStatus): RegistryTalk => {
    const date = addDays(today, offset)
    return {
      id: `d${index}`,
      title,
      event,
      speakerId: speaker.id,
      speakerName: speaker.name,
      department: speaker.department,
      date: toIsoDate(date),
      targetMinutes: pick([7, 10, 15]),
      status,
      summary: `Доклад для события «${event}»: постановка задачи, метод, результаты и ограничения работы.`,
      isOnline: false,
      coauthors: [],
      plan: [],
      rehearsals: rehearsalsFor(random, date),
      review:
        status === 'submitted'
          ? null
          : {
              reviewer: reviewerOf(speaker.department),
              date: toIsoDate(addDays(today, -1 - Math.floor(random() * 10))),
              comment: status === 'approved' ? 'Можно выступать.' : pick(comments),
            },
    }
  }

  const demo = speakers[0]!
  const own = [
    build(1, demo, 'Предзащита диссертации', 'Кафедра, закрытый показ', 9, 'submitted'),
    build(2, demo, 'Доклад на студенческой конференции', 'Секция «Анализ данных»', 24, 'returned'),
    build(3, demo, 'Обзор литературы на семинаре', 'Научный семинар группы', 4, 'approved'),
  ]
  const others = Array.from({ length: 57 }, (_, index) =>
    build(
      index + 4,
      pick(speakers.slice(1)),
      `${topics[index % topics.length]}${index < topics.length ? '' : `, часть ${1 + Math.floor(index / topics.length)}`}`,
      pick(events),
      2 + Math.floor(random() * 60),
      pick(['submitted', 'submitted', 'approved', 'returned']),
    ),
  )
  return [...own, ...others]
}
