// node docs/assignment-4/tools/schema.mjs — время одной синхронной проверки и число серверных проверок в двух подходах
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { accountSchema, applicationSchema } = await vite.ssrLoadModule('/src/features/application/model/schema.ts')

const valuesWith = (coauthors, plan) => ({
  account: { fullName: 'Алия Серикова', position: 'Магистрант', email: 'aliya@example.com', password: 'slides2026', confirmPassword: 'slides2026' },
  talk: { title: 'Оценка темпа речи', event: 'Научный семинар', department: 'Анализ данных', date: '2099-01-01', targetMinutes: 20, format: 'online', phone: '+7 700 000 00 00', summary: 'а'.repeat(1000) },
  coauthors: Array.from({ length: coauthors }, (_, i) => ({ fullName: 'Имя Фамилия', email: `c${i}@example.com`, organization: 'AITU' })),
  plan: Array.from({ length: plan }, (_, i) => ({ title: `Часть ${i}`, minutes: 2 })),
  consent: true,
})

/** Медиана по 40 сериям: одиночный вызов слишком короткий, чтобы измерить его часами. */
function microseconds(run, calls = 2000) {
  for (let i = 0; i < 5000; i++) run()
  const series = Array.from({ length: 40 }, () => {
    const start = performance.now()
    for (let i = 0; i < calls; i++) run()
    return ((performance.now() - start) * 1000) / calls
  }).sort((a, b) => a - b)
  return Math.round(series[20] * 10) / 10
}

const typical = valuesWith(1, 3), largest = valuesWith(4, 8)
const broken = { ...typical, account: { ...typical.account, fullName: '', confirmPassword: 'другой' } }
if (!applicationSchema.safeParse(largest).success || applicationSchema.safeParse(broken).success) throw new Error('Неверные тестовые данные')

const result = {
  unit: 'мкс на одну проверку, медиана',
  email: microseconds(() => accountSchema.shape.email.safeParse('aliya@example.com')),
  accountStep: microseconds(() => accountSchema.safeParse(typical.account)),
  typical: microseconds(() => applicationSchema.safeParse(typical)),
  largest: microseconds(() => applicationSchema.safeParse(largest)),
  withErrors: microseconds(() => applicationSchema.safeParse(broken)),
}

// Если бы запрос к серверу был частью схемы, он уходил бы при каждом запуске схемы, даже когда меняется другое поле.
let naive = 0
const naiveSchema = accountSchema.shape.email.refine(async () => { naive += 1; return true })
const form = { email: '', password: '', confirmPassword: '' }
for (const [field, text] of [['email', 'aliya@example.com'], ['password', 'slides2026'], ['confirmPassword', 'slides2026']]) {
  for (const letter of text) { form[field] += letter; await naiveSchema.safeParseAsync(form.email) }
}
result.serverCallsIfInsideSchema = naive

console.log(result)
writeFileSync(new URL('../results/schema.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
await vite.close()
