import type { HttpClient } from '@/shared/api/httpClient'

export interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (error: Error) => void
}

/** Promise, которым тест управляет вручную: так проверяется порядок ответов сервера. */
export function deferred<T>(): Deferred<T> {
  let resolve!: Deferred<T>['resolve']
  let reject!: Deferred<T>['reject']
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, resolve, reject }
}

export function createFakeHttp(overrides: Partial<Record<keyof HttpClient, (...args: never[]) => unknown>>): HttpClient {
  const unexpected = () => Promise.reject(new Error('Неожиданный запрос'))
  return { get: unexpected, post: unexpected, patch: unexpected, ...overrides } as HttpClient
}
