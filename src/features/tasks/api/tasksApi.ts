import type { HttpClient } from '@/shared/api/httpClient'
import type { NewTask, Task, TaskStatus } from '../model/types'

export const tasksApi = (http: HttpClient) => ({
  getAll: () => http.get<Task[]>('/tasks'),
  create: (task: NewTask) => http.post<Task>('/tasks', task),
  setStatus: (id: string, status: TaskStatus) => http.patch<Task>(`/tasks/${id}`, { status }),
})
