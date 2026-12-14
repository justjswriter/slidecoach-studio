import { cn } from '@/shared/lib/cn'
import { formatDate } from '@/shared/lib/dates'
import { priorityLabels, statusLabels, taskStatuses, type Task, type TaskStatus } from '../model/types'
import styles from './tasks.module.css'

interface TaskCardProps {
  task: Task
  talkTitle: string
  isOverdue: boolean
  onMove: (id: string, status: TaskStatus) => void
}

export function TaskCard({ task, talkTitle, isOverdue, onMove }: TaskCardProps) {
  return (
    <li
      className={styles.card}
      draggable
      onDragStart={(event) => event.dataTransfer.setData('text/plain', task.id)}
    >
      <p className={styles.talk}>{talkTitle}</p>
      <h3>{task.title}</h3>
      <p className={styles.meta}>
        <span className={cn(isOverdue && styles.overdue)}>
          {isOverdue ? 'Просрочено: ' : 'До '}
          {formatDate(task.dueDate)}
        </span>
        <span>{priorityLabels[task.priority]} приоритет</span>
      </p>
      <select
        aria-label={`Статус задачи «${task.title}»`}
        value={task.status}
        onChange={(event) => onMove(task.id, event.target.value as TaskStatus)}
      >
        {taskStatuses.map((status) => (
          <option key={status} value={status}>
            {statusLabels[status]}
          </option>
        ))}
      </select>
    </li>
  )
}
