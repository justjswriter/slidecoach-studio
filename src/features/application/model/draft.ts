import { z } from 'zod'
import { storageKeys } from '@/shared/config/storageKeys'
import { steps } from './steps'
import type { ApplicationValues } from './schema'

export const emptyValues: ApplicationValues = {
  account: { fullName: '', position: '', email: '', password: '', confirmPassword: '' },
  talk: {
    title: '',
    event: '' as ApplicationValues['talk']['event'],
    department: '' as ApplicationValues['talk']['department'],
    date: '',
    targetMinutes: 10,
    format: 'onsite',
    phone: '',
    summary: '',
  },
  coauthors: [],
  plan: [
    { title: 'Введение', minutes: 2 },
    { title: 'Метод и результаты', minutes: 6 },
    { title: 'Выводы', minutes: 2 },
  ],
  consent: false,
}

const text = z.string()
const number = z.number().nullable().transform((value) => value ?? Number.NaN)

/** Только форма данных, без правил: черновик может быть незаполненным, но не должен сломать страницу. */
const draftSchema = z.object({
  furthest: z.number().int().min(0).max(steps.length - 1),
  values: z.object({
    account: z.object({ fullName: text, position: text, email: text }),
    talk: z.object({ title: text, event: text, department: text, date: text, targetMinutes: number, format: text, phone: text, summary: text }),
    coauthors: z.array(z.object({ fullName: text, email: text, organization: text })),
    plan: z.array(z.object({ title: text, minutes: number })),
  }),
})

export interface Draft {
  furthest: number
  values: ApplicationValues
}

/** Черновик живёт до закрытия вкладки. Пароль в него не попадает: хранить его в браузере нельзя. */
export const draftStorage = {
  read(): Draft | null {
    try {
      const { furthest, values } = draftSchema.parse(JSON.parse(sessionStorage.getItem(storageKeys.applicationDraft) ?? ''))
      const talk = values.talk as ApplicationValues['talk']
      return { furthest, values: { ...emptyValues, ...values, talk, account: { ...emptyValues.account, ...values.account } } }
    } catch {
      return null
    }
  },
  write({ furthest, values }: Draft) {
    const { fullName, position, email } = values.account
    const { talk, coauthors, plan } = values
    const draft = { furthest, values: { account: { fullName, position, email }, talk, coauthors, plan } }
    sessionStorage.setItem(storageKeys.applicationDraft, JSON.stringify(draft))
  },
  clear: () => sessionStorage.removeItem(storageKeys.applicationDraft),
}
