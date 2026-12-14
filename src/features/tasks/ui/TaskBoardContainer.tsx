import { useCallback, useMemo, useState } from 'react'
import { useDebounce } from '@/shared/hooks'
import { toIsoDate } from '@/shared/lib/dates'
import { useAppDispatch } from '@/shared/store'
import { AsyncView, Button, Modal, PageHeader, type SelectOption } from '@/shared/ui'
import { filterTasks, useBoardFilters } from '../model/boardFilters'
import { createTask, moveTask } from '../model/tasksSlice'
import type { NewTask, TaskStatus } from '../model/types'
import { useTasks } from '../model/useTasks'
import { BoardFiltersBar } from './BoardFiltersBar'
import { BoardFiltersProvider } from './BoardFiltersProvider'
import { TaskBoard } from './TaskBoard'
import { TaskForm } from './TaskForm'

interface TaskBoardContainerProps {
  talkOptions: SelectOption[]
  initialTalkId: string
}

export function TaskBoardContainer({ talkOptions, initialTalkId }: TaskBoardContainerProps) {
  return (
    <BoardFiltersProvider initialTalkId={initialTalkId}>
      <Board talkOptions={talkOptions} />
    </BoardFiltersProvider>
  )
}

function Board({ talkOptions }: { talkOptions: SelectOption[] }) {
  const dispatch = useAppDispatch()
  const { tasks, status, error, reload } = useTasks()
  const filters = useBoardFilters()
  const search = useDebounce(filters.search)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const { talkId, priority } = filters
  const visibleTasks = useMemo(
    () => filterTasks(tasks, { search, talkId, priority }),
    [tasks, search, talkId, priority],
  )

  const talkTitleOf = useCallback(
    (id: string) => talkOptions.find((option) => option.value === id)?.label ?? 'Без выступления',
    [talkOptions],
  )

  function handleMove(id: string, nextStatus: TaskStatus) {
    const task = tasks.find((item) => item.id === id)
    if (task && task.status !== nextStatus) void dispatch(moveTask({ id, status: nextStatus }))
  }

  function closeForm() {
    setIsFormOpen(false)
    setFormError(null)
  }

  async function handleCreate(task: NewTask) {
    const result = await dispatch(createTask(task))
    if (createTask.fulfilled.match(result)) closeForm()
    else setFormError(result.error.message ?? 'Не удалось сохранить')
  }

  return (
    <>
      <PageHeader
        title="Задачи подготовки"
        description="Перетащите карточку в другую колонку или смените статус в самой карточке."
        action={
          <Button onClick={() => setIsFormOpen(true)} disabled={talkOptions.length === 0}>
            Новая задача
          </Button>
        }
      />
      <BoardFiltersBar talkOptions={talkOptions} />
      <AsyncView
        status={status}
        error={error}
        onRetry={reload}
        isEmpty={visibleTasks.length === 0}
        emptyText="Под эти фильтры не подходит ни одна задача."
      >
        <TaskBoard tasks={visibleTasks} today={toIsoDate(new Date())} talkTitleOf={talkTitleOf} onMove={handleMove} />
      </AsyncView>
      {isFormOpen && (
        <Modal title="Новая задача" onClose={closeForm}>
          <TaskForm talkOptions={talkOptions} defaultTalkId={talkId} error={formError} onSubmit={handleCreate} />
        </Modal>
      )}
    </>
  )
}
