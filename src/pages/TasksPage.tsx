import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useTalks } from '@/features/talks'
import { TaskBoardContainer } from '@/features/tasks'

export function TasksPage() {
  const { talks } = useTalks()
  const [params] = useSearchParams()
  const talkOptions = useMemo(() => talks.map((talk) => ({ value: talk.id, label: talk.title })), [talks])

  return <TaskBoardContainer talkOptions={talkOptions} initialTalkId={params.get('talk') ?? ''} />
}
