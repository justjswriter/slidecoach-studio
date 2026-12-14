import { DashboardContainer } from '@/features/analytics'
import { useTalks } from '@/features/talks'
import { useTasks } from '@/features/tasks'
import { mergeLoads } from '@/shared/lib/mergeLoads'
import { AsyncView } from '@/shared/ui'

/** Страница связывает три модуля: сами они друг о друге не знают. */
export function DashboardPage() {
  const talks = useTalks()
  const tasks = useTasks()
  const { status, error, reload } = mergeLoads(talks, tasks)

  return (
    <AsyncView status={status} error={error} onRetry={reload}>
      <DashboardContainer talks={talks.talks} tasks={tasks.tasks} />
    </AsyncView>
  )
}
