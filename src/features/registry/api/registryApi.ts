import type { HttpClient } from '@/shared/api/httpClient'
import type { RegistryPage, RegistryTalk, ReviewDecision } from '../model/types'

export const registryApi = (http: HttpClient) => ({
  getPage: (queryKey: string, signal: AbortSignal) =>
    http.get<RegistryPage>(queryKey ? `/registry?${queryKey}` : '/registry', signal),
  getOne: (id: string, signal: AbortSignal) => http.get<RegistryTalk>(`/registry/${encodeURIComponent(id)}`, signal),
  review: (id: string, decision: ReviewDecision, comment: string) =>
    http.post<RegistryTalk>(`/registry/${encodeURIComponent(id)}/review`, { decision, comment }),
})
