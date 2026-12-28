import type { Role } from '@/shared/access'
import type { HttpClient } from '@/shared/api/httpClient'
import type { Account } from '../model/types'

export const usersApi = (http: HttpClient) => ({
  getAll: () => http.get<Account[]>('/users'),
  setRole: (id: string, role: Role) => http.patch<Account>(`/users/${encodeURIComponent(id)}`, { role }),
})
