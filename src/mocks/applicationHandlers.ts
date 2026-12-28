import { delay, http, HttpResponse } from 'msw'
import { applicationSchema, type SubmittedApplication, type UniqueField } from '@/features/application'
import { hashPassword, mockDb, type MockDb } from './db'
import { areErrorsSimulated, failure } from './secured'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

const isTaken: Record<UniqueField, (db: MockDb, value: string) => boolean> = {
  email: (db, value) => db.users.some((user) => same(user.email, value)),
  title: (db, value) => db.registry.some((talk) => same(talk.title, value)),
}

/** Заявку подаёт гость, поэтому этим адресам не нужен токен. */
export const applicationHandlers = [
  http.get('*/api/availability', async ({ request }) => {
    await delay()
    if (areErrorsSimulated()) return failure(500, 'Сервер временно недоступен (имитация ошибки)')
    const query = new URL(request.url).searchParams
    const field = query.get('field')
    if (field !== 'email' && field !== 'title') return failure(400, 'Это поле не проверяется')
    return HttpResponse.json({ isAvailable: !isTaken[field](mockDb.read(), query.get('value') ?? '') })
  }),

  http.post('*/api/applications', async ({ request }) => {
    await delay()
    if (areErrorsSimulated()) return failure(500, 'Сервер временно недоступен (имитация ошибки)')
    // Та же схема, что и в форме: сервер не верит, что форма всё проверила.
    const parsed = applicationSchema.safeParse(await request.json())
    if (!parsed.success) return failure(400, parsed.error.issues[0]?.message ?? 'Заявка заполнена с ошибками')
    const { account, talk, coauthors, plan } = parsed.data

    const passwordHash = await hashPassword(account.password)
    const db = mockDb.read()
    if (isTaken.email(db, account.email)) return failure(409, 'Эту почту только что зарегистрировали', 'email')
    if (isTaken.title(db, talk.title)) return failure(409, 'Доклад с таким названием только что добавили', 'title')

    const userId = `u${db.users.length + 1}`
    const id = `d${db.registry.length + 1}`
    db.users.push({
      id: userId,
      name: account.fullName,
      email: account.email,
      position: account.position,
      department: talk.department,
      // Роль назначает сервер: через заявку можно стать только докладчиком.
      role: 'user',
    })
    db.passwordHashes[userId] = passwordHash
    db.registry.push({
      id,
      title: talk.title,
      event: talk.event,
      speakerId: userId,
      speakerName: account.fullName,
      department: talk.department,
      date: talk.date,
      targetMinutes: talk.targetMinutes,
      isOnline: talk.format === 'online',
      status: 'submitted',
      summary: talk.summary,
      coauthors: coauthors.map(({ fullName, organization }) => ({ fullName, organization })),
      plan,
      rehearsals: [],
      review: null,
    })
    mockDb.write(db)
    return HttpResponse.json<SubmittedApplication>({ id, title: talk.title, email: account.email }, { status: 201 })
  }),
]
