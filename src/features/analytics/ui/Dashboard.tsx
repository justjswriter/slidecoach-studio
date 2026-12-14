import { formatDate } from '@/shared/lib/dates'
import { countRemarks, readinessByTalk, remarksByType, summarize } from '../model/metrics'
import type { Rehearsal, TalkInput, TaskInput } from '../model/types'
import { BarChart, ColumnChart, ProgressChart } from './charts'
import styles from './analytics.module.css'

interface DashboardProps {
  rehearsals: Rehearsal[]
  talks: TalkInput[]
  tasks: TaskInput[]
  today: string
}

const formatNumber = (value: number | null, digits = 0) =>
  value === null ? '—' : value.toLocaleString('ru-RU', { maximumFractionDigits: digits })

/** Презентационный компонент: получает готовые данные и показывает их. */
export function Dashboard({ rehearsals, talks, tasks, today }: DashboardProps) {
  const summary = summarize(rehearsals, tasks, today)
  const lastRehearsals = rehearsals.slice(-8)

  return (
    <>
      <dl className={styles.tiles}>
        <div>
          <dt>Репетиций</dt>
          <dd>{summary.rehearsals}</dd>
        </div>
        <div>
          <dt>Замечаний за репетицию</dt>
          <dd>{formatNumber(summary.remarksPerRehearsal, 1)}</dd>
        </div>
        <div>
          <dt>Темп речи, слов в минуту</dt>
          <dd>{formatNumber(summary.wordsPerMinute)}</dd>
        </div>
        <div>
          <dt>Просроченных задач</dt>
          <dd className={summary.overdueTasks > 0 ? styles.alert : undefined}>
            {summary.overdueTasks > 0 && <span aria-hidden="true">! </span>}
            {summary.overdueTasks}
          </dd>
        </div>
      </dl>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <h2>Что система замечает чаще</h2>
          <p>Число замечаний по типам за все репетиции</p>
          <BarChart data={remarksByType(rehearsals)} />
        </section>
        <section className={styles.panel}>
          <h2>Замечания по репетициям</h2>
          <p>Последние репетиции, слева направо по дате</p>
          {lastRehearsals.length === 0 ? (
            <p>Репетиций пока не было.</p>
          ) : (
            <ColumnChart
              data={lastRehearsals.map((item) => ({ label: formatDate(item.date), value: countRemarks(item) }))}
            />
          )}
        </section>
        <section className={styles.panel}>
          <h2>Готовность выступлений</h2>
          <p>Сколько задач подготовки уже закрыто</p>
          <ProgressChart data={readinessByTalk(talks, tasks)} />
        </section>
      </div>
    </>
  )
}
