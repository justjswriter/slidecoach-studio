import { TalksContainer, type Readiness } from '@/features/talks'
import { useTasks } from '@/features/tasks'

export function TalksPage() {
  const { tasks, status } = useTasks()

  function readinessOf(talkId: string): Readiness | null {
    if (status !== 'succeeded') return null
    const own = tasks.filter((task) => task.talkId === talkId)
    return { done: own.filter((task) => task.status === 'done').length, total: own.length }
  }

  return <TalksContainer readinessOf={readinessOf} hrefOf={(talkId) => `/tasks?talk=${talkId}`} />
}
