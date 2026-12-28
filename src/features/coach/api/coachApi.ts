import type { Report, SessionDetail, SessionStatus, SessionSummary, SlideConcepts, SlideFlags } from '../model/types'

/** Сервер системы доступен через прокси Vite: /coach-server → http://127.0.0.1:8765. Адреса /coach — страницы приложения. */
export const COACH_BASE = '/coach-server'

async function request<T>(path: string, init: RequestInit = {}, allowMissing = false): Promise<T | null> {
  const response = await fetch(COACH_BASE + path, init).catch((error: unknown) => {
    if (init.signal?.aborted) throw error
    throw new Error('Сервер системы не отвечает. Запустите его: .venv/bin/python server.py')
  })
  if (response.status === 502 || response.status === 504) {
    throw new Error('Сервер системы не запущен. Запустите его: .venv/bin/python server.py')
  }
  if (allowMissing && response.status === 404) return null
  if (!response.ok) throw new Error(`Ошибка сервера системы (${response.status})`)
  return (await response.json()) as T
}

async function required<T>(path: string, init?: RequestInit): Promise<T> {
  return (await request<T>(path, init)) as T
}

export const coachApi = {
  sessions: (signal?: AbortSignal) => required<SessionSummary[]>('/api/sessions', { signal }),
  session: (id: string, signal?: AbortSignal) => required<SessionDetail>(`/api/sessions/${encodeURIComponent(id)}`, { signal }),
  create: (form: FormData) => required<SessionSummary>('/api/sessions', { method: 'POST', body: form }),
  saveSetup: (id: string, setup: { concepts: SlideConcepts; flags: SlideFlags }) =>
    required<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(id)}/setup`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(setup),
    }),
  status: (id: string, signal?: AbortSignal) => required<SessionStatus>(`/api/sessions/${encodeURIComponent(id)}/status`, { signal }),
  /** null — отчёта ещё нет: по этому выступлению не было репетиции. */
  report: (id: string, signal?: AbortSignal) => request<Report>(`/api/sessions/${encodeURIComponent(id)}/report`, { signal }, true),
}

export const fileUrl = (id: string, name: string) => `${COACH_BASE}/files/${encodeURIComponent(id)}/${name}`
export const slideUrl = (id: string, slide: number) => fileUrl(id, `slide_${slide}.png`)
export const traceUrl = (id: string) => `${COACH_BASE}/api/sessions/${encodeURIComponent(id)}/trace`
export const liveSocketUrl = (id: string) =>
  `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${COACH_BASE}/ws/live/${encodeURIComponent(id)}`
