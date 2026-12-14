export const taskStatuses = ['todo', 'in_progress', 'review', 'done'] as const
export type TaskStatus = (typeof taskStatuses)[number]

export const taskPriorities = ['high', 'medium', 'low'] as const
export type TaskPriority = (typeof taskPriorities)[number]

export interface Task {
  id: string
  talkId: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
}

export type NewTask = Omit<Task, 'id' | 'status'>

export const statusLabels: Record<TaskStatus, string> = {
  todo: 'К выполнению',
  in_progress: 'В работе',
  review: 'На проверке',
  done: 'Готово',
}

export const priorityLabels: Record<TaskPriority, string> = {
  high: 'Высокий',
  medium: 'Средний',
  low: 'Низкий',
}
