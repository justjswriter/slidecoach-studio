import { delay, HttpResponse, type DefaultBodyType, type PathParams, type StrictRequest } from 'msw'
import type { User } from '@/features/auth'
import { hasPermission, type Permission } from '@/shared/access'
import { storageKeys } from '@/shared/config/storageKeys'
import { mockDb, tokenOf } from './db'

export const failure = (status: number, message: string, field?: string) =>
  HttpResponse.json({ message, field }, { status })

export function areErrorsSimulated() {
  const settings = JSON.parse(localStorage.getItem(storageKeys.settings) ?? '{}') as { simulateErrors?: boolean }
  return settings.simulateErrors === true
}

interface ResolverInfo {
  request: StrictRequest<DefaultBodyType>
  params: PathParams
}

interface SecuredContext extends ResolverInfo {
  user: User
  query: URLSearchParams
}

/**
 * Общие проверки «сервера»: задержка сети, вход (401), право (403), имитация сбоя (500).
 * Сервер проверяет права сам и не полагается на то, что интерфейс спрятал кнопку.
 */
export function secured(permission: Permission | null, resolve: (context: SecuredContext) => Response | Promise<Response>) {
  return async ({ request, params }: ResolverInfo) => {
    await delay()
    const token = request.headers.get('Authorization')?.replace('Bearer ', '')
    const user = mockDb.read().users.find((item) => tokenOf(item.id) === token)
    if (!user) return failure(401, 'Сессия истекла, войдите снова')
    if (permission && !hasPermission(user.role, permission)) return failure(403, 'Недостаточно прав для этого действия')

    const isSessionCheck = request.method === 'GET' && request.url.endsWith('/auth/me')
    if (areErrorsSimulated() && !isSessionCheck) {
      return failure(500, 'Сервер временно недоступен (имитация ошибки)')
    }
    return resolve({ request, params, user, query: new URL(request.url).searchParams })
  }
}
