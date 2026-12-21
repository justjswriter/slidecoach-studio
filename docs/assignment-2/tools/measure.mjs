// node measure.mjs <base> <label> <outDir>  — замеры журнала в отдельном headless Chrome (CPU ×4)
import { spawn } from 'node:child_process'
import { writeFileSync, rmSync, mkdirSync } from 'node:fs'
const [base, label, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const PORT = 9400 + Math.floor(Math.random() * 300), prof = `${out}/prof-${label}`
rmSync(prof, { recursive: true, force: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${prof}`, '--no-first-run', '--window-size=1366,900', `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const poll = async (f, what, ms = 20000) => { const t = Date.now(); for (;;) { try { const v = await f(); if (v) return v } catch {} if (Date.now() - t > ms) throw new Error('not reached: ' + what); await sleep(30) } }
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const r1 = (x) => Math.round(x * 10) / 10
const res = { label, base }
try {
  const page = await poll(async () => (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((p) => p.type === 'page'), 'chrome')
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
  let id = 0; const wait = new Map(), net = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id) }
    else if (m.method === 'Network.responseReceived') net.set(m.params.requestId, { url: m.params.response.url, type: m.params.type })
    else if (m.method === 'Network.loadingFinished' && net.has(m.params.requestId)) net.get(m.params.requestId).bytes = m.params.encodedDataLength }
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const js = async (x) => { const r = (await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value }
  const shot = async (n) => writeFileSync(`${out}/${label}-${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'))
  await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Network.enable')
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false })
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__perf = { events: [], longtasks: [], rowsAt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) __perf.events.push({ name: e.name, start: e.startTime, dur: e.duration }) }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) __perf.longtasks.push({ start: e.startTime, dur: e.duration }) }).observe({ type: 'longtask', buffered: true });
    (function check() { if (document.querySelector('[data-journal-row]')) { __perf.rowsAt = performance.now() } else requestAnimationFrame(check) })();` })

  // 1. JS при первом открытии страницы входа (кэш выключен)
  await cmd('Network.setCacheDisabled', { cacheDisabled: true })
  net.clear()
  await cmd('Page.navigate', { url: base + '/login' })
  await poll(() => js(`!!document.querySelector('button[type=submit]')`), 'login form')
  await sleep(500)
  const scripts = [...net.values()].filter((n) => n.type === 'Script')
  res.loginJs = { files: scripts.map((s) => s.url.split('/').pop()), kb: r1(scripts.reduce((a, s) => a + (s.bytes ?? 0), 0) / 1024) }
  await cmd('Network.setCacheDisabled', { cacheDisabled: false })
  await js(`localStorage.setItem('slidecoach.token', 'demo-token')`)

  // 2. Открытие журнала, 5 раз (CPU ×4)
  await cmd('Emulation.setCPUThrottlingRate', { rate: 4 })
  const meter = () => js(`(() => { const m = document.querySelector('[data-commits]'); return m && { commits: +m.dataset.commits, total: +m.dataset.totalMs, last: +m.dataset.lastMs, rows: +m.dataset.rows } })()`)
  const loads = []
  for (let i = 0; i < 5; i++) {
    net.clear()
    await cmd('Page.navigate', { url: base + '/journal' })
    await poll(() => js(`__perf.rowsAt > 0`), 'rows', 60000)
    await sleep(1500)
    const p = await js(`({ rowsAt: __perf.rowsAt, tbt: __perf.longtasks.reduce((a, t) => a + Math.max(0, t.dur - 50), 0), longest: Math.max(0, ...__perf.longtasks.map((t) => t.dur)) })`)
    const m = await meter()
    loads.push({ rowsAt: p.rowsAt, tbt: p.tbt, longest: p.longest, mountMs: m.total, commits: m.commits, rows: m.rows })
    if (i === 0) res.journalJs = [...net.values()].filter((n) => n.type === 'Script').map((s) => s.url.split('/').pop())
  }
  res.load = { rowsVisibleMs: r1(median(loads.map((l) => l.rowsAt))), blockingMs: r1(median(loads.map((l) => l.tbt))), longestTaskMs: r1(median(loads.map((l) => l.longest))), mountRenderMs: r1(median(loads.map((l) => l.mountMs))), raw: loads }
  await shot('loaded')

  // 3. DOM и память
  await cmd('HeapProfiler.enable'); await cmd('HeapProfiler.collectGarbage')
  const heap = (await cmd('Runtime.getHeapUsage')).result
  res.dom = await js(`({ nodes: document.getElementsByTagName('*').length, rows: document.querySelectorAll('[data-journal-row]').length })`)
  res.heapMb = r1(heap.usedSize / 1048576)

  // помощники взаимодействия
  const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  const click = async (sel) => { const { x, y } = await center(sel); await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }) }
  const key = async (k) => k === 'Backspace'
    ? (await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }), await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }))
    : (await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k, unmodifiedText: k }), await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: k }))
  async function measure(action) {
    const before = await meter(); const t0 = await js('performance.now()')
    await action()
    await poll(async () => (await meter()).commits > before.commits, 'commit', 30000).catch(() => null)
    await js('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))))')
    const after = await meter()
    const ev = await js(`Math.max(0, ...__perf.events.filter((e) => e.start >= ${t0}).map((e) => e.dur))`)
    return { renderMs: after.total - before.total, commits: after.commits - before.commits, eventMs: ev, rows: after.rows }
  }
  const summarize = (list) => ({ renderMedianMs: r1(median(list.map((x) => x.renderMs))), renderMaxMs: r1(Math.max(...list.map((x) => x.renderMs))), responseMedianMs: r1(median(list.map((x) => x.eventMs))), responseMaxMs: r1(Math.max(...list.map((x) => x.eventMs))), n: list.length })

  // 4. Ввод в поиск: «защита» и стирание, 3 раза = 36 нажатий
  const typing = []
  await click('input[type=search]')
  for (let rep = 0; rep < 3; rep++) {
    for (const ch of 'защита') typing.push(await measure(() => key(ch)))
    if (rep === 0) await shot('search')
    for (let i = 0; i < 6; i++) typing.push(await measure(() => key('Backspace')))
  }
  res.typing = summarize(typing)

  // 5. Отметка «Разобрано» у первой строки, 10 раз
  const toggles = []
  for (let i = 0; i < 10; i++) toggles.push(await measure(() => click('[data-journal-row] input[type=checkbox]')))
  res.toggle = summarize(toggles)

  // 6. Сортировка по выступлению, 6 раз
  const sorts = []
  for (let i = 0; i < 6; i++) sorts.push(await measure(() => click('button[aria-label="Сортировать: Выступление"]')))
  res.sort = summarize(sorts)
  await click('button[aria-label="Сортировать: Дата"]'); await sleep(800)

  // 7. Прокрутка списка: 20 шагов по 400 px
  const before = await meter(); await js(`__perf.longtasks.length = 0`)
  const body = await center('[role=list]')
  for (let i = 0; i < 20; i++) { await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: body.x, y: body.y, deltaX: 0, deltaY: 400 }); await sleep(120) }
  await sleep(500)
  const after = await meter()
  res.scroll = { renderMs: r1(after.total - before.total), commits: after.commits - before.commits, blockingMs: r1(await js(`__perf.longtasks.reduce((a, t) => a + Math.max(0, t.dur - 50), 0)`)) }
  await shot('scrolled')
  res.errors = await js(`window.__errors ?? []`)
} catch (e) { res.failed = e.message } finally { chrome.kill() }
writeFileSync(`${out}/${label}.json`, JSON.stringify(res, null, 1))
const { raw, ...load } = res.load ?? {}
console.log(JSON.stringify({ ...res, load }, null, 1))
setTimeout(() => process.exit(0), 300)
