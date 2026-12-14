import type { HttpClient } from '@/shared/api/httpClient'
import type { Credentials, ProfileChanges, User } from '../model/types'

export const authApi = (http: HttpClient) => ({
  login: (credentials: Credentials) => http.post<{ token: string; user: User }>('/auth/login', credentials),
  getMe: () => http.get<User>('/auth/me'),
  updateMe: (changes: ProfileChanges) => http.patch<User>('/auth/me', changes),
})
