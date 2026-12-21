// node lighthouse.mjs <base> <label> <outDir> — Lighthouse 13, мобильный профиль (CPU ×4, медленный 4G), 3 прогона.
// Пакет lighthouse в проект не добавлен: перед запуском выполните npm i --no-save lighthouse@13
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'
import { writeFileSync } from 'node:fs'
const [base, label, out] = process.argv.slice(2)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
async function cdpEval(port, expr, url) {
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
  let id = 0; const wait = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id) } }
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  await cmd('Page.enable'); await cmd('Page.navigate', { url }); await sleep(2500)
  await cmd('Runtime.evaluate', { expression: expr }); await sleep(300); ws.close()
}
const result = { label }
for (const [name, path, auth] of [['login', '/login', false], ['journal', '/journal', true]]) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-first-run'] })
  try {
    await cdpEval(chrome.port, auth ? `localStorage.setItem('slidecoach.token','demo-token')` : `localStorage.clear()`, base + path)
    const runs = []
    for (let i = 0; i < 3; i++) {
      const r = await lighthouse(base + path, { port: chrome.port, output: i === 0 ? 'html' : 'json', onlyCategories: ['performance'], disableStorageReset: true, logLevel: 'error' })
      const a = r.lhr.audits
      runs.push({ score: Math.round(r.lhr.categories.performance.score * 100), fcp: a['first-contentful-paint'].numericValue, lcp: a['largest-contentful-paint'].numericValue, tbt: a['total-blocking-time'].numericValue, si: a['speed-index'].numericValue, cls: a['cumulative-layout-shift'].numericValue, jsKb: (a['network-requests'].details.items.filter((x) => x.resourceType === 'Script').reduce((s, x) => s + x.transferSize, 0)) / 1024, dom: a['dom-size']?.numericValue })
      if (i === 0) writeFileSync(`${out}/lh-${label}-${name}.html`, r.report)
    }
    const pick = (k) => Math.round(median(runs.map((x) => x[k])) * 10) / 10
    result[name] = { score: pick('score'), fcpMs: pick('fcp'), lcpMs: pick('lcp'), tbtMs: pick('tbt'), siMs: pick('si'), cls: pick('cls'), jsKb: pick('jsKb'), domNodes: pick('dom'), runs }
  } finally { await chrome.kill() }
}
writeFileSync(`${out}/lh-${label}.json`, JSON.stringify(result, null, 1))
for (const n of ['login', 'journal']) { const { runs, ...rest } = result[n]; console.log(label, n, JSON.stringify(rest)) }
