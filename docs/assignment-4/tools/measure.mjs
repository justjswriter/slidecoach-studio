// node docs/assignment-4/tools/measure.mjs http://localhost:4173 — отклик полей (процессор ×4) и число запросов
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { open, sleep } from './chrome.mjs'

const base = process.argv[2] ?? 'http://localhost:4173'
const page = await open({ dir: mkdtempSync(`${tmpdir()}/slidecoach-`) })
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? null
const step = (name) => page.until(`document.querySelector('h2')?.textContent === ${JSON.stringify(name)}`, name)

/** Вводит текст настоящими нажатиями и возвращает время работы обработчиков каждого нажатия. */
async function typeAndMeasure(label, text, pause) {
  await page.focus(label)
  await page.js(`window.__times = []; window.__late = []`)
  for (const letter of text) {
    await page.key(letter, '', { text: letter })
    await sleep(pause)
  }
  const times = await page.js('window.__times')
  return { keys: text.length, medianMs: median(times), maxMs: Math.max(...times) }
}

try {
  // Время от события ввода до следующего кадра: обработчики React Hook Form, проверка схемы, рендер.
  await page.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__times = []
    document.addEventListener('beforeinput', () => {
      const start = performance.now()
      requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => __times.push(Math.round((performance.now() - start) * 10) / 10); c.port2.postMessage(0) })
    }, true)` })
  const result = { cpuThrottling: 4 }
  await page.go(base + '/register'); await step('Учётная запись')
  await page.cmd('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.click('button', 'Далее'); await sleep(500)
  page.requests.length = 0
  await page.type('Имя и фамилия', 'Алия Серикова', 10); await page.type('Должность', 'Магистрант', 10)
  result.email = await typeAndMeasure('Электронная почта', 'aliya@example.com', 90)
  result.password = await typeAndMeasure('Пароль', 'slides2026', 90)
  await page.type('Повторите пароль', 'slides2026', 60)
  await page.seen('Почта свободна'); await sleep(800)
  result.serverCallsOnFirstStep = page.requests.filter(({ url }) => url.includes('/api/availability')).length
  await page.click('button', 'Далее'); await step('Доклад')
  result.summary = await typeAndMeasure('Краткое содержание', 'Short text about the pace of speech. '.repeat(3), 50)
  console.log(result)
  writeFileSync(new URL('../results/browser.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
} finally {
  page.close()
}
