import type { HttpClient } from '@/shared/api/httpClient'
import type { NewTalk, Talk } from '../model/types'

export const talksApi = (http: HttpClient) => ({
  getAll: () => http.get<Talk[]>('/talks'),
  create: (talk: NewTalk) => http.post<Talk>('/talks', talk),
})
