// Управляет отдельным headless Chrome через DevTools Protocol. Общая часть скриптов measure.mjs.
import { spawn } from 'node:child_process'
import { writeFileSync, rmSync } from 'node:fs'
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export async function open({ width = 1366, height = 860, dpr = 2, dir }) {
  const port = 9400 + Math.floor(Math.random() * 400), prof = `${dir}/prof-${port}`
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${prof}`, '--no-first-run', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
  let page; for (let i = 0; i < 200 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page') } catch {} await sleep(50) }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
  let id = 0; const wait = new Map(); const requests = []; const errors = []
  ws.onmessage = (e) => { const m = JSON.parse(e.data)
    if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id) }
    else if (m.method === 'Network.requestWillBeSent') requests.push({ id: m.params.requestId, url: m.params.request.url, method: m.params.request.method, state: 'sent' })
    else if (m.method === 'Network.responseReceived') { const r = requests.findLast((x) => x.id === m.params.requestId); if (r) { r.state = 'done'; r.status = m.params.response.status } }
    else if (m.method === 'Network.loadingFailed') { const r = requests.findLast((x) => x.id === m.params.requestId); if (r) { r.state = m.params.canceled ? 'canceled' : 'failed' } }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ')) }
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const js = async (x) => { const r = (await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value }
  const until = async (x, what = x, ms = 15000) => { const t = Date.now(); for (;;) { try { const v = await js(x); if (v) return v } catch {} if (Date.now() - t > ms) throw new Error('не дождалась: ' + what + '\n' + (await js('location.href+"\\n"+document.body.innerText.slice(0,800)'))); await sleep(40) } }
  const seen = (text) => until(`document.body.innerText.includes(${JSON.stringify(text)})`, text)
  const size = (w, h, mobile = false) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile })
  const find = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => ${text === undefined ? 'true' : `(e.getAttribute('aria-label') ?? e.textContent).trim().includes(${JSON.stringify(text)})`} )`
  const click = async (sel, text) => { await until(`!!${find(sel, text)}`, `${sel} ${text ?? ''}`); await js(`${find(sel, text)}.scrollIntoView({block:'center'})`)
    const b = await js(`(()=>{const r=${find(sel, text)}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
    for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 }) }
  const labelled = (label) => `(()=>{const l=[...document.querySelectorAll('label')].find((x)=>x.textContent.trim().startsWith(${JSON.stringify(label)}));return l&&(l.control??document.getElementById(l.htmlFor))})()`
  const focus = async (label) => { await until(`!!${labelled(label)}`, 'поле ' + label); await js(`(()=>{const e=${labelled(label)};e.scrollIntoView({block:'center'});e.focus();e.select?.()})()`) }
  const key = async (k, code, extra = {}) => { for (const type of ['keyDown', 'keyUp']) await cmd('Input.dispatchKeyEvent', { type, key: k, code: code ?? k, ...extra }) }
  const type = async (label, text, delay = 40) => { await focus(label); for (const ch of text) { await cmd('Input.insertText', { text: ch }); await sleep(delay) } }
  const select = async (label, value) => { await until(`!!${labelled(label)}`, 'список ' + label); await js(`(()=>{const e=${labelled(label)};const s=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;s.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('change',{bubbles:true}))})()`) }
  const setValue = async (label, value) => { await until(`!!${labelled(label)}`, 'поле ' + label); await js(`(()=>{const e=${labelled(label)};const s=Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set;s.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('blur',{bubbles:true}))})()`) }
  const shot = async (name, clip) => writeFileSync(`${dir}/${name}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).result.data, 'base64'))
  const go = async (url) => { await cmd('Page.navigate', { url }); await sleep(150) }
  await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Network.enable'); await size(width, height)
  const close = () => { ws.close(); chrome.kill(); setTimeout(() => rmSync(prof, { recursive: true, force: true }), 500) }
  return { cmd, js, until, seen, size, click, type, select, setValue, focus, key, shot, go, requests, errors, close }
}
