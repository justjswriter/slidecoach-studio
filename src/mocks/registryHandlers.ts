import { http, HttpResponse } from 'msw'
import type { User } from '@/features/auth'
import type { RegistryPage, RegistrySort, RegistryTalk, ReviewDecision } from '@/features/registry'
import { toIsoDate } from '@/shared/lib/dates'
import { mockDb } from './db'
import { failure, secured } from './secured'

export const REGISTRY_PAGE_SIZE = 10

/** Какие записи реестра видит человек: свои, своей кафедры или все. */
function isVisible(talk: RegistryTalk, user: User): boolean {
  if (user.role === 'admin') return true
  if (user.role === 'manager') return talk.department === user.department
  return talk.speakerId === user.id
}

const collator = new Intl.Collator('ru')
const comparators: Record<RegistrySort, (a: RegistryTalk, b: RegistryTalk) => number> = {
  date: (a, b) => a.date.localeCompare(b.date),
  title: (a, b) => collator.compare(a.title, b.title),
  speaker: (a, b) => collator.compare(a.speakerName, b.speakerName),
}

export const registryHandlers = [
  http.get('*/api/registry', secured('registry:read', ({ query, user }) => {
    const search = (query.get('q') ?? '').trim().toLowerCase()
    const status = query.get('status')
    const department = query.get('department')
    const compare = comparators[(query.get('sort') ?? 'date') as RegistrySort] ?? comparators.date
    const direction = query.get('dir') === 'desc' ? -1 : 1

    const visible = mockDb.read().registry.filter((talk) => isVisible(talk, user))
    const found = visible
      .filter(
        (talk) =>
          (!status || talk.status === status) &&
          (!department || talk.department === department) &&
          (!search || `${talk.title} ${talk.speakerName}`.toLowerCase().includes(search)),
      )
      .sort((a, b) => direction * compare(a, b))

    const pageCount = Math.max(1, Math.ceil(found.length / REGISTRY_PAGE_SIZE))
    const page = Math.min(Math.max(1, Number(query.get('page') ?? 1) || 1), pageCount)
    const start = (page - 1) * REGISTRY_PAGE_SIZE
    return HttpResponse.json<RegistryPage>({
      items: found
        .slice(start, start + REGISTRY_PAGE_SIZE)
        .map(({ id, title, speakerName, department: unit, date, status: state }) => ({
          id,
          title,
          speakerName,
          department: unit,
          date,
          status: state,
        })),
      total: found.length,
      page,
      pageCount,
      departments: [...new Set(visible.map((talk) => talk.department))].sort(collator.compare),
    })
  })),

  http.get('*/api/registry/:id', secured('registry:read', ({ params, user }) => {
    const talk = mockDb.read().registry.find((item) => item.id === params.id)
    if (!talk) return failure(404, 'Такого доклада нет в реестре')
    if (!isVisible(talk, user)) return failure(403, 'Этот доклад вам недоступен')
    return HttpResponse.json(talk)
  })),

  http.post('*/api/registry/:id/review', secured('registry:review', async ({ request, params, user }) => {
    const { decision, comment } = (await request.json()) as { decision: ReviewDecision; comment: string }
    const db = mockDb.read()
    const talk = db.registry.find((item) => item.id === params.id)
    if (!talk) return failure(404, 'Такого доклада нет в реестре')
    if (!isVisible(talk, user)) return failure(403, 'Этот доклад вам недоступен')
    if (talk.status !== 'submitted') return failure(409, 'По этому докладу решение уже принято')
    if (decision === 'returned' && !comment.trim()) return failure(400, 'Напишите, что нужно доработать')
    talk.status = decision
    talk.review = { reviewer: user.name, date: toIsoDate(new Date()), comment: comment.trim() }
    mockDb.write(db)
    return HttpResponse.json(talk)
  })),
]
