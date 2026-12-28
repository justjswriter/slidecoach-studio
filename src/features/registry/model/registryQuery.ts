import { reviewStatuses, type ReviewStatus } from './types'

export const registrySorts = ['date', 'title', 'speaker'] as const
export type RegistrySort = (typeof registrySorts)[number]

export interface RegistryQuery {
  q: string
  status: ReviewStatus | ''
  department: string
  sort: RegistrySort
  dir: 'asc' | 'desc'
  page: number
}

export const defaultQuery: RegistryQuery = { q: '', status: '', department: '', sort: 'date', dir: 'asc', page: 1 }

const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | undefined =>
  allowed.find((item) => item === value)

/** Адрес может прийти откуда угодно, поэтому неизвестные значения заменяются значениями по умолчанию. */
export function parseRegistryQuery(params: URLSearchParams): RegistryQuery {
  const page = Number(params.get('page'))
  return {
    q: params.get('q') ?? '',
    status: oneOf(reviewStatuses, params.get('status')) ?? '',
    department: params.get('department') ?? '',
    sort: oneOf(registrySorts, params.get('sort')) ?? defaultQuery.sort,
    dir: params.get('dir') === 'desc' ? 'desc' : 'asc',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

/** В адрес попадает только то, что отличается от значений по умолчанию: ссылка остаётся короткой. */
export function toSearchParams(query: RegistryQuery): URLSearchParams {
  const params = new URLSearchParams()
  for (const key of ['q', 'status', 'department', 'sort', 'dir', 'page'] as const) {
    if (query[key] !== defaultQuery[key]) params.set(key, String(query[key]))
  }
  return params
}

/** Ключ запроса: одинаковый у одинаковых по смыслу адресов, даже если параметры стоят в другом порядке. */
export const queryKeyOf = (query: RegistryQuery) => toSearchParams({ ...query, q: query.q.trim() }).toString()
