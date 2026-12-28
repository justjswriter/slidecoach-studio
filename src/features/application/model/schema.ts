import { z } from 'zod'
import { toIsoDate } from '@/shared/lib/dates'

export const departments = ['Программная инженерия', 'Анализ данных'] as const
export const formats = ['onsite', 'online'] as const
export const formatLabels: Record<(typeof formats)[number], string> = { onsite: 'Очно', online: 'Онлайн' }

/** У каждого события свой предел времени на доклад, минут. */
export const eventLimits = {
  Предзащита: 15,
  'Научный семинар': 20,
  'Студенческая конференция': 10,
} as const
export type EventName = keyof typeof eventLimits
export const eventNames = Object.keys(eventLimits) as EventName[]

export const MAX_COAUTHORS = 4
export const MIN_PLAN_ITEMS = 2
export const MAX_PLAN_ITEMS = 8

const text = (emptyMessage: string, max: number) =>
  z.string().trim().min(1, emptyMessage).max(max, `Не длиннее ${max} символов`)

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Введите почту')
  .pipe(z.email('Проверьте адрес, например name@example.com'))

const minutes = (min: number, max: number) =>
  z
    .number({ error: 'Укажите число минут' })
    .int('Укажите целое число минут')
    .min(min, `Не меньше ${min} мин`)
    .max(max, `Не больше ${max} мин`)

/**
 * Zod пропускает проверки между полями, пока в объекте есть хотя бы одна ошибка.
 * Тогда человек увидел бы «Пароли не совпадают» только после того, как исправит всё остальное.
 * Параметр when включает такую проверку, как только у данных правильное строение, пусть сами значения ещё с ошибками.
 * Без проверки строения запрос с неполными данными, отправленный в обход формы, приводил бы к сбою вместо отказа.
 */
const onceShaped = (shape: z.ZodType) => ({ when: ({ value }: { value: unknown }) => shape.safeParse(value).success })
const string = z.string()

export const accountSchema = z
  .object({
    fullName: text('Напишите имя и фамилию', 80).refine((value) => !value || value.includes(' '), 'Напишите и имя, и фамилию'),
    position: text('Напишите должность или статус, например «магистрант»', 60),
    email,
    password: z
      .string()
      .min(1, 'Придумайте пароль')
      .min(8, 'Не короче 8 символов')
      .regex(/\p{L}/u, 'Добавьте хотя бы одну букву')
      .regex(/\d/, 'Добавьте хотя бы одну цифру'),
    confirmPassword: z.string().min(1, 'Повторите пароль'),
  })
  .refine(({ password, confirmPassword }) => !confirmPassword || password === confirmPassword, {
    ...onceShaped(z.looseObject({ password: string, confirmPassword: string })),
    path: ['confirmPassword'],
    error: 'Пароли не совпадают',
  })

export const talkSchema = z
  .object({
    title: text('Введите название доклада', 120).pipe(z.string().min(5, 'Название слишком короткое, нужно от 5 символов')),
    event: z.enum(eventNames, 'Выберите событие'),
    department: z.enum(departments, 'Выберите кафедру'),
    date: z.iso.date('Выберите дату').refine((value) => value > toIsoDate(new Date()), 'Дата должна быть не раньше завтра'),
    targetMinutes: minutes(5, 20),
    format: z.enum(formats, 'Выберите формат'),
    phone: z.string().trim(),
    summary: z.string().trim().min(100, 'Нужно не меньше 100 символов').max(1000, 'Не длиннее 1000 символов'),
  })
  .superRefine(({ event, targetMinutes, format, phone }, context) => {
    const limit = eventLimits[event]
    if (limit && targetMinutes > limit) {
      context.addIssue({ code: 'custom', path: ['targetMinutes'], message: `Для события «${event}» не больше ${limit} мин` })
    }
    // Телефон нужен только онлайн-докладчику: если связь прервётся, с ним свяжутся.
    if (format === 'online' && !/^\+?[\d\s()-]{10,18}$/.test(phone)) {
      context.addIssue({ code: 'custom', path: ['phone'], message: 'Для онлайн-доклада нужен телефон, например +7 700 000 00 00' })
    }
  }, onceShaped(z.looseObject({ event: string, format: string, phone: string })))

const coauthorSchema = z.object({
  fullName: text('Напишите имя и фамилию', 80),
  email,
  organization: text('Напишите организацию', 120),
})

const planItemSchema = z.object({
  title: text('Назовите часть доклада', 80),
  minutes: minutes(1, 20),
})

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const planTotal = (plan: Array<{ minutes: number }>) =>
  plan.reduce((sum, item) => sum + (Number.isFinite(item.minutes) ? item.minutes : 0), 0)

const applicationShape = z.looseObject({
  account: z.looseObject({ email: string }),
  talk: z.looseObject({}),
  coauthors: z.array(z.looseObject({ email: string })),
  plan: z.array(z.looseObject({})),
})

/** Вся заявка. Правила, которым нужны данные разных шагов, живут здесь, а не в схеме одного шага. */
export const applicationSchema = z
  .object({
    account: accountSchema,
    talk: talkSchema,
    coauthors: z.array(coauthorSchema).max(MAX_COAUTHORS, `Не больше ${MAX_COAUTHORS} соавторов`),
    plan: z
      .array(planItemSchema)
      .min(MIN_PLAN_ITEMS, `Нужно не меньше ${MIN_PLAN_ITEMS} частей`)
      .max(MAX_PLAN_ITEMS, `Не больше ${MAX_PLAN_ITEMS} частей`),
    consent: z.boolean().refine((value) => value, 'Без согласия заявку отправить нельзя'),
  })
  .superRefine(({ account, talk, coauthors, plan }, context) => {
    coauthors.forEach((coauthor, index) => {
      if (!coauthor.email.trim()) return
      const path = ['coauthors', index, 'email']
      if (same(coauthor.email, account.email)) {
        context.addIssue({ code: 'custom', path, message: 'Это почта докладчика, укажите почту соавтора' })
      } else if (coauthors.slice(0, index).some((other) => same(other.email, coauthor.email))) {
        context.addIssue({ code: 'custom', path, message: 'Эта почта уже указана у другого соавтора' })
      }
    })

    const total = planTotal(plan)
    if (total > talk.targetMinutes) {
      context.addIssue({
        code: 'custom',
        path: ['plan'],
        message: `План занимает ${total} мин, а регламент доклада ${talk.targetMinutes} мин`,
      })
    }
  }, onceShaped(applicationShape))

/** Значения в полях формы и проверенные данные отличаются: до проверки пустой выбор тоже допустим. */
export type ApplicationValues = z.input<typeof applicationSchema>
export type Application = z.output<typeof applicationSchema>
