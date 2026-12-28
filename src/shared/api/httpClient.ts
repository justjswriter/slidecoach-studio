export class HttpError extends Error {
  readonly status: number
  /** Поле, из-за которого сервер отказал, если он его назвал. */
  readonly field?: string

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.field = field
  }
}

export interface HttpClient {
  get<T>(path: string, signal?: AbortSignal): Promise<T>
  post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T>
  patch<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T>
}

interface HttpClientOptions {
  baseUrl: string
  getToken: () => string | null
  onUnauthorized: () => void
  onForbidden: () => void
}

export function createHttpClient({ baseUrl, getToken, onUnauthorized, onForbidden }: HttpClientOptions): HttpClient {
  async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const token = getToken()
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`

    const response = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    }).catch((error: unknown) => {
      if (signal?.aborted) throw error
      throw new Error('Нет связи с сервером. Проверьте подключение.')
    })

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { message?: string; field?: string } | null
      // 401 при наличии токена означает, что сессия истекла, а не что введён неверный пароль.
      if (response.status === 401 && token) onUnauthorized()
      if (response.status === 403) onForbidden()
      throw new HttpError(response.status, payload?.message ?? `Ошибка сервера (${response.status})`, payload?.field)
    }

    return (await response.json()) as T
  }

  return {
    get: (path, signal) => request('GET', path, undefined, signal),
    post: (path, body, signal) => request('POST', path, body, signal),
    patch: (path, body, signal) => request('PATCH', path, body, signal),
  }
}
