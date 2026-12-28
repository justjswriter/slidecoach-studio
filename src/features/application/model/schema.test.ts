import { addDays, toIsoDate } from '@/shared/lib/dates'
import { applicationSchema, type ApplicationValues } from './schema'
import { invalidStepsOf } from './steps'

const valid = (): ApplicationValues => ({
  account: {
    fullName: 'Алия Серикова',
    position: 'Магистрант',
    email: 'aliya@example.com',
    password: 'slides2026',
    confirmPassword: 'slides2026',
  },
  talk: {
    title: 'Оценка темпа речи',
    event: 'Научный семинар',
    department: 'Анализ данных',
    date: toIsoDate(addDays(new Date(), 10)),
    targetMinutes: 10,
    format: 'onsite',
    phone: '',
    summary: 'Как измерить темп речи на репетиции. '.repeat(4),
  },
  coauthors: [{ fullName: 'Данияр Омаров', email: 'daniyar@example.com', organization: 'AITU' }],
  plan: [
    { title: 'Введение', minutes: 2 },
    { title: 'Результаты', minutes: 8 },
  ],
  consent: true,
})

/** Меняет корректную заявку и возвращает ошибки в виде «путь: сообщение». */
function errorsAfter(change: (values: ApplicationValues) => void): string[] {
  const values = valid()
  change(values)
  const result = applicationSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`)
}

describe('схема заявки', () => {
  it('принимает корректную заявку и приводит почту к одному виду', () => {
    const values = valid()
    values.account.email = '  Aliya@Example.com '
    expect(applicationSchema.parse(values).account.email).toBe('aliya@example.com')
  })

  it.each<[string, (values: ApplicationValues) => void, string]>([
    ['пустое имя', (v) => (v.account.fullName = '  '), 'account.fullName: Напишите имя и фамилию'],
    ['одно слово вместо имени и фамилии', (v) => (v.account.fullName = 'Алия'), 'account.fullName: Напишите и имя, и фамилию'],
    ['пустая почта', (v) => (v.account.email = ''), 'account.email: Введите почту'],
    ['почта без домена', (v) => (v.account.email = 'aliya@'), 'account.email: Проверьте адрес, например name@example.com'],
    ['событие не выбрано', (v) => (v.talk.event = '' as never), 'talk.event: Выберите событие'],
    ['дата сегодня', (v) => (v.talk.date = toIsoDate(new Date())), 'talk.date: Дата должна быть не раньше завтра'],
    ['пустой регламент', (v) => (v.talk.targetMinutes = Number.NaN), 'talk.targetMinutes: Укажите число минут'],
    ['короткое содержание', (v) => (v.talk.summary = 'Коротко'), 'talk.summary: Нужно не меньше 100 символов'],
    ['одна часть плана', (v) => v.plan.pop(), 'plan: Нужно не меньше 2 частей'],
    ['часть плана без названия', (v) => (v.plan[1]!.title = ''), 'plan.1.title: Назовите часть доклада'],
    ['нет согласия', (v) => (v.consent = false), 'consent: Без согласия заявку отправить нельзя'],
  ])('%s', (_, change, error) => {
    expect(errorsAfter(change)).toEqual([error])
  })
})

describe('проверки между полями', () => {
  it.each<[string, (values: ApplicationValues) => void, string]>([
    ['пароли разные', (v) => (v.account.confirmPassword = 'другой1'), 'account.confirmPassword: Пароли не совпадают'],
    [
      'регламент больше предела события',
      (v) => (v.talk.event = 'Студенческая конференция', v.talk.targetMinutes = 12),
      'talk.targetMinutes: Для события «Студенческая конференция» не больше 10 мин',
    ],
    ['онлайн без телефона', (v) => (v.talk.format = 'online'), 'talk.phone: Для онлайн-доклада нужен телефон, например +7 700 000 00 00'],
    [
      'план длиннее регламента (данные двух шагов)',
      (v) => (v.plan[1]!.minutes = 9),
      'plan: План занимает 11 мин, а регламент доклада 10 мин',
    ],
    [
      'почта соавтора совпала с почтой докладчика (данные двух шагов)',
      (v) => (v.coauthors[0]!.email = 'ALIYA@example.com'),
      'coauthors.0.email: Это почта докладчика, укажите почту соавтора',
    ],
    [
      'одинаковые почты у соавторов',
      (v) => v.coauthors.push({ ...v.coauthors[0]!, fullName: 'Другой Человек' }),
      'coauthors.1.email: Эта почта уже указана у другого соавтора',
    ],
  ])('%s', (_, change, error) => {
    expect(errorsAfter(change)).toEqual([error])
  })

  it('видны сразу, даже если в других полях есть ошибки', () => {
    const errors = errorsAfter((v) => {
      v.account.fullName = ''
      v.account.confirmPassword = 'другой1'
      v.plan[1]!.minutes = 20
    })
    expect(errors).toEqual([
      'account.fullName: Напишите имя и фамилию',
      'account.confirmPassword: Пароли не совпадают',
      'plan: План занимает 22 мин, а регламент доклада 10 мин',
    ])
  })
})

it('находит шаги, которые нужно исправить', () => {
  const values = valid()
  values.talk.targetMinutes = 5
  values.consent = false
  expect(invalidStepsOf(values)).toEqual(['plan', 'review'])
})
