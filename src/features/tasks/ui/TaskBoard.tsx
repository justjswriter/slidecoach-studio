import { useState, type DragEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { statusLabels, taskStatuses, type Task, type TaskStatus } from '../model/types'
import { TaskCard } from './TaskCard'
import styles from './tasks.module.css'

interface TaskBoardProps {
  tasks: Task[]
  today: string
  talkTitleOf: (talkId: string) => string
  onMove: (id: string, status: TaskStatus) => void
}

/** Презентационный компонент: ничего не знает о Redux и сервере. */
export function TaskBoard({ tasks, today, talkTitleOf, onMove }: TaskBoardProps) {
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null)

  function handleDrop(event: DragEvent, status: TaskStatus) {
    event.preventDefault()
    setDropTarget(null)
    onMove(event.dataTransfer.getData('text/plain'), status)
  }

  return (
    <div className={styles.board}>
      {taskStatuses.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status)
        return (
          <section
            key={status}
            aria-label={statusLabels[status]}
            className={cn(styles.column, dropTarget === status && styles.dropTarget)}
            onDragOver={(event) => {
              event.preventDefault()
              setDropTarget(status)
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(event) => handleDrop(event, status)}
          >
            <h2>
              {statusLabels[status]} <span>{columnTasks.length}</span>
            </h2>
            <ul>
              {columnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  talkTitle={talkTitleOf(task.talkId)}
                  isOverdue={task.status !== 'done' && task.dueDate < today}
                  onMove={onMove}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
