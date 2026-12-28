import type { HttpClient } from '@/shared/api/httpClient'
import type { Application } from '../model/schema'

export type UniqueField = 'email' | 'title'

export interface SubmittedApplication {
  id: string
  title: string
  email: string
}

export const applicationApi = (http: HttpClient) => ({
  checkAvailability: (field: UniqueField, value: string, signal: AbortSignal) =>
    http.get<{ isAvailable: boolean }>(`/availability?${new URLSearchParams({ field, value })}`, signal),
  submit: (application: Application) => http.post<SubmittedApplication>('/applications', application),
})
