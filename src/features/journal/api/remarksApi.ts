import type { HttpClient } from '@/shared/api/httpClient'
import type { Remark } from '../model/types'

export const remarksApi = (http: HttpClient) => ({
  getAll: (signal: AbortSignal) => http.get<Remark[]>('/remarks', signal),
})
