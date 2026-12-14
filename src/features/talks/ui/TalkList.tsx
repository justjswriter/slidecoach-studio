import { Link } from 'react-router'
import { formatDate } from '@/shared/lib/dates'
import type { Readiness, Talk } from '../model/types'
import styles from './talks.module.css'

interface TalkListProps {
  talks: Talk[]
  readinessOf: (talkId: string) => Readiness | null
  hrefOf: (talkId: string) => string
}

export function TalkList({ talks, readinessOf, hrefOf }: TalkListProps) {
  return (
    <ul className={styles.list}>
      {talks.map((talk) => {
        const readiness = readinessOf(talk.id)
        return (
          <li key={talk.id} className={styles.card}>
            <div>
              <h2>{talk.title}</h2>
              <p>{talk.event}</p>
            </div>
            <dl>
              <div>
                <dt>Дата</dt>
                <dd>{formatDate(talk.date)}</dd>
              </div>
              <div>
                <dt>Регламент</dt>
                <dd>{talk.targetMinutes} мин</dd>
              </div>
              <div>
                <dt>Готово задач</dt>
                <dd>{readiness ? `${readiness.done} из ${readiness.total}` : '—'}</dd>
              </div>
            </dl>
            <Link to={hrefOf(talk.id)}>Открыть задачи</Link>
          </li>
        )
      })}
    </ul>
  )
}
