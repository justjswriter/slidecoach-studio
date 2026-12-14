import { useMemo, useState } from 'react'
import { toIsoDate } from '@/shared/lib/dates'
import { AsyncView, PageHeader, SelectField } from '@/shared/ui'
import type { TalkInput, TaskInput } from '../model/types'
import { useRehearsals } from '../model/useRehearsals'
import { Dashboard } from './Dashboard'
import styles from './analytics.module.css'

interface DashboardContainerProps {
  talks: TalkInput[]
  tasks: TaskInput[]
}

export function DashboardContainer({ talks, tasks }: DashboardContainerProps) {
  const [talkId, setTalkId] = useState('')
  const { rehearsals, status, error, reload } = useRehearsals(talkId)

  const visibleTalks = useMemo(() => talks.filter((talk) => !talkId || talk.id === talkId), [talks, talkId])
  const visibleTasks = useMemo(() => tasks.filter((task) => !talkId || task.talkId === talkId), [tasks, talkId])

  return (
    <>
      <PageHeader
        title="Аналитика репетиций"
        description="Показатели демонстрационные: их отдаёт учебный mock API."
        action={
          <div className={styles.filter}>
            <SelectField
              label="Выступление"
              value={talkId}
              onChange={(event) => setTalkId(event.target.value)}
              options={[
                { value: '', label: 'Все выступления' },
                ...talks.map((talk) => ({ value: talk.id, label: talk.title })),
              ]}
            />
          </div>
        }
      />
      <AsyncView status={status} error={error} onRetry={reload}>
        <Dashboard rehearsals={rehearsals} talks={visibleTalks} tasks={visibleTasks} today={toIsoDate(new Date())} />
      </AsyncView>
    </>
  )
}
