import type { FieldErrors } from 'react-hook-form'
import { applicationSchema, type ApplicationValues } from './schema'

/** Порядок шагов. id совпадает с частью адреса и с разделом данных формы, кроме последнего шага. */
export const steps = [
  { id: 'account', title: 'Учётная запись', fields: ['account'] },
  { id: 'talk', title: 'Доклад', fields: ['talk'] },
  { id: 'coauthors', title: 'Соавторы', fields: ['coauthors'] },
  { id: 'plan', title: 'План выступления', fields: ['plan'] },
  { id: 'review', title: 'Проверка и отправка', fields: ['consent'] },
] as const satisfies ReadonlyArray<{ id: string; title: string; fields: ReadonlyArray<keyof ApplicationValues> }>

export type StepId = (typeof steps)[number]['id']

export const stepIndexOf = (id: string | undefined) => steps.findIndex((step) => step.id === id)

/** Первый шаг, в данных которого есть ошибка, или -1. */
export const firstInvalidStep = (errors: FieldErrors<ApplicationValues>) =>
  steps.findIndex(({ fields }) => fields.some((field) => errors[field]))

/** Шаги, данные которых сейчас не проходят проверку. Нужны индикатору и списку ошибок перед отправкой. */
export function invalidStepsOf(values: ApplicationValues): StepId[] {
  const result = applicationSchema.safeParse(values)
  if (result.success) return []
  const sections = new Set(result.error.issues.map(({ path }) => path[0]))
  return steps.filter(({ fields }) => fields.some((field) => sections.has(field))).map(({ id }) => id)
}
