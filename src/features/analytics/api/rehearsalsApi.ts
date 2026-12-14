import type { HttpClient } from '@/shared/api/httpClient'
import type { Rehearsal } from '../model/types'

export const rehearsalsApi = (http: HttpClient) => ({
  getByTalk: (talkId: string, signal: AbortSignal) =>
    http.get<Rehearsal[]>(talkId ? `/rehearsals?talkId=${encodeURIComponent(talkId)}` : '/rehearsals', signal),
})
